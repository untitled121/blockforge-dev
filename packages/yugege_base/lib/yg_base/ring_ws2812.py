# -*- coding: utf-8 -*-
"""
yg_base.ring_ws2812 —— WS2812 环形灯带/状态灯环独立驱动
=======================================================
特性：
- 严格三步显式初始化：init(pin, num_leds) -> configure(brightness, offset, clockwise) -> 绘制/动画；
- 通过 gpio_guard 检查并占用数据引脚；
- 完整保留圆形灯环坐标映射（零点偏移、顺/逆时针、扇区、圆周角度、方向半环、非阻塞单帧雷达/彩虹）。
"""

from yg_hal.compat import HAS_MACHINE, Pin, clamp, sleep_ms
from yg_hal.gpio_guard import gpio_guard

try:
    import neopixel
except ImportError:
    neopixel = None


class _MemoryNeoPixel(object):
    """无 neopixel 硬件库时的内存帧缓冲（供离线单测验证灯珠写入）。"""

    def __init__(self, n, bpp=3):
        self.n = int(n)
        self.bpp = int(bpp)
        zero = (0, 0, 0) if bpp == 3 else (0, 0, 0, 0)
        self.buf = [zero] * self.n
        self.write_count = 0

    def __len__(self):
        return self.n

    def __setitem__(self, idx, val):
        self.buf[idx] = val

    def __getitem__(self, idx):
        return self.buf[idx]

    def write(self):
        self.write_count += 1


class RingWS2812(object):
    """独立圆形 WS2812 灯环驱动类（支持多实例命名与显式配置）。"""

    BLACK = (0, 0, 0)
    WHITE = (255, 255, 255)
    RED = (255, 0, 0)
    GREEN = (0, 255, 0)
    BLUE = (0, 0, 255)
    YELLOW = (255, 255, 0)
    CYAN = (0, 255, 255)
    MAGENTA = (255, 0, 255)
    PURPLE = (128, 0, 255)
    ORANGE = (255, 128, 0)

    _COLOR_MAP = {
        "black": (0, 0, 0), "off": (0, 0, 0), "黑": (0, 0, 0), "熄灭": (0, 0, 0), "灭": (0, 0, 0),
        "white": (255, 255, 255), "白": (255, 255, 255), "白色": (255, 255, 255),
        "red": (255, 0, 0), "红": (255, 0, 0), "红色": (255, 0, 0),
        "green": (0, 255, 0), "绿": (0, 255, 0), "绿色": (0, 255, 0),
        "blue": (0, 0, 255), "蓝": (0, 0, 255), "蓝色": (0, 0, 255),
        "yellow": (255, 255, 0), "黄": (255, 255, 0), "黄色": (255, 255, 0),
        "cyan": (0, 255, 255), "青": (0, 255, 255), "青色": (0, 255, 255),
        "magenta": (255, 0, 255), "品红": (255, 0, 255),
        "purple": (128, 0, 255), "紫": (128, 0, 255), "紫色": (128, 0, 255),
        "orange": (255, 128, 0), "橙": (255, 128, 0), "橙色": (255, 128, 0),
    }

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "ring_ws2812:%s" % self.name
        self._inited = False
        self._configured = False
        self.pin_num = None
        self.num_leds = 0
        self.bpp = 3
        self.offset = 0
        self.clockwise = True
        self._brightness = 1.0
        self._np = None
        self._raw_buffer = []
        self._spinner_pos = 0
        self._rainbow_pos = 0

    def _require_inited(self, action="操作灯环"):
        if not self._inited:
            raise RuntimeError(
                "[RingWS2812:%s] 尚未初始化引脚 (%s 失败)，请先调用 init(pin=..., num_leds=...)"
                % (self.name, action)
            )

    def _require_configured(self, action="绘制灯环"):
        self._require_inited(action)
        if not self._configured:
            raise RuntimeError(
                "[RingWS2812:%s] 尚未配置灯环参数 (亮度/零点偏移/方向)，请先调用 configure(brightness=..., offset=..., clockwise=...)"
                % self.name
            )

    def init(self, pin, num_leds=16, bpp=3, pin_cls=None, np_mod=None):
        """显式绑定 WS2812 灯环数据引脚与灯珠数量。"""
        self.deinit()
        if pin is None:
            raise RuntimeError("[RingWS2812:%s] 必须显式传入 pin 引脚编号" % self.name)
        cnt = int(num_leds)
        if cnt <= 0:
            raise ValueError("[RingWS2812:%s] num_leds 必须 > 0" % self.name)
        p_num = int(pin)
        bpp_i = int(bpp)

        gpio_guard.claim_pin(p_num, owner=self._owner_tag, role="ws2812_ring")
        p_cls = pin_cls if pin_cls is not None else Pin
        np_lib = np_mod if np_mod is not None else neopixel
        try:
            if p_cls is not None and np_lib is not None:
                try:
                    self._np = np_lib.NeoPixel(p_cls(p_num), cnt, bpp=bpp_i)
                except TypeError:
                    self._np = np_lib.NeoPixel(p_cls(p_num), cnt)
            elif np_lib is not None and not HAS_MACHINE:
                self._np = np_lib.NeoPixel(p_num, cnt)
            else:
                self._np = _MemoryNeoPixel(cnt, bpp=bpp_i)
        except Exception:
            gpio_guard.release_owner(self._owner_tag)
            raise

        self.pin_num = p_num
        self.num_leds = cnt
        self.bpp = bpp_i
        self._raw_buffer = [self.BLACK] * cnt
        self._spinner_pos = 0
        self._rainbow_pos = 0
        self._inited = True
        self._configured = False
        self._clear_hw()
        return True

    def configure(self, brightness=50, offset=0, clockwise=True):
        """配置全局亮度 (0~100 百分比或 0.0~1.0 小数)、0 点灯珠偏移及旋转方向。"""
        self._require_inited("配置灯环参数")
        self.set_brightness(brightness)
        self.offset = int(offset) % self.num_leds
        self.clockwise = bool(clockwise)
        self._configured = True
        return True

    def _clear_hw(self):
        for i in range(self.num_leds):
            self._raw_buffer[i] = self.BLACK
            self._np[i] = (0, 0, 0) if self.bpp == 3 else (0, 0, 0, 0)
        self._np.write()

    @property
    def brightness(self):
        return self._brightness

    def set_brightness(self, val):
        self._require_inited("设置亮度")
        if isinstance(val, float) and 0.0 <= val <= 1.0:
            scaled = val
        elif float(val) <= 100.0:
            scaled = clamp(float(val) / 100.0, 0.0, 1.0)
        else:
            scaled = clamp(float(val) / 255.0, 0.0, 1.0)
        self._brightness = scaled
        return scaled

    def _scale_color(self, color):
        if self._brightness >= 0.999:
            return color
        if self._brightness <= 0.001:
            return (0, 0, 0) if len(color) == 3 else (0, 0, 0, 0)
        b = self._brightness
        return tuple(int(c * b) for c in color)

    @classmethod
    def resolve_color(cls, color):
        if isinstance(color, (tuple, list)):
            if len(color) >= 3:
                return cls.rgb(color[0], color[1], color[2])
            return cls.BLACK
        if isinstance(color, int):
            return cls.hex(color)
        if isinstance(color, str):
            s = color.strip().lower()
            if s in cls._COLOR_MAP:
                return cls._COLOR_MAP[s]
            if s.startswith("#") or s.startswith("0x"):
                return cls.hex(s)
        return cls.WHITE

    @staticmethod
    def rgb(r, g, b):
        return (
            int(clamp(int(r), 0, 255)),
            int(clamp(int(g), 0, 255)),
            int(clamp(int(b), 0, 255)),
        )

    @staticmethod
    def hex(hex_val):
        if isinstance(hex_val, str):
            s = hex_val.strip().lstrip("#")
            if s.lower().startswith("0x"):
                s = s[2:]
            val = int(s, 16)
        else:
            val = int(hex_val)
        return ((val >> 16) & 0xFF, (val >> 8) & 0xFF, val & 0xFF)

    @staticmethod
    def wheel(pos):
        pos = pos & 255
        if pos < 85:
            return (255 - pos * 3, pos * 3, 0)
        if pos < 170:
            pos -= 85
            return (0, 255 - pos * 3, pos * 3)
        pos -= 170
        return (pos * 3, 0, 255 - pos * 3)

    @staticmethod
    def hsv_to_rgb(h, s, v):
        if s == 0.0:
            val = int(v * 255)
            return (val, val, val)
        i = int(h * 6.0)
        f = (h * 6.0) - i
        p = v * (1.0 - s)
        q = v * (1.0 - s * f)
        t = v * (1.0 - s * (1.0 - f))
        i %= 6
        if i == 0:
            r, g, b = v, t, p
        elif i == 1:
            r, g, b = q, v, p
        elif i == 2:
            r, g, b = p, v, t
        elif i == 3:
            r, g, b = p, q, v
        elif i == 4:
            r, g, b = t, p, v
        else:
            r, g, b = v, p, q
        return (int(r * 255), int(g * 255), int(b * 255))

    def _map_ring_index(self, logical_idx):
        step = int(logical_idx) if self.clockwise else -int(logical_idx)
        return (self.offset + step) % self.num_leds

    def set_pixel(self, index, color):
        self._require_configured("设置物理灯珠")
        c = self.resolve_color(color)
        if 0 <= index < self.num_leds:
            self._raw_buffer[index] = c
            self._np[index] = self._scale_color(c)
        else:
            raise IndexError("Pixel index %d out of range (0-%d)" % (index, self.num_leds - 1))

    def get_pixel(self, index):
        self._require_inited("读取灯珠状态")
        return self._raw_buffer[index]

    def fill(self, color):
        self._require_configured("填充全环颜色")
        c = self.resolve_color(color)
        scaled = self._scale_color(c)
        for i in range(self.num_leds):
            self._raw_buffer[i] = c
            self._np[i] = scaled

    def clear(self):
        self._require_configured("清空灯环")
        self.fill(self.BLACK)

    def show(self):
        self._require_configured("刷新显示")
        for i in range(self.num_leds):
            self._np[i] = self._scale_color(self._raw_buffer[i])
        self._np.write()

    def set_ring_pixel(self, index, color, clear_others=False, show=True):
        """按逻辑环位置点亮单颗灯珠（自动应用 offset 与方向映射）。"""
        self._require_configured("设置逻辑环灯珠")
        if clear_others:
            self.clear()
        phys = self._map_ring_index(index)
        self.set_pixel(phys, color)
        if show:
            self.show()
        return phys

    def set_sector(self, start_idx, end_idx, color, clear_others=False, show=True):
        """点亮从 start_idx 到 end_idx 的扇区（支持跨 0 点环绕）。"""
        self._require_configured("设置扇区")
        if clear_others:
            self.clear()
        c = self.resolve_color(color)
        s = int(start_idx) % self.num_leds
        e = int(end_idx) % self.num_leds
        idx = s
        for _ in range(self.num_leds):
            self.set_pixel(self._map_ring_index(idx), c)
            if idx == e:
                break
            idx = (idx + 1) % self.num_leds
        if show:
            self.show()

    def set_angle(self, angle_deg, color, width=1, clear_others=True, show=True):
        """按圆周角度 (0~360°, 0°=逻辑正前方) 点亮 width 颗灯珠。"""
        self._require_configured("按角度点亮")
        if clear_others:
            self.clear()
        c = self.resolve_color(color)
        norm = (float(angle_deg) % 360.0) / 360.0
        center = int(round(norm * self.num_leds)) % self.num_leds
        w = max(1, min(self.num_leds, int(width)))
        half = w // 2
        for k in range(w):
            pos = (center - half + k) % self.num_leds
            self.set_pixel(self._map_ring_index(pos), c)
        if show:
            self.show()

    def set_half(self, side="front", color=(255, 255, 255), clear_others=True, show=True):
        """点亮方向半环: front/back/right/left/all。"""
        self._require_configured("点亮半环")
        s = str(side).strip().lower()
        n = self.num_leds
        if s in ("all", "全", "全环"):
            self.fill(color)
            if show:
                self.show()
            return
        if clear_others:
            self.clear()
        q = max(1, n // 4)
        half = max(1, n // 2)
        if s in ("front", "前", "前半环"):
            start_i = (n - q) % n
        elif s in ("right", "右", "右半环"):
            start_i = 0
        elif s in ("back", "后", "后半环"):
            start_i = q % n
        elif s in ("left", "左", "左半环"):
            start_i = (n // 2) % n
        else:
            start_i = 0

        for k in range(half):
            self.set_pixel(self._map_ring_index((start_i + k) % n), color)
        if show:
            self.show()

    def spinner_step(self, color=(0, 180, 255), tail_len=4, bg_color=(0, 0, 0), step=1):
        """非阻塞单帧彗星拖尾灯效。"""
        self._require_configured("单帧旋转灯效")
        c = self.resolve_color(color)
        bg = self.resolve_color(bg_color)
        tail = max(1, min(self.num_leds, int(tail_len)))
        self.fill(bg)
        for t in range(tail):
            idx = (self._spinner_pos - t) % self.num_leds
            fade = float(tail - t) / float(tail)
            fade = fade * fade
            col = (int(c[0] * fade), int(c[1] * fade), int(c[2] * fade))
            self.set_pixel(self._map_ring_index(idx), col)
        self.show()
        self._spinner_pos = (self._spinner_pos + int(step)) % self.num_leds

    def rainbow_step(self, step=4):
        """非阻塞单帧环形彩虹流动刷新。"""
        self._require_configured("单帧彩虹灯效")
        for i in range(self.num_leds):
            pixel_index = (int(i * 256 / self.num_leds) + self._rainbow_pos) & 255
            self.set_pixel(self._map_ring_index(i), self.wheel(pixel_index))
        self.show()
        self._rainbow_pos = (self._rainbow_pos + int(step)) & 255

    def bar_meter(self, value, max_value, color=None, empty_color=(0, 0, 0)):
        """环形进度条/电量/转速仪表盘显示。"""
        self._require_configured("进度条显示")
        empty_c = self.resolve_color(empty_color)
        active_c = self.resolve_color(color) if color is not None else None
        if max_value <= 0:
            lit_count = 0
        else:
            ratio = clamp(float(value) / float(max_value), 0.0, 1.0)
            lit_count = int(round(ratio * self.num_leds))

        for i in range(self.num_leds):
            phys = self._map_ring_index(i)
            if i < lit_count:
                if active_c is not None:
                    pixel_col = active_c
                else:
                    wheel_val = int(clamp(85 - (i / float(max(1, self.num_leds - 1))) * 85, 0, 85))
                    pixel_col = self.wheel(wheel_val)
                self.set_pixel(phys, pixel_col)
            else:
                self.set_pixel(phys, empty_c)
        self.show()

    def color_wipe(self, color, wait_ms=30):
        self._require_configured("顺次点亮")
        c = self.resolve_color(color)
        for i in range(self.num_leds):
            self.set_pixel(self._map_ring_index(i), c)
            self.show()
            if wait_ms > 0:
                sleep_ms(wait_ms)

    def deinit(self):
        if self._inited and self._np is not None:
            try:
                self._clear_hw()
            except Exception:
                pass
        gpio_guard.release_owner(self._owner_tag)
        self._inited = False
        self._configured = False
        self._np = None
        self._raw_buffer = []
        self.pin_num = None
        self.num_leds = 0
