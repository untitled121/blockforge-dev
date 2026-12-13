# -*- coding: utf-8 -*-
"""
yg_base.oled_ui —— 独立按需延迟导入的 OLED UI 管理类
====================================================
特性：
- 彻底与任何 Robot 底盘类解耦；
- 严格显式初始化：init(i2c / bus+pins) -> configure(...) -> start()/sync_state()；
- 仅在总线上实际 scan() 检测到 OLED 地址 (默认 0x3C) 后才延迟导入 yg_base.ui (~2300 行 LVGL 引擎)，
  降低内存占用与未接屏启动开销；
- 完全支持 PCA9546 MuxI2CChannel 代理；对可选 key_pins/sound_pin 接入 gpio_guard 冲突防护。
"""

from yg_hal.compat import Pin, I2C, clamp
from yg_hal.gpio_guard import gpio_guard
from yg_hal.i2c_bus import acquire_i2c, release_i2c_owner, scan_i2c_addr


class OledUI(object):
    """OLED SSD1306 (128x64) UI 显式管理器（支持多实例命名与状态同步）。"""

    DEFAULT_ADDR = 0x3C

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "oled_ui:%s" % self.name
        self._inited = False
        self._configured = False
        self._available = False
        self.addr = self.DEFAULT_ADDR
        self.i2c = None
        self.app = None
        self._ui_mod = None
        self._key_pins = None
        self._sound_pin = None

    @property
    def available(self):
        return bool(self._inited and self._available and self.app is not None)

    def _require_inited(self, action="操作 OLED UI"):
        if not self._inited or self.app is None:
            raise RuntimeError(
                "[OledUI:%s] 尚未初始化 OLED UI (%s 失败)，请先调用 init(i2c=... 或 i2c_id/sda/scl)"
                % (self.name, action)
            )

    def init(
        self,
        i2c=None,
        i2c_id=None,
        sda=None,
        scl=None,
        freq=400000,
        addr=DEFAULT_ADDR,
        key_pins=None,
        sound_pin=None,
        flip=False,
        strict=True,
        ui_mod=None,
        i2c_cls=None,
        pin_cls=None,
    ):
        """
        显式探测并初始化 OLED UI。
        注意：仅当 scan() 检测到目标地址后才延迟导入 yg_base.ui。
        """
        self.deinit()
        if i2c is None and (i2c_id is None or sda is None or scl is None):
            raise RuntimeError(
                "[OledUI:%s] 必须显式传入 i2c 对象(或 MuxI2CChannel)或 (i2c_id, sda, scl)"
                % self.name
            )

        self.addr = int(addr)
        claimed_keys = []
        if key_pins is not None:
            for idx, kp in enumerate(key_pins):
                p_num = int(kp)
                gpio_guard.claim_pin(p_num, owner=self._owner_tag, role="oled_key_%d" % idx)
                claimed_keys.append(p_num)
        self._key_pins = tuple(claimed_keys) if claimed_keys else None

        if sound_pin is not None:
            sp = int(sound_pin)
            gpio_guard.claim_pin(sp, owner=self._owner_tag, role="oled_sound")
            self._sound_pin = sp
        else:
            self._sound_pin = None

        p_cls = pin_cls if pin_cls is not None else Pin
        i_cls = i2c_cls if i2c_cls is not None else I2C

        try:
            i2c_obj = acquire_i2c(
                self._owner_tag,
                i2c=i2c,
                bus_id=i2c_id,
                sda=sda,
                scl=scl,
                freq=freq,
                i2c_cls=i_cls,
                pin_cls=p_cls,
            )
            devs, found = scan_i2c_addr(i2c_obj, self.addr)
            if not found:
                msg = "[OledUI:%s] 总线 scan=%s 未检测到 OLED (0x%02X)" % (
                    self.name,
                    [hex(d) for d in devs],
                    self.addr,
                )
                if strict:
                    raise RuntimeError(msg)
                print(msg + "，跳过 UI 加载")
                self.deinit()
                return False

            # 确认硬件在线后再按需延迟导入完整 UI 引擎
            if ui_mod is None:
                from yg_base import ui as loaded_ui_mod
            else:
                loaded_ui_mod = ui_mod

            app = loaded_ui_mod.App(
                sda=sda,
                scl=scl,
                key_pins=self._key_pins,
                sound_pin=self._sound_pin,
                flip=bool(flip),
                i2c=i2c_obj,
                addr=self.addr,
                _prechecked=True,
                owner=self._owner_tag,
                i2c_id=i2c_id,
            )
        except Exception:
            self.deinit()
            raise

        self.i2c = i2c_obj
        self._ui_mod = loaded_ui_mod
        self.app = app
        self._inited = True
        self._available = True
        self._configured = False
        return True

    def configure(self, version="v2.0.0", contrast=128, buzzer_vol=0, show_splash=True):
        """配置固件显示版本号、对比度、提示音状态与欢迎屏。"""
        self._require_inited("配置 OLED UI")
        st = self.app.state
        st.version = str(version)
        st.contrast = int(clamp(int(contrast), 0, 255))
        st.buzzer_vol = int(clamp(int(buzzer_vol), 0, 12))
        if hasattr(self.app.disp, "contrast") and getattr(self.app.disp, "available", False):
            try:
                self.app.disp.contrast(st.contrast)
            except Exception:
                pass
        if not show_splash and hasattr(self.app, "skip_boot"):
            self.app.skip_boot()
        self._configured = True
        return True

    def start(self):
        self._require_inited("启动后台 UI 线程")
        self.app.start()

    def stop(self):
        if self.app is not None and hasattr(self.app, "stop"):
            self.app.stop()

    def step(self):
        self._require_inited("单步刷新 OLED UI")
        self.app.step()

    def set_lines(self, *lines):
        """更新 USER 页面的最多 3 行自定义文本。"""
        self._require_inited("设置显示文本行")
        cur = list(getattr(self.app.state, "user_lines", ["", "", ""]))
        while len(cur) < 3:
            cur.append("")
        for idx, txt in enumerate(lines[:3]):
            cur[idx] = str(txt)
        self.app.state.user_lines = cur[:3]

    def sync_state(
        self,
        vbat=None,
        vbat_pct=None,
        running=None,
        speed=None,
        yaw=None,
        yaw_offset=None,
        color=None,
        rgb=None,
        imu_ok=None,
        color_ok=None,
        err=None,
    ):
        """安全同步车辆遥测快照到 OLED CarState。"""
        self._require_inited("同步车辆状态")
        st = self.app.state
        if vbat is not None:
            st.voltage = float(vbat)
            st.vbat = float(vbat)
        if vbat_pct is not None:
            st.vbat_pct = int(clamp(int(vbat_pct), 0, 100))
        if running is not None:
            st.running = bool(running)
        if speed is not None:
            st.speed = float(speed)
        if yaw is not None:
            st.yaw = float(yaw)
        if yaw_offset is not None:
            st.yaw_offset = float(yaw_offset)
        if color is not None:
            st.color = str(color)
        if rgb is not None:
            st.rgb = tuple(rgb)
        if imu_ok is not None:
            st.imu_ok = bool(imu_ok)
        if color_ok is not None:
            st.color_ok = bool(color_ok)
        if err is not None:
            st.err = str(err)

    def inject_key(self, ev):
        """从软件侧或外部 Keys 注入 UI 按键事件 ('left'/'right'/'ok'/'ok_long'/'left_long')。"""
        self._require_inited("注入按键事件")
        self.app.key(ev)

    def get_user_action(self, clear=True):
        self._require_inited("读取 UI 用户动作")
        act = str(getattr(self.app.state, "user_action", ""))
        if clear and act:
            self.app.state.user_action = ""
        return act

    def get_drive_settings(self):
        self._require_inited("读取 UI 驱动设置")
        st = self.app.state
        return {
            "drive_mode": int(st.drive_mode),
            "drive_speed": int(st.drive_speed),
            "lock_yaw": bool(st.lock_yaw),
        }

    def get_color_settings(self):
        self._require_inited("读取 UI 颜色设置")
        st = self.app.state
        return {
            "color_target": int(st.color_target),
            "color_bright": int(st.color_bright),
        }

    def deinit(self):
        if self.app is not None:
            try:
                self.app.stop()
            except Exception:
                pass
        gpio_guard.release_owner(self._owner_tag)
        release_i2c_owner(self._owner_tag)
        self._inited = False
        self._configured = False
        self._available = False
        self.app = None
        self.i2c = None
        self._ui_mod = None
        self._key_pins = None
        self._sound_pin = None
