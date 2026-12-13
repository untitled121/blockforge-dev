# -*- coding: utf-8 -*-
"""
yg_base.keys —— 完整按键状态机（单击 / 双击 / 长按）与全局按名注册表
========================================================================
特性：
  1. 修复 v1.0 checkKeyEvent 忽略 event 参数的伪实现；
  2. 提供非阻塞时间驱动 FSM（支持注入时间戳 now_ms，毫秒级单元测试零 sleep 阻塞）；
  3. 通过 yg_hal.gpio_guard 独占登记按键引脚；
  4. 提供 KeyRegistry 全局按键命名注册表，方便底盘/动力库直接按按键名（如 "KEY5" / "estop"）查询急停。
"""

from yg_hal.compat import HAS_MACHINE, Pin, sleep_ms, ticks_ms, ticks_diff
from yg_hal.gpio_guard import gpio_guard


class _KeyChannelState(object):
    IDLE = 0
    DEB_DOWN = 1
    PRESSED = 2
    DEB_UP = 3
    WAIT_DOUBLE = 4

    def __init__(self, key_name, pin_num, pin_obj, active_level=0):
        self.name = str(key_name)
        self.pin_num = int(pin_num)
        self.pin_obj = pin_obj
        self.active_level = int(active_level)
        self.state = self.IDLE
        self.click_count = 0
        self.long_fired = False
        self.deb_t = 0
        self.press_t = 0
        self.release_t = 0

    def is_raw_down(self):
        if self.pin_obj is None:
            return False
        try:
            return int(self.pin_obj.value()) == self.active_level
        except Exception:
            return False


class KeyRegistry(object):
    """全局命名按键组注册表（供动力库/迷宫库按组名或按键名查询急停）。"""

    _groups = {}

    @classmethod
    def register_group(cls, group):
        cls._groups[group.name] = group

    @classmethod
    def unregister_group(cls, name):
        cls._groups.pop(str(name), None)

    @classmethod
    def get_group(cls, name="default"):
        g = cls._groups.get(str(name))
        if g is None:
            raise RuntimeError("[KeyRegistry] 未找到名为 %r 的按键组，请先实例化并初始化 Keys" % (name,))
        return g

    @classmethod
    def is_pressed(cls, key_name, group_name=None):
        if group_name is not None:
            return cls.get_group(group_name).is_down(key_name)
        k_str = str(key_name)
        for g in cls._groups.values():
            if g._inited and k_str in g._keys:
                return g.is_down(k_str)
        raise RuntimeError("[KeyRegistry] 未注册按键 %r，请先调用 Keys.init(...) 绑定引脚" % (key_name,))

    @classmethod
    def resolve_checker(cls, stop_key, group_name=None):
        """
        将多种急停参数形式解析为无参轮询回调 () -> bool（在运动循环启动前做存在性校验）：
          - None: 禁用急停，返回 lambda: False
          - callable: 直接作为轮询回调
          - (Keys实例, key_name): 查询指定 Keys 实例的指定按键
          - Keys实例: 调用该实例的 is_any_down()
          - str / int: 查询 KeyRegistry 中注册的命名按键（整数 n 自动尝试 str(n) 与 "KEY%d" % n）
        """
        if stop_key is None:
            return lambda: False
        if callable(stop_key):
            return stop_key
        if isinstance(stop_key, (tuple, list)) and len(stop_key) == 2 and hasattr(stop_key[0], "is_down"):
            grp, kn = stop_key[0], str(stop_key[1])
            grp.is_down(kn)
            return lambda: grp.is_down(kn)
        if hasattr(stop_key, "is_any_down") and hasattr(stop_key, "is_down"):
            return stop_key.is_any_down
        if isinstance(stop_key, int):
            candidates = (str(stop_key), "KEY%d" % stop_key)
            for cand in candidates:
                for g in cls._groups.values():
                    if g._inited and cand in g._keys:
                        return (lambda c=cand, grp=group_name: cls.is_pressed(c, group_name=grp))
            raise RuntimeError(
                "[KeyRegistry] 未找到编号 %r 对应的已初始化急停按键 (尝试 %s)"
                % (stop_key, candidates)
            )
        k_str = str(stop_key)
        cls.is_pressed(k_str, group_name=group_name)
        return lambda: cls.is_pressed(k_str, group_name=group_name)

    @classmethod
    def clear(cls):
        cls._groups.clear()


class Keys(object):
    """独立多按键管理器（支持单击 'single' / 双击 'double' / 长按 'long' 完整状态机）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "keys:%s" % self.name
        self._inited = False
        self._configured = False
        self.active_level = 0
        self.debounce_ms = 30
        self.double_click_ms = 280
        self.long_press_ms = 800
        self._keys = {}
        self._events = []

    def _require_inited(self, action="操作按键"):
        if not self._inited:
            raise RuntimeError(
                "[Keys:%s] 尚未初始化引脚 (%s 失败)，请先调用 init(pins=...)"
                % (self.name, action)
            )

    def init(self, pins, active_level=0, pin_cls=None):
        """
        显式绑定按键引脚。
        :param pins: dict {"KEY1": 35, ...} 或 [(name, pin), ...] 或引脚元组 (35, 36, 37)（自动命名为 KEY1..N）
        """
        self.deinit()
        if not pins:
            raise RuntimeError("[Keys:%s] 必须传入至少一个按键引脚映射，严禁隐式猜引脚" % self.name)

        spec = []
        if isinstance(pins, dict):
            for k, p in pins.items():
                spec.append((str(k), int(p)))
        elif isinstance(pins, (list, tuple)):
            for idx, item in enumerate(pins, start=1):
                if isinstance(item, (list, tuple)) and len(item) >= 2:
                    spec.append((str(item[0]), int(item[1])))
                else:
                    spec.append(("KEY%d" % idx, int(item)))
        else:
            raise RuntimeError("[Keys:%s] 无效的 pins 参数类型: %r" % (self.name, pins))

        gpio_guard.claim_pins([(p, "key_%s" % kn) for kn, p in spec], owner=self._owner_tag)

        p_cls = pin_cls if pin_cls is not None else Pin
        pull_up = getattr(p_cls, "PULL_UP", 1) if p_cls is not None else None
        pin_in = getattr(p_cls, "IN", 0) if p_cls is not None else None
        try:
            for kn, p_num in spec:
                if p_cls is not None:
                    try:
                        p_obj = p_cls(p_num, pin_in, pull_up)
                    except TypeError:
                        p_obj = p_cls(p_num, pin_in)
                else:
                    p_obj = None
                self._keys[kn] = _KeyChannelState(kn, p_num, p_obj, active_level=active_level)
        except Exception:
            self._keys.clear()
            gpio_guard.release_owner(self._owner_tag)
            raise

        self.active_level = int(active_level)
        self._inited = True
        KeyRegistry.register_group(self)
        return True

    def configure(self, debounce_ms=30, double_click_ms=280, long_press_ms=800, active_level=None):
        """显式配置消抖、双击窗口与长按判定阈值 (ms)。"""
        self._require_inited("配置按键时序参数")
        self.debounce_ms = max(0, int(debounce_ms))
        self.double_click_ms = max(10, int(double_click_ms))
        self.long_press_ms = max(50, int(long_press_ms))
        if active_level is not None:
            self.active_level = int(active_level)
            for ch in self._keys.values():
                ch.active_level = self.active_level
        self._configured = True
        return True

    def _get_key(self, key_name):
        self._require_inited("访问按键 %r" % (key_name,))
        k_str = str(key_name)
        ch = self._keys.get(k_str)
        if ch is None:
            raise RuntimeError(
                "[Keys:%s] 未绑定按键 %r (已绑定: %s)"
                % (self.name, key_name, ", ".join(sorted(self._keys.keys())))
            )
        return ch

    def is_down(self, key_name):
        """非阻塞即时读取指定按键是否处于按下状态（供急停循环高频调用）。"""
        return self._get_key(key_name).is_raw_down()

    def is_any_down(self):
        self._require_inited("检测任意按键")
        for ch in self._keys.values():
            if ch.is_raw_down():
                return True
        return False

    def _step_channel(self, ch, now):
        down = ch.is_raw_down()
        st = ch.state

        if st == _KeyChannelState.IDLE:
            if down:
                ch.deb_t = now
                ch.click_count = 1
                ch.long_fired = False
                ch.state = _KeyChannelState.DEB_DOWN

        elif st == _KeyChannelState.DEB_DOWN:
            if not down:
                ch.state = _KeyChannelState.WAIT_DOUBLE if ch.click_count == 2 else _KeyChannelState.IDLE
            elif ticks_diff(now, ch.deb_t) >= self.debounce_ms:
                ch.press_t = now
                ch.long_fired = False
                ch.state = _KeyChannelState.PRESSED

        elif st == _KeyChannelState.PRESSED:
            if down:
                if ch.click_count == 1 and (not ch.long_fired) and ticks_diff(now, ch.press_t) >= self.long_press_ms:
                    ch.long_fired = True
                    self._events.append(("long", ch.name))
            else:
                ch.deb_t = now
                ch.state = _KeyChannelState.DEB_UP

        elif st == _KeyChannelState.DEB_UP:
            if down:
                ch.state = _KeyChannelState.PRESSED
            elif ticks_diff(now, ch.deb_t) >= self.debounce_ms:
                if ch.long_fired:
                    ch.click_count = 0
                    ch.long_fired = False
                    ch.state = _KeyChannelState.IDLE
                elif ch.click_count == 1:
                    ch.release_t = now
                    ch.state = _KeyChannelState.WAIT_DOUBLE
                else:
                    ch.click_count = 0
                    ch.state = _KeyChannelState.IDLE
                    self._events.append(("double", ch.name))

        elif st == _KeyChannelState.WAIT_DOUBLE:
            if down:
                ch.deb_t = now
                ch.click_count = 2
                ch.state = _KeyChannelState.DEB_DOWN
            elif ticks_diff(now, ch.release_t) >= self.double_click_ms:
                ch.click_count = 0
                ch.state = _KeyChannelState.IDLE
                self._events.append(("single", ch.name))

    def update(self, now_ms=None):
        """推进所有按键状态机一步（非阻塞）；传入 now_ms 可确定性驱动仿真测试。"""
        self._require_inited("推进按键状态机")
        now = ticks_ms() if now_ms is None else int(now_ms)
        for kn in sorted(self._keys.keys()):
            self._step_channel(self._keys[kn], now)
        return len(self._events)

    def poll_event(self, now_ms=None):
        """推进状态机并弹出最早一条事件 (event_type, key_name)，无事件返回 None。"""
        self.update(now_ms=now_ms)
        if self._events:
            return self._events.pop(0)
        return None

    def check_event(self, key_name, event_type, now_ms=None):
        """
        检查指定按键是否触发指定事件 ('single' / 'double' / 'long')。
        命中则消费该事件并返回 True，不匹配事件留在队列中供后续查询。
        """
        self._get_key(key_name)
        evt_norm = str(event_type).strip().lower()
        if evt_norm not in ("single", "double", "long"):
            raise ValueError("[Keys:%s] 不支持的事件类型 %r，应为 single/double/long" % (self.name, event_type))
        self.update(now_ms=now_ms)
        k_str = str(key_name)
        for idx, (ev, kn) in enumerate(self._events):
            if ev == evt_norm and kn == k_str:
                self._events.pop(idx)
                return True
        return False

    def clear_events(self):
        self._events.clear()

    def wait_press(self, key_name=None, timeout_ms=None):
        """阻塞等待指定按键（或任意按键）按下并释放。"""
        self._require_inited("等待按键按下")
        if key_name is not None:
            self._get_key(key_name)
        t0 = ticks_ms()
        while True:
            pressed = self.is_any_down() if key_name is None else self.is_down(key_name)
            if pressed:
                sleep_ms(max(10, self.debounce_ms))
                while self.is_any_down() if key_name is None else self.is_down(key_name):
                    sleep_ms(10)
                return True
            if timeout_ms is not None and ticks_diff(ticks_ms(), t0) >= int(timeout_ms):
                return False
            sleep_ms(10)

    def deinit(self):
        KeyRegistry.unregister_group(self.name)
        self._keys.clear()
        self._events.clear()
        self._inited = False
        self._configured = False
        gpio_guard.release_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
