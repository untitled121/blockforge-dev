# -*- coding: utf-8 -*-
"""
yg_base.rgb —— 板载/单总线 WS2812 RGB 彩灯驱动（显式初始化 + GPIO 占用登记）
"""

from yg_hal.compat import HAS_MACHINE, Pin, clamp, sleep_ms
from yg_hal.gpio_guard import gpio_guard

try:
    import neopixel
except ImportError:
    neopixel = None


class StatusRGB(object):
    """单个/少量 WS2812 NeoPixel 状态灯控制类（支持命名多实例）。"""

    _PRESETS = {
        "red": (180, 0, 0), "红色": (180, 0, 0),
        "green": (0, 140, 0), "绿色": (0, 140, 0),
        "blue": (0, 0, 180), "蓝色": (0, 0, 180),
        "yellow": (160, 120, 0), "黄色": (160, 120, 0),
        "cyan": (0, 140, 140), "青色": (0, 140, 140),
        "magenta": (160, 0, 160), "品红": (160, 0, 160),
        "purple": (110, 0, 180), "紫色": (110, 0, 180),
        "white": (140, 140, 140), "白色": (140, 140, 140),
        "off": (0, 0, 0), "black": (0, 0, 0), "灭": (0, 0, 0), "熄灭": (0, 0, 0),
    }

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "rgb:%s" % self.name
        self._inited = False
        self._configured = False
        self.pin_num = None
        self.count = 1
        self.default_brightness = 100
        self._np = None
        self.last_color = (0, 0, 0)

    def _require_inited(self, action="控制 RGB"):
        if not self._inited:
            raise RuntimeError(
                "[StatusRGB:%s] 尚未初始化引脚 (%s 失败)，请先调用 init(pin=...)"
                % (self.name, action)
            )

    def init(self, pin, count=1, pin_cls=None, np_mod=None):
        """显式绑定 WS2812 数据引脚与灯珠数。"""
        self.deinit()
        if pin is None:
            raise RuntimeError("[StatusRGB:%s] 必须显式传入 pin 引脚编号" % self.name)
        p_num = int(pin)
        cnt = max(1, int(count))
        gpio_guard.claim_pin(p_num, owner=self._owner_tag, role="ws2812")

        p_cls = pin_cls if pin_cls is not None else Pin
        np_lib = np_mod if np_mod is not None else neopixel
        try:
            if p_cls is not None and np_lib is not None:
                self._np = np_lib.NeoPixel(p_cls(p_num), cnt)
            elif np_lib is not None and not HAS_MACHINE:
                self._np = np_lib.NeoPixel(p_num, cnt)
            else:
                self._np = None
        except Exception:
            gpio_guard.release_owner(self._owner_tag)
            raise

        self.pin_num = p_num
        self.count = cnt
        self._inited = True
        self.off()
        return True

    def configure(self, default_brightness=100):
        self._require_inited("配置亮度")
        self.default_brightness = int(clamp(float(default_brightness), 0, 100))
        self._configured = True
        return True

    def set_color(self, r, g, b, brightness=None):
        self._require_inited("设置颜色")
        rf = float(clamp(r, 0, 255))
        gf = float(clamp(g, 0, 255))
        bf = float(clamp(b, 0, 255))
        br = self.default_brightness if brightness is None else float(brightness)
        ratio = clamp((br / 100.0) if br <= 100.0 else (br / 255.0), 0.0, 1.0)
        color = (int(rf * ratio), int(gf * ratio), int(bf * ratio))
        self.last_color = color
        if self._np is not None:
            for i in range(self.count):
                self._np[i] = color
            self._np.write()
        return color

    def set_preset(self, color_name, brightness=None):
        self._require_inited("设置预设颜色")
        key = str(color_name).strip().lower()
        rgb = self._PRESETS.get(key)
        if rgb is None:
            raise ValueError("[StatusRGB:%s] 未知预设颜色: %r" % (self.name, color_name))
        return self.set_color(rgb[0], rgb[1], rgb[2], brightness=brightness)

    def off(self):
        return self.set_color(0, 0, 0)

    def celebrate(self, step_ms=100):
        self._require_inited("播放庆祝灯效")
        for _ in range(2):
            for c in ("green", "cyan", "yellow"):
                self.set_preset(c, brightness=40)
                sleep_ms(int(step_ms))
        self.set_preset("green", brightness=40)

    def deinit(self):
        if self._inited:
            try:
                self.off()
            except Exception:
                pass
        self._np = None
        self._inited = False
        self._configured = False
        self.pin_num = None
        gpio_guard.release_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
