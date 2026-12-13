# -*- coding: utf-8 -*-
"""
yg_base.color_tcs —— TCS34725 I2C 颜色传感器驱动
=================================================
特性：
- 严格三步显式初始化：init(i2c / bus+pins) -> configure(kr, kg, kb) / calibrate_white() -> 读值/识别；
- 完全支持 PCA9546 MuxI2CChannel 代理与同总线多传感器共享；
- 白平衡系数为实例级私有状态，禁止模块全局变量串扰与隐式 JSON 自动读写；
- 绝不做 (sda, scl) 引脚反接试探。
"""

from yg_hal.compat import Pin, I2C, clamp, sleep_ms
from yg_hal.gpio_guard import gpio_guard
from yg_hal.i2c_bus import acquire_i2c, release_i2c_owner, scan_i2c_addr


TCS34725_ADDR = 0x29
_COMMAND_BIT = 0x80

_REG_ENABLE = 0x00
_REG_ATIME = 0x01
_REG_CONTROL = 0x0F
_REG_ID = 0x12
_REG_CDATAL = 0x14

_ENABLE_PON = 0x01
_ENABLE_AEN = 0x02

VALID_CHIP_IDS = (0x44, 0x4D, 0x10)

GAIN_1X = 0x00
GAIN_4X = 0x01
GAIN_16X = 0x02
GAIN_60X = 0x03

ATIME_2_4MS = 0xFF
ATIME_24MS = 0xF6
ATIME_50MS = 0xEB
ATIME_101MS = 0xD5
ATIME_154MS = 0xC0

COLOR_NAMES_CN = {
    "RED": "红色",
    "ORANGE": "橙色",
    "YELLOW": "黄色",
    "GREEN": "绿色",
    "CYAN": "青色",
    "BLUE": "蓝色",
    "PURPLE": "紫色",
    "MAGENTA": "品红",
    "WHITE": "白色",
    "BLACK": "黑色",
    "UNKNOWN": "未知",
}


def rgb_to_hsv(r, g, b):
    """将 0~255 RGB 转为 (h: 0~360, s: 0~1, v: 0~1)。"""
    rf = clamp(float(r) / 255.0, 0.0, 1.0)
    gf = clamp(float(g) / 255.0, 0.0, 1.0)
    bf = clamp(float(b) / 255.0, 0.0, 1.0)
    mx = max(rf, gf, bf)
    mn = min(rf, gf, bf)
    df = mx - mn
    if df <= 1e-6:
        h = 0.0
    elif mx == rf:
        h = (60.0 * ((gf - bf) / df) + 360.0) % 360.0
    elif mx == gf:
        h = (60.0 * ((bf - rf) / df) + 120.0) % 360.0
    else:
        h = (60.0 * ((rf - gf) / df) + 240.0) % 360.0
    s = 0.0 if mx <= 1e-6 else (df / mx)
    v = mx
    return h, s, v


def classify_rgb(r, g, b, raw_c=None, dark_thresh=25):
    """基于 HSV 阈值将校准后 RGB 分类为标准颜色名称。"""
    if raw_c is not None and raw_c <= dark_thresh:
        return "BLACK"
    h, s, v = rgb_to_hsv(r, g, b)
    if v < 0.14:
        return "BLACK"
    if s < 0.22:
        return "WHITE" if v >= 0.45 else "BLACK"
    if h < 15.0 or h >= 340.0:
        return "RED"
    if h < 38.0:
        return "ORANGE"
    if h < 70.0:
        return "YELLOW"
    if h < 155.0:
        return "GREEN"
    if h < 195.0:
        return "CYAN"
    if h < 255.0:
        return "BLUE"
    if h < 295.0:
        return "PURPLE"
    return "MAGENTA"


class ColorTCS(object):
    """TCS34725 颜色传感器显式控制类（支持多实例、Mux 通道复用与私有白平衡）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "color_tcs:%s" % self.name
        self._inited = False
        self._configured = False
        self.i2c = None
        self.addr = TCS34725_ADDR
        self.chip_id = None
        self.led_pin_num = None
        self._led_pin = None
        self._led_on = False
        self.atime = ATIME_50MS
        self.gain = GAIN_4X
        self._wb_factors = (1.0, 1.0, 1.0)
        self._dark_thresh = 25
        self._c_ref = None

    def _require_inited(self, action="操作颜色传感器"):
        if not self._inited or self.i2c is None:
            raise RuntimeError(
                "[ColorTCS:%s] 尚未初始化 I2C (%s 失败)，请先调用 init(i2c=... 或 i2c_id/sda/scl)"
                % (self.name, action)
            )

    def _require_configured(self, action="颜色识别"):
        self._require_inited(action)
        if not self._configured:
            raise RuntimeError(
                "[ColorTCS:%s] 尚未配置白平衡系数 (%s 失败)，请先调用 configure(kr, kg, kb) 或 calibrate_white()"
                % (self.name, action)
            )

    def _write_reg(self, reg, val):
        self.i2c.writeto_mem(self.addr, _COMMAND_BIT | (reg & 0x1F), bytes([val & 0xFF]))

    def _read_u8(self, reg):
        data = self.i2c.readfrom_mem(self.addr, _COMMAND_BIT | (reg & 0x1F), 1)
        return data[0]

    def _read_rgbc_bytes(self):
        data = self.i2c.readfrom_mem(self.addr, _COMMAND_BIT | _REG_CDATAL, 8)
        c = data[0] | (data[1] << 8)
        r = data[2] | (data[3] << 8)
        g = data[4] | (data[5] << 8)
        b = data[6] | (data[7] << 8)
        return r, g, b, c

    def init(
        self,
        i2c=None,
        i2c_id=None,
        sda=None,
        scl=None,
        addr=TCS34725_ADDR,
        led_pin=None,
        freq=400000,
        verify_chip_id=False,
        strict=True,
        i2c_cls=None,
        pin_cls=None,
    ):
        """显式初始化 I2C 链路与可选补光灯引脚，并通过 scan() 检测 0x29。"""
        self.deinit()
        if i2c is None and (i2c_id is None or sda is None or scl is None):
            raise RuntimeError(
                "[ColorTCS:%s] 必须显式传入 i2c 对象(或 MuxI2CChannel)或 (i2c_id, sda, scl)"
                % self.name
            )

        self.addr = int(addr)
        p_cls = pin_cls if pin_cls is not None else Pin
        i_cls = i2c_cls if i2c_cls is not None else I2C

        if led_pin is not None:
            l_num = int(led_pin)
            gpio_guard.claim_pin(l_num, owner=self._owner_tag, role="tcs_led")
            self.led_pin_num = l_num
            if p_cls is not None:
                try:
                    self._led_pin = p_cls(l_num, getattr(p_cls, "OUT", 1))
                    self._led_pin.value(0)
                except Exception:
                    self._led_pin = None
            self._led_on = False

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
                msg = "[ColorTCS:%s] 总线 scan=%s 未检测到 0x%02X" % (
                    self.name,
                    [hex(d) for d in devs],
                    self.addr,
                )
                if strict:
                    raise RuntimeError(msg)
                print(msg + "，跳过初始化")
                self.deinit()
                return False

            self.i2c = i2c_obj
            try:
                cid = self._read_u8(_REG_ID)
            except Exception:
                cid = None
            self.chip_id = cid

            if verify_chip_id and cid not in VALID_CHIP_IDS:
                raise RuntimeError(
                    "[ColorTCS:%s] 地址 0x%02X 芯片 ID 异常 (0x%02X)，该地址可能挂载了 TOF050C"
                    % (self.name, self.addr, 0 if cid is None else cid)
                )

            self._write_reg(_REG_ENABLE, _ENABLE_PON)
            sleep_ms(3)
            self._write_reg(_REG_ENABLE, _ENABLE_PON | _ENABLE_AEN)
            self._write_reg(_REG_ATIME, self.atime)
            self._write_reg(_REG_CONTROL, self.gain)
        except Exception:
            self.deinit()
            raise

        self._inited = True
        self._configured = False
        return True

    def configure(
        self,
        kr=1.0,
        kg=1.0,
        kb=1.0,
        atime=None,
        gain=None,
        dark_thresh=25,
        c_ref=None,
    ):
        """显式配置实例级白平衡系数 (kr, kg, kb) 与积分时间/增益。"""
        self._require_inited("配置参数")
        f_r = float(kr)
        f_g = float(kg)
        f_b = float(kb)
        if f_r <= 0.0 or f_g <= 0.0 or f_b <= 0.0:
            raise ValueError("[ColorTCS:%s] 白平衡系数 (kr, kg, kb) 必须大于 0" % self.name)
        self._wb_factors = (f_r, f_g, f_b)
        self._dark_thresh = max(0, int(dark_thresh))
        self._c_ref = None if c_ref is None else max(1.0, float(c_ref))

        if atime is not None:
            self.atime = int(atime) & 0xFF
            self._write_reg(_REG_ATIME, self.atime)
        if gain is not None:
            self.gain = int(gain) & 0x03
            self._write_reg(_REG_CONTROL, self.gain)

        self._configured = True
        return True

    def get_wb_factors(self):
        self._require_configured("读取白平衡系数")
        return self._wb_factors

    def set_led(self, on):
        self._require_inited("控制补光灯")
        if self.led_pin_num is None:
            raise RuntimeError(
                "[ColorTCS:%s] 初始化时未绑定 led_pin，无法控制补光灯" % self.name
            )
        state = 1 if on else 0
        self._led_on = bool(state)
        if self._led_pin is not None:
            self._led_pin.value(state)
        return self._led_on

    def read_raw(self):
        """读取原始 16 位 RGBC 四通道值 (r, g, b, c)。"""
        self._require_inited("读取原始 RGBC")
        return self._read_rgbc_bytes()

    def calibrate_white(self, samples=5, sample_delay_ms=20, led_on=True):
        """对准白色参考面采样并计算本实例专属白平衡系数，不写文件。"""
        self._require_inited("白平衡标定")
        n = max(1, int(samples))
        prev_led = self._led_on
        if led_on and self.led_pin_num is not None:
            self.set_led(True)

        sum_r = 0.0
        sum_g = 0.0
        sum_b = 0.0
        sum_c = 0.0
        try:
            for i in range(n):
                r, g, b, c = self.read_raw()
                sum_r += float(r)
                sum_g += float(g)
                sum_b += float(b)
                sum_c += float(c)
                if i < n - 1 and sample_delay_ms > 0:
                    sleep_ms(int(sample_delay_ms))
        finally:
            if led_on and self.led_pin_num is not None and not prev_led:
                self.set_led(False)

        avg_r = max(1.0, sum_r / n)
        avg_g = max(1.0, sum_g / n)
        avg_b = max(1.0, sum_b / n)
        avg_c = max(1.0, sum_c / n)
        ref = max(avg_r, avg_g, avg_b)
        kr = round(ref / avg_r, 4)
        kg = round(ref / avg_g, 4)
        kb = round(ref / avg_b, 4)
        self.configure(kr=kr, kg=kg, kb=kb, dark_thresh=self._dark_thresh, c_ref=avg_c)
        return (kr, kg, kb)

    def _balance_rgb(self, r, g, b, c):
        kr, kg, kb = self._wb_factors
        rw = float(r) * kr
        gw = float(g) * kg
        bw = float(b) * kb
        mx = max(rw, gw, bw)
        if c <= self._dark_thresh or mx <= 1e-6:
            scale = (float(c) / float(max(1, self._dark_thresh))) * 0.12 if mx > 1e-6 else 0.0
            if mx <= 1e-6:
                return (0, 0, 0)
            factor = clamp(scale, 0.0, 0.14) * (255.0 / mx)
            return (
                int(clamp(rw * factor, 0, 255)),
                int(clamp(gw * factor, 0, 255)),
                int(clamp(bw * factor, 0, 255)),
            )

        bright = 1.0
        if self._c_ref is not None and self._c_ref > 0.0:
            bright = clamp(float(c) / (0.35 * self._c_ref), 0.35, 1.0)
        factor = (255.0 * bright) / mx
        return (
            int(clamp(round(rw * factor), 0, 255)),
            int(clamp(round(gw * factor), 0, 255)),
            int(clamp(round(bw * factor), 0, 255)),
        )

    def read_rgb(self):
        """读取经过白平衡归一化后的 (r, g, b)（0~255）。"""
        self._require_configured("读取白平衡 RGB")
        r, g, b, c = self.read_raw()
        return self._balance_rgb(r, g, b, c)

    def detect_color(self):
        """识别当前颜色并返回完整字典 {name, name_cn, rgb, hsv, raw}。"""
        self._require_configured("识别颜色")
        raw = self.read_raw()
        rgb = self._balance_rgb(*raw)
        hsv = rgb_to_hsv(*rgb)
        cname = classify_rgb(rgb[0], rgb[1], rgb[2], raw_c=raw[3], dark_thresh=self._dark_thresh)
        return {
            "name": cname,
            "name_cn": COLOR_NAMES_CN.get(cname, cname),
            "rgb": rgb,
            "hsv": hsv,
            "raw": raw,
        }

    def detect_color_name(self):
        return self.detect_color()["name"]

    def is_color(self, target_name):
        t = str(target_name).strip().upper()
        cur = self.detect_color_name()
        return cur == t or COLOR_NAMES_CN.get(cur) == str(target_name).strip()

    def deinit(self):
        if self._led_pin is not None:
            try:
                self._led_pin.value(0)
            except Exception:
                pass
        if self.i2c is not None:
            try:
                self._write_reg(_REG_ENABLE, 0x00)
            except Exception:
                pass
        gpio_guard.release_owner(self._owner_tag)
        release_i2c_owner(self._owner_tag)
        self._inited = False
        self._configured = False
        self.i2c = None
        self._led_pin = None
        self.led_pin_num = None
        self._led_on = False
