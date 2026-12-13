# -*- coding: utf-8 -*-
"""
yg_hal.at8236 —— AT8236 双路对称慢衰减 PWM 电机驱动 + ESP32-S3 硬件 PCNT 编码器
========================================================================
设计要点（清理 v1.0 历史包袱）：
  - 彻底剔除 v1.0 中无消费线程的 _computeMotorPID / setMotorRPM / setMotorTargetAngle 等僵尸代码；
  - 所有引脚通过 gpio_guard 独占登记，初始化失败自动回滚；
  - 硬件 PCNT 编码器维持模块级 _ACTIVE_PCNT_ENCODERS 注册表与 __del__/deinit 回收机制，
    防止同会话 Soft-Reboot / 重复 init 触发 "PCNT unit already used"。
"""

from .compat import HAS_MACHINE, Pin, PWM, clamp, machine
from .gpio_guard import gpio_guard

try:
    from machine import Encoder as _MachineEncoder
except ImportError:
    _MachineEncoder = None

SPEED_MAX = 1000
DEFAULT_PWM_FREQ = 25000

# ESP32-S3 常用电机编码器引脚与 PCNT Unit 推荐映射（可被显式 unit 参数覆盖）
_DEFAULT_PIN_TO_PCNT_UNIT = {
    (12, 13): 0, (13, 12): 0,
    (46, 9):  1, (9, 46):  1,
    (17, 18): 2, (18, 17): 2,
    (6, 7):   3, (7, 6):   3,
}

# 模块级活跃 PCNT Unit 注册表: unit(int) -> PCNTEncoder
_ACTIVE_PCNT_ENCODERS = {}

# 软件四倍频状态转换表
_QDEC = (0, 1, -1, 0, -1, 0, 0, 1, 1, 0, 0, -1, 0, -1, 1, 0)


def _resolve_hw_encoder_cls(enc_cls=None):
    if enc_cls is not None:
        return enc_cls
    if _MachineEncoder is not None:
        return _MachineEncoder
    if machine is not None and hasattr(machine, "Encoder"):
        return machine.Encoder
    try:
        from machine import Encoder as _Enc
        return _Enc
    except Exception:
        return None


def _pick_pcnt_unit(pin_a, pin_b, explicit_unit=None):
    if explicit_unit is not None:
        u = int(explicit_unit)
        if u < 0 or u > 3:
            raise RuntimeError("[PCNT配置错误] ESP32-S3 仅支持 PCNT Unit 0~3，收到 %r" % (explicit_unit,))
        return u
    mapped = _DEFAULT_PIN_TO_PCNT_UNIT.get((int(pin_a), int(pin_b)))
    if mapped is not None:
        return mapped
    for candidate in (0, 1, 2, 3):
        if candidate not in _ACTIVE_PCNT_ENCODERS:
            return candidate
    return 0


class PCNTEncoder(object):
    """ESP32-S3 硬件 PCNT 正交编码器（4 倍频硬件计数，带同会话重入回收与软中断兜底）。"""

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "pcnt:%s" % self.name
        self._inited = False
        self._hw_enc = None
        self._unit = None
        self._pin_a_num = None
        self._pin_b_num = None
        self._a = None
        self._b = None
        self._soft_count = 0
        self._prev = 0

    def init(
        self,
        pin_a,
        pin_b,
        unit=None,
        filter_ns=1000,
        software_fallback=True,
        enc_cls=None,
        pin_cls=None,
    ):
        """显式初始化正交编码器引脚并申请 PCNT 单元。"""
        self.deinit()
        if pin_a is None or pin_b is None:
            raise RuntimeError("[PCNTEncoder:%s] 必须显式指定 pin_a 与 pin_b" % self.name)

        pa_num = int(pin_a)
        pb_num = int(pin_b)
        gpio_guard.claim_pins(((pa_num, "enc_a"), (pb_num, "enc_b")), owner=self._owner_tag)
        self._pin_a_num = pa_num
        self._pin_b_num = pb_num

        resolved_enc = _resolve_hw_encoder_cls(enc_cls)
        p_cls = pin_cls if pin_cls is not None else Pin

        if resolved_enc is not None:
            chosen_unit = _pick_pcnt_unit(pa_num, pb_num, explicit_unit=unit)
            prev_enc = _ACTIVE_PCNT_ENCODERS.get(chosen_unit)
            if prev_enc is not None and prev_enc is not self:
                try:
                    prev_enc.deinit()
                except Exception:
                    pass
            try:
                self._hw_enc = resolved_enc(chosen_unit, pa_num, pb_num, phases=4, filter_ns=int(filter_ns))
                self._hw_enc.value(0)
                self._unit = chosen_unit
                _ACTIVE_PCNT_ENCODERS[chosen_unit] = self
                self._inited = True
                return True
            except Exception as e:
                self._hw_enc = None
                self._unit = None
                if not software_fallback:
                    gpio_guard.release_owner(self._owner_tag)
                    raise RuntimeError("[PCNTEncoder:%s] 硬件 PCNT Unit %s 初始化失败: %s" % (self.name, chosen_unit, e))

        if p_cls is not None and HAS_MACHINE:
            try:
                mode_a = p_cls.IN if pa_num >= 46 else getattr(p_cls, "PULL_UP", p_cls.IN)
                mode_b = p_cls.IN if pb_num >= 46 else getattr(p_cls, "PULL_UP", p_cls.IN)
                self._a = p_cls(pa_num, p_cls.IN, mode_a)
                self._b = p_cls(pb_num, p_cls.IN, mode_b)
                self._prev = (self._a.value() << 1) | self._b.value()
                irq_trig = getattr(p_cls, "IRQ_RISING", 1) | getattr(p_cls, "IRQ_FALLING", 2)
                self._a.irq(handler=self._irq, trigger=irq_trig)
                self._b.irq(handler=self._irq, trigger=irq_trig)
                self._inited = True
                return True
            except Exception as e:
                gpio_guard.release_owner(self._owner_tag)
                raise RuntimeError("[PCNTEncoder:%s] 软中断编码器初始化失败: %s" % (self.name, e))

        # 离线无硬件（非 PCNT Mock）时允许以软计数模式运行，方便脱离硬件仿真
        self._inited = True
        return True

    def _require_inited(self, action="读取编码器"):
        if not self._inited:
            raise RuntimeError("[PCNTEncoder:%s] 尚未初始化 (%s 失败)，请先调用 init(pin_a, pin_b)" % (self.name, action))

    def _irq(self, pin):
        try:
            cur = (self._a.value() << 1) | self._b.value()
            self._soft_count += _QDEC[(self._prev << 2) | cur]
            self._prev = cur
        except Exception:
            pass

    @property
    def count(self):
        self._require_inited("读取 count")
        if self._hw_enc is not None:
            return int(self._hw_enc.value())
        return int(self._soft_count)

    @count.setter
    def count(self, val):
        self._require_inited("设置 count")
        if self._hw_enc is not None:
            self._hw_enc.value(int(val))
        else:
            self._soft_count = int(val)

    def value(self, val=None):
        if val is not None:
            self.count = val
            return int(val)
        return self.count

    def clear(self):
        self._require_inited("清零编码器")
        if self._hw_enc is not None:
            self._hw_enc.value(0)
        else:
            self._soft_count = 0

    def deinit(self):
        if self._hw_enc is not None:
            try:
                self._hw_enc.deinit()
            except Exception:
                pass
            self._hw_enc = None
        if self._unit is not None:
            if _ACTIVE_PCNT_ENCODERS.get(self._unit) is self:
                _ACTIVE_PCNT_ENCODERS.pop(self._unit, None)
            self._unit = None
        for p in (self._a, self._b):
            if p is not None:
                try:
                    p.irq(handler=None)
                except Exception:
                    pass
        self._a = None
        self._b = None
        self._inited = False
        self._pin_a_num = None
        self._pin_b_num = None
        self._soft_count = 0
        gpio_guard.release_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass


class AT8236Channel(object):
    """
    AT8236 单路直流电机 + 可选硬件 PCNT 编码器封装。
    严格三步流程：init(引脚) -> configure(方向/每圈脉冲/编码器极性) -> set_pwm/set_pct/read_ticks。
    """

    def __init__(self, name="default"):
        self.name = str(name or "default")
        self._owner_tag = "at8236:%s" % self.name
        self._inited = False
        self._configured = False
        self.in1_pin = None
        self.in2_pin = None
        self._pwm1 = None
        self._pwm2 = None
        self.encoder = None
        self.direction = 1
        self.enc_invert = 1
        self.ticks_per_rev = 0.0
        self._last_pwm = 0
        self._duty1 = 0
        self._duty2 = 0

    def _require_inited(self, action="控制 AT8236"):
        if not self._inited:
            raise RuntimeError(
                "[AT8236:%s] 尚未初始化引脚 (%s 失败)，请先调用 init(in1=..., in2=...)"
                % (self.name, action)
            )

    def _require_configured(self, action="驱动 AT8236"):
        self._require_inited(action)
        if not self._configured:
            raise RuntimeError(
                "[AT8236:%s] 尚未配置转向与编码器参数 (%s 失败)，请先调用 configure(direction=..., ticks_per_rev=..., enc_invert=...)"
                % (self.name, action)
            )

    def init(
        self,
        in1,
        in2,
        enc_a=None,
        enc_b=None,
        enc_unit=None,
        freq=DEFAULT_PWM_FREQ,
        direction=1,
        enc_invert=1,
        ticks_per_rev=0.0,
        pwm_factory=None,
        pwm_cls=None,
        pin_cls=None,
        enc_cls=None,
    ):
        """显式初始化 AT8236 两路 PWM 引脚与可选正交编码器引脚（完成后即允许第 1 层开环输出与刹车）。"""
        self.deinit()
        if in1 is None or in2 is None:
            raise RuntimeError("[AT8236:%s] 必须显式指定 in1 与 in2 引脚" % self.name)
        if (enc_a is None) ^ (enc_b is None):
            raise RuntimeError("[AT8236:%s] 编码器引脚 enc_a 与 enc_b 必须成对传入" % self.name)

        p1 = int(in1)
        p2 = int(in2)
        gpio_guard.claim_pins(((p1, "in1"), (p2, "in2")), owner=self._owner_tag)

        try:
            w_cls = pwm_cls if pwm_cls is not None else PWM
            p_cls = pin_cls if pin_cls is not None else Pin
            if pwm_factory is not None:
                self._pwm1 = pwm_factory(p1, int(freq))
                self._pwm2 = pwm_factory(p2, int(freq))
            elif w_cls is not None and p_cls is not None:
                self._pwm1 = w_cls(p_cls(p1), freq=int(freq), duty_u16=0)
                self._pwm2 = w_cls(p_cls(p2), freq=int(freq), duty_u16=0)
            else:
                self._pwm1 = None
                self._pwm2 = None

            if enc_a is not None and enc_b is not None:
                enc = PCNTEncoder(name=self.name)
                enc.init(
                    enc_a,
                    enc_b,
                    unit=enc_unit,
                    enc_cls=enc_cls,
                    pin_cls=pin_cls,
                )
                self.encoder = enc
            else:
                self.encoder = None
        except Exception:
            gpio_guard.release_owner(self._owner_tag)
            if self.encoder is not None:
                self.encoder.deinit()
                self.encoder = None
            raise

        self.in1_pin = p1
        self.in2_pin = p2
        self._inited = True
        self._configured = False
        self.direction = 1 if int(direction) >= 0 else -1
        self.enc_invert = 1 if int(enc_invert) >= 0 else -1
        self.ticks_per_rev = max(0.0, float(ticks_per_rev))
        self.coast()
        return True

    def configure(self, direction=1, ticks_per_rev=0.0, enc_invert=1):
        """显式配置电机转向、编码器每圈总脉冲与编码器极性。"""
        self._require_inited("配置参数")
        d = int(direction)
        if d not in (1, -1):
            raise ValueError("[AT8236:%s] direction 必须为 1 或 -1，收到 %r" % (self.name, direction))
        ei = int(enc_invert)
        if ei not in (1, -1):
            raise ValueError("[AT8236:%s] enc_invert 必须为 1 或 -1，收到 %r" % (self.name, enc_invert))
        tpr = float(ticks_per_rev)
        if tpr < 0.0:
            raise ValueError("[AT8236:%s] ticks_per_rev 不能为负数，收到 %r" % (self.name, ticks_per_rev))
        self.direction = d
        self.enc_invert = ei
        self.ticks_per_rev = tpr
        self._configured = True
        return True

    def _write_duty(self, v1, v2):
        d1 = int(clamp(v1, 0, SPEED_MAX)) * 65535 // SPEED_MAX
        d2 = int(clamp(v2, 0, SPEED_MAX)) * 65535 // SPEED_MAX
        self._duty1 = d1
        self._duty2 = d2
        if self._pwm1 is not None:
            try:
                self._pwm1.duty_u16(d1)
            except Exception:
                pass
        if self._pwm2 is not None:
            try:
                self._pwm2.duty_u16(d2)
            except Exception:
                pass

    def set_pwm(self, pwm):
        """下发对称慢衰减互补 PWM (-1000 ~ +1000)，仅需完成引脚 init()。"""
        self._require_inited("输出 PWM")
        cmd = int(clamp(int(round(pwm)), -SPEED_MAX, SPEED_MAX))
        self._last_pwm = cmd
        eff = cmd * self.direction
        if eff >= 0:
            self._write_duty(SPEED_MAX - eff, SPEED_MAX)
        else:
            self._write_duty(SPEED_MAX, SPEED_MAX + eff)

    def set_pct(self, pct):
        """按百分比 (-100.0 ~ +100.0) 驱动电机，0 滑行；仅需完成引脚 init()。"""
        self._require_inited("按百分比驱动")
        val = clamp(float(pct), -100.0, 100.0)
        if abs(val) < 1e-6:
            self.coast()
            return
        self.set_pwm(val * 10.0)

    def brake(self):
        """短路刹车 (IN1=MAX, IN2=MAX)。"""
        self._require_inited("短路刹车")
        self._last_pwm = 0
        self._write_duty(SPEED_MAX, SPEED_MAX)

    def coast(self):
        """高阻滑行 (IN1=0, IN2=0)。"""
        self._require_inited("高阻滑行")
        self._last_pwm = 0
        self._write_duty(0, 0)

    def stop(self, brake=True):
        if brake:
            self.brake()
        else:
            self.coast()

    def has_encoder(self):
        return self.encoder is not None

    def read_ticks(self):
        """读取经过 direction * enc_invert 极性矫正后的编码器累计脉冲。"""
        self._require_inited("读取编码器脉冲")
        if self.encoder is None:
            raise RuntimeError("[AT8236:%s] 未绑定编码器引脚，无法读取编码器脉冲" % self.name)
        return int(self.encoder.count * self.direction * self.enc_invert)

    def clear_ticks(self):
        self._require_inited("清零编码器脉冲")
        if self.encoder is None:
            raise RuntimeError("[AT8236:%s] 未绑定编码器引脚，无法清零编码器" % self.name)
        self.encoder.clear()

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
        if self.encoder is not None:
            self.encoder.deinit()
            self.encoder = None
        self._inited = False
        self._configured = False
        self.in1_pin = None
        self.in2_pin = None
        self._last_pwm = 0
        self._duty1 = 0
        self._duty2 = 0
        gpio_guard.release_owner(self._owner_tag)

    def __del__(self):
        try:
            self.deinit()
        except Exception:
            pass
