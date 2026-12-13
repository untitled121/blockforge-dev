# -*- coding: utf-8 -*-
"""
yg_hal.drv8837 —— DRV8837 四态直流电机驱动
========================================================================
真值表：
  - 正转 ("01"): slow_decay 时 (65535 - duty, 65535)，fast_decay 时 (0, duty)
  - 反转 ("10"): slow_decay 时 (65535, 65535 - duty)，fast_decay 时 (duty, 0)
  - 刹车 ("11"): 短路制动 (65535, 65535)
  - 滑行 ("00"): 高阻滑行 (0, 0)
严格三步：init(in1, in2) -> configure(direction, slow_decay) -> set_pct/brake/coast。
"""

from .compat import Pin, PWM, clamp
from .gpio_guard import gpio_guard

DEFAULT_PWM_FREQ = 25000


class DRV8837Channel(object):
    """DRV8837 单路四态直流驱动。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "drv8837:%s" % self.name
        self._inited = False
        self._configured = False
        self.in1_pin = None
        self.in2_pin = None
        self._pwm1 = None
        self._pwm2 = None
        self.direction = 1
        self.slow_decay = True
        self._last_pct = 0.0
        self._mode = "00"
        self._duty1 = 0
        self._duty2 = 0

    def _require_inited(self, action="控制 DRV8837"):
        if not self._inited:
            raise RuntimeError(
                "[DRV8837:%s] 尚未初始化引脚 (%s 失败)，请先调用 init(in1=..., in2=...)"
                % (self.name, action)
            )

    def _require_configured(self, action="驱动 DRV8837"):
        self._require_inited(action)
        if not self._configured:
            raise RuntimeError(
                "[DRV8837:%s] 尚未配置方向与衰减参数 (%s 失败)，请先调用 configure(direction=..., slow_decay=...)"
                % (self.name, action)
            )

    def init(
        self,
        in1,
        in2,
        freq=DEFAULT_PWM_FREQ,
        direction=1,
        slow_decay=True,
        pwm_factory=None,
        pwm_cls=None,
        pin_cls=None,
    ):
        """显式初始化 DRV8837 两路控制引脚（完成后即允许第 1 层开环输出与 11 短路刹车）。"""
        self.deinit()
        if in1 is None or in2 is None:
            raise RuntimeError("[DRV8837:%s] 必须显式指定 in1 与 in2 引脚" % self.name)
        p1 = int(in1)
        p2 = int(in2)
        gpio_guard.claim_pins(((p1, "in1"), (p2, "in2")), owner=self._owner_tag)

        w_cls = pwm_cls if pwm_cls is not None else PWM
        p_cls = pin_cls if pin_cls is not None else Pin
        try:
            if pwm_factory is not None:
                self._pwm1 = pwm_factory(p1, int(freq))
                self._pwm2 = pwm_factory(p2, int(freq))
            elif w_cls is not None and p_cls is not None:
                self._pwm1 = w_cls(p_cls(p1), freq=int(freq), duty_u16=0)
                self._pwm2 = w_cls(p_cls(p2), freq=int(freq), duty_u16=0)
            else:
                self._pwm1 = None
                self._pwm2 = None
        except Exception:
            gpio_guard.release_owner(self._owner_tag)
            raise

        self.in1_pin = p1
        self.in2_pin = p2
        self._inited = True
        self._configured = False
        self.direction = 1 if int(direction) >= 0 else -1
        self.slow_decay = bool(slow_decay)
        self.coast()
        return True

    def configure(self, direction=1, slow_decay=True):
        """配置方向极性与衰减模式（默认慢衰减，低压转矩更稳）。"""
        self._require_inited("配置参数")
        d = int(direction)
        if d not in (1, -1):
            raise ValueError("[DRV8837:%s] direction 必须为 1 或 -1，收到 %r" % (self.name, direction))
        self.direction = d
        self.slow_decay = bool(slow_decay)
        self._configured = True
        return True

    def _set_duty(self, d1, d2):
        v1 = int(clamp(d1, 0, 65535))
        v2 = int(clamp(d2, 0, 65535))
        self._duty1 = v1
        self._duty2 = v2
        if self._pwm1 is not None:
            try:
                self._pwm1.duty_u16(v1)
            except Exception:
                pass
        if self._pwm2 is not None:
            try:
                self._pwm2.duty_u16(v2)
            except Exception:
                pass

    def set_pct(self, pct):
        """设置百分比速度 (-100.0 ~ +100.0)，0 时进入 00 高阻滑行；仅需完成引脚 init()。"""
        self._require_inited("设置速度")
        val = clamp(float(pct), -100.0, 100.0)
        self._last_pct = val
        eff = val * self.direction
        if abs(eff) < 1e-6:
            self.coast()
            return

        duty = int(round(abs(eff) / 100.0 * 65535))
        if self.slow_decay:
            if eff > 0:
                self._mode = "01"
                self._set_duty(65535 - duty, 65535)
            else:
                self._mode = "10"
                self._set_duty(65535, 65535 - duty)
        else:
            if eff > 0:
                self._mode = "01"
                self._set_duty(0, duty)
            else:
                self._mode = "10"
                self._set_duty(duty, 0)

    def set_pwm(self, pwm):
        """按 -1000 ~ +1000 统一刻度转换到百分比驱动。"""
        self.set_pct(float(pwm) * 0.1)

    def brake(self):
        """11 短路刹车（H 桥双高锁定，停止干脆）。"""
        self._require_inited("短路刹车")
        self._last_pct = 0.0
        self._mode = "11"
        self._set_duty(65535, 65535)

    def coast(self):
        """00 高阻滑行停止。"""
        self._require_inited("滑行停止")
        self._last_pct = 0.0
        self._mode = "00"
        self._set_duty(0, 0)

    def stop(self, brake=True):
        if brake:
            self.brake()
        else:
            self.coast()

    def deinit(self):
        if self._inited:
            try:
                self.coast()
            except Exception:
                pass
        for w in (self._pwm1, self._pwm2):
            if w is not None and hasattr(w, "deinit"):
                try:
                    w.deinit()
                except Exception:
                    pass
        self._pwm1 = None
        self._pwm2 = None
        self._inited = False
        self._configured = False
        self.in1_pin = None
        self.in2_pin = None
        self._last_pct = 0.0
        self._mode = "00"
        self._duty1 = 0
        self._duty2 = 0
        gpio_guard.release_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
