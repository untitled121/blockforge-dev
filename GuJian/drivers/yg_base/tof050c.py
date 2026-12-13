# -*- coding: utf-8 -*-
"""
yg_base.tof050c —— TOF050C / VL6180X 激光测距传感器驱动
========================================================================
相对 v1.0 的核心修复：
  1. 修复 init() 形参写反缺陷：明确默认 i2c_id=1, sda=9, scl=8；
  2. 原生兼容直连 I2C 与 PCA9546 MuxI2CChannel；
  3. 严禁未 init() 前隐式初始化读取；未 init 时抛出清晰中文 RuntimeError；
  4. 完整暴露 STATUS_MESSAGES 与近距溢出状态码 NEAR_OVERFLOW_CODES = (12, 14) 及超量程 CLEAR_CODES = (7, 15)。
"""

from yg_hal.compat import sleep_ms, ticks_ms, ticks_diff
from yg_hal.i2c_bus import acquire_i2c, release_i2c_owner, scan_i2c_addr

DEFAULT_I2C_ADDR = 0x29
EXPECTED_MODEL_ID = 0xB4

ERROR_NONE = 0
NEAR_OVERFLOW_CODES = (12, 14)   # Raw/Range underflow (< 10mm)
CLEAR_CODES = (7, 15)            # 超量程/前方空旷 (> 500mm)
FATAL_CODES = (-1, 1, 2, 3, 4, 5)

ALS_GAIN_1 = 0x06
ALS_GAIN_1_25 = 0x05
ALS_GAIN_1_67 = 0x04
ALS_GAIN_2_5 = 0x03
ALS_GAIN_5 = 0x02
ALS_GAIN_10 = 0x01
ALS_GAIN_20 = 0x00
ALS_GAIN_40 = 0x07

_ALS_GAINS = {
    ALS_GAIN_1: 1.0,
    ALS_GAIN_1_25: 1.25,
    ALS_GAIN_1_67: 1.67,
    ALS_GAIN_2_5: 2.5,
    ALS_GAIN_5: 5.0,
    ALS_GAIN_10: 10.0,
    ALS_GAIN_20: 20.0,
    ALS_GAIN_40: 40.0,
}

STATUS_MESSAGES = {
    0: ("Success", "测量成功"),
    1: ("System error 1", "系统错误 1"),
    2: ("System error 2", "系统错误 2"),
    3: ("System error 3", "系统错误 3"),
    4: ("System error 4", "系统错误 4"),
    5: ("System error 5", "系统错误 5"),
    6: ("Early convergence estimate fail", "早收敛评估失败 (目标信号过弱)"),
    7: ("No target detected", "未检测到目标物 (超出测量范围)"),
    8: ("Ignore threshold check failed", "忽略阈值检查失败"),
    11: ("Ambient SNR error", "环境光干扰过强 / 信噪比错误"),
    12: ("Raw reading underflow", "原始读数下溢 (<10mm 近距溢出)"),
    13: ("Raw reading overflow", "原始读数溢出"),
    14: ("Range reading underflow", "测距读数下溢 (<10mm 近距溢出)"),
    15: ("Range reading overflow", "测距读数上溢 (超出有效量程)"),
}

_SCALER_VALUES = {1: 253, 2: 127, 3: 84}

_REG_IDENTIFICATION_MODEL_ID = 0x000
_REG_SYSTEM_MODE_GPIO1 = 0x011
_REG_SYSTEM_INTERRUPT_CONFIG = 0x014
_REG_SYSTEM_INTERRUPT_CLEAR = 0x015
_REG_SYSTEM_FRESH_OUT_OF_RESET = 0x016
_REG_SYSRANGE_START = 0x018
_REG_SYSRANGE_INTERMEASUREMENT_PERIOD = 0x01B
_REG_SYSRANGE_CROSSTALK_VALID_HEIGHT = 0x021
_REG_SYSRANGE_PART_TO_PART_RANGE_OFFSET = 0x024
_REG_SYSRANGE_RANGE_CHECK_ENABLES = 0x02D
_REG_SYSRANGE_VHV_RECALIBRATE = 0x02E
_REG_SYSRANGE_VHV_REPEAT_RATE = 0x031
_REG_SYSALS_START = 0x038
_REG_SYSALS_INTERMEASUREMENT_PERIOD = 0x03E
_REG_SYSALS_ANALOGUE_GAIN = 0x03F
_REG_SYSALS_INTEGRATION_PERIOD_HI = 0x040
_REG_SYSALS_INTEGRATION_PERIOD_LO = 0x041
_REG_RESULT_RANGE_STATUS = 0x04D
_REG_RESULT_INTERRUPT_STATUS_GPIO = 0x04F
_REG_RESULT_ALS_VAL = 0x050
_REG_RESULT_RANGE_VAL = 0x062
_REG_READOUT_AVERAGING_SAMPLE_PERIOD = 0x10A
_REG_I2C_SLAVE_DEVICE_ADDRESS = 0x212
_REG_RANGE_SCALER = 0x096


def parse_i2c_addr(addr, default=DEFAULT_I2C_ADDR):
    if addr is None or addr == "":
        return int(default)
    if isinstance(addr, str):
        s = addr.strip()
        return int(s, 16) if s.lower().startswith("0x") else int(s, 0)
    return int(addr)


class TOF050C(object):
    """TOF050C / VL6180X 激光测距独立类（支持直连 I2C 与 MuxI2CChannel）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "tof050c:%s" % self.name
        self._inited = False
        self._configured = False
        self._i2c = None
        self.address = DEFAULT_I2C_ADDR
        self.scaling = 2
        self.ptp_offset = 0
        self.last_status = ERROR_NONE
        self.model_id = 0
        self._continuous = False

    def _require_inited(self, action="操作 TOF050C"):
        if not self._inited or self._i2c is None:
            raise RuntimeError(
                "[TOF050C:%s] 尚未初始化 (%s 失败)，请先调用 init(i2c=...) 或 init(i2c_id=1, sda=9, scl=8)"
                % (self.name, action)
            )

    def _require_configured(self, action="读取测距"):
        self._require_inited(action)
        if not self._configured:
            raise RuntimeError(
                "[TOF050C:%s] 尚未配置量程倍率/偏置 (%s 失败)，请先调用 configure(scaling=..., offset_mm=...)"
                % (self.name, action)
            )

    def _write_reg8(self, reg, val):
        val = val & 0xFF
        try:
            self._i2c.writeto_mem(self.address, reg, bytes([val]), addrsize=16)
        except (TypeError, AttributeError):
            self._i2c.writeto(self.address, bytearray([(reg >> 8) & 0xFF, reg & 0xFF, val]))

    def _write_reg16(self, reg, val):
        hi = (val >> 8) & 0xFF
        lo = val & 0xFF
        try:
            self._i2c.writeto_mem(self.address, reg, bytes([hi, lo]), addrsize=16)
        except (TypeError, AttributeError):
            self._i2c.writeto(self.address, bytearray([(reg >> 8) & 0xFF, reg & 0xFF, hi, lo]))

    def _read_reg8(self, reg):
        try:
            return self._i2c.readfrom_mem(self.address, reg, 1, addrsize=16)[0]
        except (TypeError, AttributeError):
            self._i2c.writeto(self.address, bytearray([(reg >> 8) & 0xFF, reg & 0xFF]))
            return self._i2c.readfrom(self.address, 1)[0]

    def _read_reg16(self, reg):
        try:
            data = self._i2c.readfrom_mem(self.address, reg, 2, addrsize=16)
            return (data[0] << 8) | data[1]
        except (TypeError, AttributeError):
            self._i2c.writeto(self.address, bytearray([(reg >> 8) & 0xFF, reg & 0xFF]))
            data = self._i2c.readfrom(self.address, 2)
            return (data[0] << 8) | data[1]

    def _load_tuning_settings(self):
        tuning_table = (
            (0x0207, 0x01), (0x0208, 0x01), (0x0096, 0x00), (0x0097, 0xFD),
            (0x00E3, 0x00), (0x00E4, 0x04), (0x00E5, 0x02), (0x00E6, 0x01),
            (0x00E7, 0x03), (0x00F5, 0x02), (0x00D9, 0x05), (0x00DB, 0xCE),
            (0x00DC, 0x03), (0x00DD, 0xF8), (0x009F, 0x00), (0x00A3, 0x3C),
            (0x00B7, 0x00), (0x00BB, 0x3C), (0x00B2, 0x09), (0x00CA, 0x09),
            (0x0198, 0x01), (0x01B0, 0x17), (0x01AD, 0x00), (0x00FF, 0x05),
            (0x0100, 0x05), (0x0199, 0x05), (0x01A6, 0x1B), (0x01AC, 0x3E),
            (0x01A7, 0x1F), (0x0030, 0x00),
            (_REG_SYSTEM_MODE_GPIO1, 0x10),
            (_REG_READOUT_AVERAGING_SAMPLE_PERIOD, 0x30),
            (_REG_SYSALS_ANALOGUE_GAIN, 0x46),
            (_REG_SYSRANGE_VHV_REPEAT_RATE, 0xFF),
            (_REG_SYSALS_INTEGRATION_PERIOD_HI, 0x00),
            (_REG_SYSALS_INTEGRATION_PERIOD_LO, 0x63),
            (_REG_SYSRANGE_VHV_RECALIBRATE, 0x01),
            (_REG_SYSRANGE_INTERMEASUREMENT_PERIOD, 0x09),
            (_REG_SYSALS_INTERMEASUREMENT_PERIOD, 0x31),
            (_REG_SYSTEM_INTERRUPT_CONFIG, 0x24),
        )
        for reg, val in tuning_table:
            self._write_reg8(reg, val)

    def init(
        self,
        i2c=None,
        i2c_id=1,
        sda=9,
        scl=8,
        addr=DEFAULT_I2C_ADDR,
        scaling=2,
        freq=400000,
        i2c_cls=None,
        pin_cls=None,
        required=False,
    ):
        """
        显式初始化 TOF050C（修复 v1.0 sda/scl 写反问题，默认 i2c_id=1, sda=9, scl=8）。
        支持直接传入 PCA9546 MuxI2CChannel 作为 i2c 参数。
        """
        self.deinit()
        addr_int = parse_i2c_addr(addr, DEFAULT_I2C_ADDR)
        i2c_obj = acquire_i2c(
            self._owner_tag,
            i2c=i2c,
            bus_id=i2c_id,
            sda=sda,
            scl=scl,
            freq=freq,
            i2c_cls=i2c_cls,
            pin_cls=pin_cls,
        )

        devs, found = scan_i2c_addr(i2c_obj, addr_int)
        if not found:
            release_i2c_owner(self._owner_tag)
            msg = "[TOF050C:%s] scan=%s 未检测到 0x%02X，跳过初始化" % (
                self.name, [hex(d) for d in devs], addr_int
            )
            print(msg)
            if required:
                raise RuntimeError(msg)
            return False

        self._i2c = i2c_obj
        self.address = addr_int
        self._inited = True
        try:
            model_id = self._read_reg8(_REG_IDENTIFICATION_MODEL_ID)
            self.model_id = model_id
            if model_id != EXPECTED_MODEL_ID:
                raise RuntimeError(
                    "[TOF050C:%s] 型号 ID 不匹配，预期 0x%02X 实测 0x%02X"
                    % (self.name, EXPECTED_MODEL_ID, model_id)
                )
            fresh = self._read_reg8(_REG_SYSTEM_FRESH_OUT_OF_RESET) & 0x01
            if fresh:
                self._load_tuning_settings()
                self._write_reg8(_REG_SYSTEM_FRESH_OUT_OF_RESET, 0x00)
            self.ptp_offset = self._read_reg8(_REG_SYSRANGE_PART_TO_PART_RANGE_OFFSET)
            self.set_scaling(scaling)
        except Exception as e:
            self.deinit()
            if required:
                raise
            print("[TOF050C:%s] 初始化失败，已跳过:" % self.name, e)
            return False
        self._continuous = False
        return True

    def is_ready(self):
        return bool(self._inited and self._i2c is not None)

    def configure(self, scaling=None, offset_mm=None):
        self._require_inited("配置参数")
        if scaling is not None:
            self.set_scaling(scaling)
        if offset_mm is not None:
            self.set_offset(offset_mm)
        self._configured = True
        return True

    def set_scaling(self, scaling):
        self._require_inited("设置量程倍率")
        sc = int(scaling)
        if sc not in _SCALER_VALUES:
            raise ValueError("[TOF050C:%s] 量程倍率仅支持 1/2/3，收到 %r" % (self.name, scaling))
        self.scaling = sc
        self._write_reg16(_REG_RANGE_SCALER, _SCALER_VALUES[sc])
        self._write_reg8(_REG_SYSRANGE_PART_TO_PART_RANGE_OFFSET, self.ptp_offset // sc)
        self._write_reg8(_REG_SYSRANGE_CROSSTALK_VALID_HEIGHT, 20 // sc)
        rce = self._read_reg8(_REG_SYSRANGE_RANGE_CHECK_ENABLES)
        if sc == 1:
            self._write_reg8(_REG_SYSRANGE_RANGE_CHECK_ENABLES, rce | 0x01)
        else:
            self._write_reg8(_REG_SYSRANGE_RANGE_CHECK_ENABLES, rce & 0xFE)

    def set_offset(self, offset_mm):
        self._require_inited("设置测距偏移")
        self.ptp_offset = int(offset_mm)
        self._write_reg8(_REG_SYSRANGE_PART_TO_PART_RANGE_OFFSET, self.ptp_offset // self.scaling)

    def change_address(self, new_address):
        self._require_inited("修改 I2C 地址")
        new_addr = parse_i2c_addr(new_address, self.address)
        if new_addr < 0x08 or new_addr > 0x77:
            raise ValueError("[TOF050C:%s] I2C 地址 0x%02X 超出合法范围 (0x08~0x77)" % (self.name, new_addr))
        self._write_reg8(_REG_I2C_SLAVE_DEVICE_ADDRESS, new_addr & 0x7F)
        self.address = new_addr
        return new_addr

    def read_range(self, timeout_ms=500):
        self._require_configured("单次测距")
        start_time = ticks_ms()
        while not (self._read_reg8(_REG_RESULT_RANGE_STATUS) & 0x01):
            if ticks_diff(ticks_ms(), start_time) > int(timeout_ms):
                raise TimeoutError("Timeout waiting for TOF050C device ready")
            sleep_ms(1)
        self._write_reg8(_REG_SYSRANGE_START, 0x01)
        start_time = ticks_ms()
        while not (self._read_reg8(_REG_RESULT_INTERRUPT_STATUS_GPIO) & 0x04):
            if ticks_diff(ticks_ms(), start_time) > int(timeout_ms):
                raise TimeoutError("Timeout waiting for TOF050C measurement")
            sleep_ms(1)
        raw_range = self._read_reg8(_REG_RESULT_RANGE_VAL)
        self.last_status = (self._read_reg8(_REG_RESULT_RANGE_STATUS) >> 4) & 0x0F
        self._write_reg8(_REG_SYSTEM_INTERRUPT_CLEAR, 0x07)
        return raw_range * self.scaling

    def read_mm(self, ignore_error=False, timeout_ms=500):
        """单次测距(mm)；默认有效返回 mm，error 时仅 ignore_error=True 返回原始值，否则返回 -1。"""
        self._require_configured("读取毫米距离")
        try:
            dist_mm = self.read_range(timeout_ms=timeout_ms)
        except Exception:
            self.last_status = -1
            return -1
        if self.last_status == ERROR_NONE or ignore_error:
            return int(dist_mm)
        return -1

    def read_cm(self, ignore_error=False, timeout_ms=500):
        mm = self.read_mm(ignore_error=ignore_error, timeout_ms=timeout_ms)
        return -1.0 if mm < 0 else round(mm / 10.0, 1)

    def read_sample(self, timeout_ms=80):
        """
        返回 (dist_mm, status) 二元组（兼容近距溢出状态码 12/14 与超量程状态码 7/15）。
        异常/超时时返回 (-1, -1)。
        """
        self._require_configured("采集距离与状态帧")
        try:
            dist_mm = int(self.read_range(timeout_ms=timeout_ms))
            return dist_mm, int(self.last_status)
        except Exception:
            self.last_status = -1
            return -1, -1

    def status_code(self):
        self._require_inited("读取状态码")
        return int(self.last_status)

    def is_valid(self):
        self._require_inited("检查测距有效")
        return self.last_status == ERROR_NONE

    def is_near_overflow(self):
        self._require_inited("检查近距溢出")
        return self.last_status in NEAR_OVERFLOW_CODES

    def is_clear(self):
        self._require_inited("检查空旷超量程")
        return self.last_status in CLEAR_CODES

    def status_message(self, status=None, lang="zh"):
        self._require_inited("读取状态说明")
        st = self.last_status if status is None else int(status)
        pair = STATUS_MESSAGES.get(st, ("Unknown (%s)" % st, "未知状态 (%s)" % st))
        return pair[1] if lang in ("zh", "cn") else pair[0]

    def start_continuous(self, period_ms=40):
        self._require_configured("启动连续测距")
        p = max(10, min(2550, int(period_ms)))
        period_reg = max(0, min(254, (p // 10) - 1))
        self._write_reg8(_REG_SYSRANGE_INTERMEASUREMENT_PERIOD, period_reg)
        self._write_reg8(_REG_SYSRANGE_START, 0x03)
        self._continuous = True
        return True

    def is_continuous_ready(self):
        self._require_inited("查询连续测距就绪")
        return bool(self._read_reg8(_REG_RESULT_INTERRUPT_STATUS_GPIO) & 0x04)

    def read_continuous_mm(self):
        self._require_configured("读取连续测距")
        raw_range = self._read_reg8(_REG_RESULT_RANGE_VAL)
        self.last_status = (self._read_reg8(_REG_RESULT_RANGE_STATUS) >> 4) & 0x0F
        self._write_reg8(_REG_SYSTEM_INTERRUPT_CLEAR, 0x07)
        return int(raw_range * self.scaling)

    def stop_continuous(self):
        self._require_inited("停止连续测距")
        self._write_reg8(_REG_SYSRANGE_START, 0x01)
        self._continuous = False
        return True

    def read_lux(self, gain=ALS_GAIN_5, integration_ms=100, timeout_ms=500):
        self._require_inited("读取环境光照度")
        reg = (self._read_reg8(_REG_SYSTEM_INTERRUPT_CONFIG) & ~0x38) | (0x04 << 3)
        self._write_reg8(_REG_SYSTEM_INTERRUPT_CONFIG, reg)
        self._write_reg8(_REG_SYSALS_INTEGRATION_PERIOD_HI, (integration_ms >> 8) & 0xFF)
        self._write_reg8(_REG_SYSALS_INTEGRATION_PERIOD_LO, integration_ms & 0xFF)
        g_reg = gain if gain in _ALS_GAINS else ALS_GAIN_1
        self._write_reg8(_REG_SYSALS_ANALOGUE_GAIN, 0x40 | g_reg)
        self._write_reg8(_REG_SYSALS_START, 0x01)
        start_time = ticks_ms()
        while True:
            st_gpio = (self._read_reg8(_REG_RESULT_INTERRUPT_STATUS_GPIO) >> 3) & 0x07
            if st_gpio == 0x04:
                break
            if ticks_diff(ticks_ms(), start_time) > int(timeout_ms):
                raise TimeoutError("Timeout waiting for TOF050C ALS")
            sleep_ms(1)
        raw_als = self._read_reg16(_REG_RESULT_ALS_VAL)
        self._write_reg8(_REG_SYSTEM_INTERRUPT_CLEAR, 0x07)
        lux = (0.32 * raw_als) / _ALS_GAINS.get(g_reg, 1.0) * (100.0 / integration_ms)
        return round(lux, 2)

    def deinit(self):
        self._inited = False
        self._configured = False
        self._i2c = None
        self._continuous = False
        release_i2c_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
