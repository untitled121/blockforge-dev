# -*- coding: utf-8 -*-
"""
yg_base.battery —— 电源电压监测模块（placeholder 占位 / adc 真实采样双模式）
========================================================================
设计要点（消除 v1.0 硬编码 return 8.2 的虚假行为）：
  - mode='placeholder'：不占用 ADC 引脚，首次读取时打印一次性明确未接硬件提示，始终返回 0.0；
  - mode='adc'：必须先 init(mode='adc', pin=...) 占用 ADC 引脚，再显式调用 configure(divider_ratio=..., low_voltage=...)
    才能读取电压；未配置分压系数直接读压会抛出中文 RuntimeError。
"""

from yg_hal.compat import Pin, clamp, machine
from yg_hal.gpio_guard import gpio_guard

try:
    from machine import ADC as _MachineADC
except ImportError:
    _MachineADC = None


class BatteryMonitor(object):
    """电源电压采集与低压判断类（支持 placeholder 与 adc 双模式）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "battery:%s" % self.name
        self._inited = False
        self._configured = False
        self.mode = None
        self.pin_num = None
        self._adc = None
        self._placeholder_warned = False

        # ADC 系数（需通过 configure 显式提供）
        self.divider_ratio = None
        self.vref = 3.3
        self.adc_max = 4095
        self.low_voltage = 6.8
        self.filter_samples = 8
        self.ema_alpha = 0.35
        self._ema_voltage = None

    def _require_inited(self, action="读取电池状态"):
        if not self._inited:
            raise RuntimeError(
                "[Battery:%s] 尚未初始化 (%s 失败)，请先调用 init(mode='placeholder'|'adc', pin=...)"
                % (self.name, action)
            )

    def init(self, mode="placeholder", pin=None, adc_obj=None, adc_cls=None, pin_cls=None):
        """
        显式初始化电源监测模式。
        :param mode: 'placeholder'（无硬件占位）或 'adc'（真实 ADC 分压采样）
        :param pin: mode='adc' 时必须传入 ADC 引脚编号
        """
        self.deinit()
        m = str(mode).strip().lower()
        if m not in ("placeholder", "adc"):
            raise RuntimeError("[Battery:%s] 不支持的模式 %r，仅支持 'placeholder' 或 'adc'" % (self.name, mode))

        self.mode = m
        self._placeholder_warned = False
        self._ema_voltage = None

        if m == "placeholder":
            if pin is not None:
                raise RuntimeError("[Battery:%s] placeholder 模式不应传入 pin (%r)" % (self.name, pin))
            self._inited = True
            self._configured = True
            return True

        # adc 模式严格要求显式传入引脚
        if pin is None:
            raise RuntimeError("[Battery:%s] adc 模式必须显式指定 ADC 引脚 pin，严禁隐式猜引脚" % self.name)
        p_num = int(pin)
        gpio_guard.claim_pin(p_num, owner=self._owner_tag, role="battery_adc")

        try:
            if adc_obj is not None:
                self._adc = adc_obj
            else:
                a_cls = adc_cls if adc_cls is not None else (
                    _MachineADC or (getattr(machine, "ADC", None) if machine is not None else None)
                )
                p_cls = pin_cls if pin_cls is not None else Pin
                if a_cls is None or p_cls is None:
                    raise RuntimeError(
                        "[Battery:%s] 当前环境缺少 machine.ADC 且未传入测试 Mock adc_obj" % self.name
                    )
                adc = a_cls(p_cls(p_num))
                if hasattr(adc, "atten") and hasattr(a_cls, "ATTN_11DB"):
                    adc.atten(a_cls.ATTN_11DB)
                self._adc = adc
        except Exception:
            gpio_guard.release_owner(self._owner_tag)
            raise

        self.pin_num = p_num
        self._inited = True
        self._configured = False
        return True

    def configure(
        self,
        divider_ratio,
        vref=3.3,
        adc_max=4095,
        low_voltage=6.8,
        filter_samples=8,
        ema_alpha=0.35,
    ):
        """显式配置分压系数、参考电压、量程与低电量告警阈值。"""
        self._require_inited("配置电池系数")
        if divider_ratio is None or float(divider_ratio) <= 0.0:
            raise RuntimeError("[Battery:%s] 分压系数 divider_ratio 必须 > 0" % self.name)
        self.divider_ratio = float(divider_ratio)
        self.vref = float(vref)
        self.adc_max = max(1, int(adc_max))
        self.low_voltage = float(low_voltage)
        self.filter_samples = max(1, int(filter_samples))
        self.ema_alpha = clamp(float(ema_alpha), 0.05, 1.0)
        self._ema_voltage = None
        self._configured = True
        return True

    def _sample_once_v(self):
        if hasattr(self._adc, "read_uv"):
            uv = float(self._adc.read_uv())
            pin_v = uv / 1000000.0
        elif hasattr(self._adc, "read"):
            raw = float(self._adc.read())
            pin_v = (raw / float(self.adc_max)) * self.vref
        elif hasattr(self._adc, "read_u16"):
            raw16 = float(self._adc.read_u16())
            pin_v = (raw16 / 65535.0) * self.vref
        else:
            raise RuntimeError("[Battery:%s] ADC 对象缺少 read_uv/read/read_u16 接口" % self.name)
        return pin_v * self.divider_ratio

    def read_voltage(self):
        """
        读取当前电池电压 (V)。
        placeholder 模式首次打印提示并恒定返回 0.0；adc 模式返回滤波后真实分压电压。
        """
        self._require_inited("读取电压")
        if self.mode == "placeholder":
            if not self._placeholder_warned:
                print("[Battery:%s] 未接入硬件电压采样（placeholder 模式），返回占位 0.0V" % self.name)
                self._placeholder_warned = True
            return 0.0

        if not self._configured or self.divider_ratio is None:
            raise RuntimeError(
                "[Battery:%s] adc 模式尚未配置分压系数，请先调用 configure(divider_ratio=...)"
                % self.name
            )

        samples = [self._sample_once_v() for _ in range(self.filter_samples)]
        samples.sort()
        if len(samples) >= 4:
            # 去头去尾取均值抑毛刺
            trimmed = samples[1:-1]
            inst_v = sum(trimmed) / float(len(trimmed))
        else:
            inst_v = sum(samples) / float(len(samples))

        if self._ema_voltage is None:
            self._ema_voltage = inst_v
        else:
            self._ema_voltage = self.ema_alpha * inst_v + (1.0 - self.ema_alpha) * self._ema_voltage
        return round(self._ema_voltage, 3)

    def is_low(self):
        """判断当前是否低于低电量告警阈值；placeholder 模式返回 False。"""
        self._require_inited("检查低电量")
        if self.mode == "placeholder":
            self.read_voltage()
            return False
        return self.read_voltage() < self.low_voltage

    def deinit(self):
        self._inited = False
        self._configured = False
        self.mode = None
        self.pin_num = None
        self._adc = None
        self._placeholder_warned = False
        self._divider_ratio = None
        self.divider_ratio = None
        self._ema_voltage = None
        gpio_guard.release_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
