# -*- coding: utf-8 -*-
"""
yg_base.buzzer —— 无源蜂鸣器驱动（显式初始化 + GPIO 占用登记）
"""

from yg_hal.compat import HAS_MACHINE, Pin, PWM, sleep_ms, sleep_us
from yg_hal.gpio_guard import gpio_guard


class Buzzer(object):
    """无源蜂鸣器独立驱动类（支持 PWM 与方波兜底）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "buzzer:%s" % self.name
        self._inited = False
        self._configured = False
        self.pin_num = None
        self.default_freq = 3000
        self._pin_cls = None
        self._pwm_cls = None
        self.beeps_log = []

    def _require_inited(self, action="驱动蜂鸣器"):
        if not self._inited:
            raise RuntimeError(
                "[Buzzer:%s] 尚未初始化引脚 (%s 失败)，请先调用 init(pin=...)"
                % (self.name, action)
            )

    def init(self, pin, pin_cls=None, pwm_cls=None):
        """显式初始化蜂鸣器引脚并拉低静默。"""
        self.deinit()
        if pin is None:
            raise RuntimeError("[Buzzer:%s] 必须显式传入 pin 引脚编号" % self.name)
        p_num = int(pin)
        gpio_guard.claim_pin(p_num, owner=self._owner_tag, role="buzzer")
        self._pin_cls = pin_cls if pin_cls is not None else Pin
        self._pwm_cls = pwm_cls if pwm_cls is not None else PWM
        self.pin_num = p_num
        self._inited = True

        if self._pin_cls is not None:
            try:
                p = self._pin_cls(p_num, getattr(self._pin_cls, "OUT", 1))
                p.value(0)
            except Exception:
                pass
        return True

    def configure(self, default_freq=3000):
        self._require_inited("配置默认频率")
        self.default_freq = max(100, min(10000, int(default_freq)))
        self._configured = True
        return True

    def beep(self, freq=None, duration_ms=50):
        self._require_inited("鸣叫")
        f = self.default_freq if freq is None else max(100, min(10000, int(freq)))
        dur = max(1, int(duration_ms))
        self.beeps_log.append((f, dur))
        if self._pin_cls is None:
            return
        if self._pwm_cls is not None:
            try:
                pwm = self._pwm_cls(self._pin_cls(self.pin_num), freq=f, duty=512)
                sleep_ms(dur)
                if hasattr(pwm, "deinit"):
                    pwm.deinit()
                return
            except Exception:
                pass
        if HAS_MACHINE:
            try:
                p = self._pin_cls(self.pin_num, self._pin_cls.OUT)
                half_us = max(50, 500000 // f)
                cycles = max(1, int(f * dur / 1000))
                for _ in range(cycles):
                    p.value(1)
                    sleep_us(half_us)
                    p.value(0)
                    sleep_us(half_us)
            except Exception:
                pass

    def play_tone(self, freq=1000, duration_ms=100, count=1, interval_ms=50):
        self._require_inited("播放音调")
        cnt = max(1, int(count))
        itv = max(0, int(interval_ms))
        for i in range(cnt):
            self.beep(freq=freq, duration_ms=duration_ms)
            if i < cnt - 1 and itv > 0:
                sleep_ms(itv)

    def success(self):
        self._require_inited("播放成功音效")
        self.beep(2400, 40)
        sleep_ms(20)
        self.beep(3600, 60)

    def alert(self):
        self._require_inited("播放警报音效")
        self.play_tone(1200, 80, count=2, interval_ms=40)

    def deinit(self):
        if self._inited and self._pin_cls is not None and self.pin_num is not None:
            try:
                p = self._pin_cls(self.pin_num, getattr(self._pin_cls, "OUT", 1))
                p.value(0)
            except Exception:
                pass
        self._inited = False
        self._configured = False
        self.pin_num = None
        self._pin_cls = None
        self._pwm_cls = None
        gpio_guard.release_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
