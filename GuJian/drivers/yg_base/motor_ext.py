# -*- coding: utf-8 -*-
"""
yg_base.motor_ext —— 公共单路执行器/机械臂辅助电机控制类
========================================================
特性：
- 彻底独立于任何小车底盘，供所有车型按需实例化（如夹爪/云台/炮台/推杆）；
- 支持 AT8236（带可选编码器闭环 RPM 控制）与 DRV8837（开环四态）；
- 通过 AT8236Channel / DRV8837Channel 自动接入 gpio_guard，禁止与底盘电机抢占引脚；
- 严格三步显式初始化：init(chip, pins...) -> configure(...) -> run_pct / run_rpm / calibrate_ff；
- RPM 闭环仅采用 50Hz 同步阻塞控制（run_rpm_loop），严禁后台定时器。
"""

from yg_hal.at8236 import AT8236Channel
from yg_hal.compat import ticks_ms, ticks_diff
from yg_hal.debug_log import is_debug, log_action, log_edge
from yg_hal.drv8837 import DRV8837Channel
from yg_hal.rpm_ctrl import calib_rpm_ff, run_rpm_loop


class MotorExt(object):
    """独立扩展单电机驱动类（支持多实例命名与显式闭环校验）。"""

    def __init__(self, name="ext1"):
        self.name = str(name or "ext1")
        self._inited = False
        self._configured = False
        self.driver_chip = None
        self._channel = None
        self.ff_deadzone = None
        self.ff_k = None
        self.kp = 1.5
        self.ki = 13.0

    def _require_inited(self, action="控制扩展电机"):
        if not self._inited or self._channel is None:
            raise RuntimeError(
                "[MotorExt:%s] 尚未初始化引脚 (%s 失败)，请先调用 init(driver_chip=..., in1=..., in2=...)"
                % (self.name, action)
            )

    def _require_configured(self, action="驱动扩展电机"):
        self._require_inited(action)
        if not self._configured:
            raise RuntimeError(
                "[MotorExt:%s] 尚未配置电机方向/参数 (%s 失败)，请先调用 configure(direction=..., ...)"
                % (self.name, action)
            )

    def init(
        self,
        driver_chip,
        in1,
        in2,
        enc_a=None,
        enc_b=None,
        enc_unit=None,
        freq=25000,
        pwm_factory=None,
        pwm_cls=None,
        pin_cls=None,
        enc_cls=None,
    ):
        """显式绑定驱动芯片与引脚并登记至 gpio_guard。"""
        self.deinit()
        chip = str(driver_chip).strip().lower()
        if chip not in ("at8236", "drv8837"):
            raise ValueError("[MotorExt:%s] 不支持的驱动芯片: %r（仅支持 'at8236' / 'drv8837'）" % (self.name, driver_chip))

        ch_name = "ext:%s" % self.name
        if chip == "drv8837":
            if enc_a is not None or enc_b is not None:
                raise RuntimeError(
                    "[MotorExt:%s] DRV8837 为四态开环驱动芯片，不支持接入编码器引脚 (%s, %s)"
                    % (self.name, enc_a, enc_b)
                )
            ch = DRV8837Channel(name=ch_name)
            ch.init(
                in1=in1,
                in2=in2,
                freq=freq,
                pwm_factory=pwm_factory,
                pwm_cls=pwm_cls,
                pin_cls=pin_cls,
            )
        else:
            ch = AT8236Channel(name=ch_name)
            ch.init(
                in1=in1,
                in2=in2,
                enc_a=enc_a,
                enc_b=enc_b,
                enc_unit=enc_unit,
                freq=freq,
                pwm_factory=pwm_factory,
                pwm_cls=pwm_cls,
                pin_cls=pin_cls,
                enc_cls=enc_cls,
            )

        self.driver_chip = chip
        self._channel = ch
        self._inited = True
        self._configured = False
        self.ff_deadzone = None
        self.ff_k = None
        return True

    def configure(
        self,
        direction=1,
        ticks_per_rev=0.0,
        enc_invert=1,
        slow_decay=True,
        ff_deadzone=None,
        ff_k=None,
        kp=1.5,
        ki=13.0,
    ):
        """显式配置电机方向、编码器每圈脉冲数及可选 RPM 闭环参数。"""
        self._require_inited("配置参数")
        if self.driver_chip == "at8236":
            self._channel.configure(
                direction=direction,
                ticks_per_rev=ticks_per_rev,
                enc_invert=enc_invert,
            )
        else:
            self._channel.configure(direction=direction, slow_decay=slow_decay)

        self.ff_deadzone = None if ff_deadzone is None else float(ff_deadzone)
        self.ff_k = None if ff_k is None else float(ff_k)
        self.kp = float(kp)
        self.ki = float(ki)
        self._configured = True
        return True

    def set_pct(self, pct):
        self._require_configured("按百分比开环输出")
        val = float(pct)
        self._channel.set_pct(val)
        if is_debug():
            log_edge("MotorExt:" + self.name, ("set_pct", round(val, 1)), lambda: "pct=%.1f" % val)

    def run_pct(self, pct):
        self.set_pct(pct)

    def set_pwm(self, pwm):
        self._require_configured("按 PWM 输出")
        val = int(pwm)
        self._channel.set_pwm(val)
        if is_debug():
            log_edge("MotorExt:" + self.name, ("set_pwm", val), lambda: "pwm=%d" % val)

    def brake(self):
        self._require_inited("主动刹车")
        self._channel.brake()
        if is_debug():
            log_edge("MotorExt:" + self.name, ("stop", True), "brake=True")

    def coast(self):
        self._require_inited("滑行停止")
        self._channel.coast()
        if is_debug():
            log_edge("MotorExt:" + self.name, ("stop", False), "brake=False")

    def stop(self, brake=True):
        self._require_inited("停止输出")
        brk = bool(brake)
        self._channel.stop(brake=brk)
        if is_debug():
            log_edge("MotorExt:" + self.name, ("stop", brk), lambda: "brake=%s" % brk)

    def has_encoder(self):
        if not self._inited or self.driver_chip != "at8236":
            return False
        return self._channel.has_encoder()

    def read_ticks(self):
        self._require_inited("读取编码器计数")
        if not self.has_encoder():
            raise RuntimeError(
                "[MotorExt:%s] 当前未绑定编码器 (driver=%s)，无法读取脉冲计数"
                % (self.name, self.driver_chip)
            )
        return self._channel.read_ticks()

    def clear_ticks(self):
        self._require_inited("清零编码器计数")
        if not self.has_encoder():
            raise RuntimeError(
                "[MotorExt:%s] 当前未绑定编码器 (driver=%s)，无法清零脉冲计数"
                % (self.name, self.driver_chip)
            )
        self._channel.clear_ticks()

    def calibrate_ff(
        self,
        step_pcts=(15, -15, 25, -25, 35, -35),
        hold_ms=900,
        settle_ms=350,
        pause_ms=300,
        stop_check=None,
        apply_config=True,
        sleep_fn=None,
        ticks_ms_fn=None,
        ticks_diff_fn=None,
    ):
        """对单个编码器扩展电机执行阶跃前馈拟合，默认直接应用结果到当前实例（不写文件）。"""
        self._require_configured("前馈标定")
        if not self.has_encoder():
            raise RuntimeError(
                "[MotorExt:%s] 未接入编码器，无法执行前馈标定" % self.name
            )
        if self._channel.ticks_per_rev <= 0:
            raise RuntimeError(
                "[MotorExt:%s] 尚未配置 ticks_per_rev (>0)，请先调用 configure(ticks_per_rev=...)"
                % self.name
            )
        tms = ticks_ms_fn or ticks_ms
        tdiff = ticks_diff_fn or ticks_diff
        t0 = tms()
        res = calib_rpm_ff(
            [self._channel],
            step_pcts=step_pcts,
            hold_ms=hold_ms,
            settle_ms=settle_ms,
            pause_ms=pause_ms,
            stop_check=stop_check,
            sleep_fn=sleep_fn,
            ticks_ms_fn=ticks_ms_fn,
            ticks_diff_fn=ticks_diff_fn,
        )
        if res.get("ok") and apply_config:
            self.ff_deadzone = float(res["ff_deadzone_pwm"])
            self.ff_k = float(res["ff_k_pwm_per_rpm"])
        if is_debug():
            log_action(
                "MotorExt:" + self.name,
                "calibrate_ff",
                "ok=%s dt_ms=%d dz=%s k=%s"
                % (res.get("ok"), tdiff(tms(), t0), res.get("ff_deadzone_pwm"), res.get("ff_k_pwm_per_rpm")),
            )
        return res

    def run_rpm(
        self,
        target_rpm,
        duration_ms=1000,
        dt_ms=20,
        kp=None,
        ki=None,
        ramp_rpm_s=280.0,
        ramp_down=True,
        stop_check=None,
        brake_on_exit=True,
        on_tick=None,
        sleep_fn=None,
        ticks_ms_fn=None,
        ticks_diff_fn=None,
    ):
        """以 50Hz 同步阻塞闭环定速运行扩展电机指定时长。"""
        self._require_configured("RPM 闭环运行")
        if self.driver_chip != "at8236" or not self.has_encoder():
            raise RuntimeError(
                "[MotorExt:%s] 未接入编码器或驱动芯片(%s)不支持 RPM 闭环控制"
                % (self.name, self.driver_chip)
            )
        if self._channel.ticks_per_rev <= 0:
            raise RuntimeError(
                "[MotorExt:%s] 尚未配置 ticks_per_rev (>0)，请先调用 configure(ticks_per_rev=...)"
                % self.name
            )
        if self.ff_deadzone is None or self.ff_k is None:
            raise RuntimeError(
                "[MotorExt:%s] 尚未配置前馈系数 (ff_deadzone / ff_k)，请先调用 configure(...) 或 calibrate_ff()"
                % self.name
            )

        tgt = float(target_rpm)
        tms = ticks_ms_fn or ticks_ms
        tdiff = ticks_diff_fn or ticks_diff
        t0 = tms()
        res = run_rpm_loop(
            [self._channel],
            target_rpms_fn=(lambda _t: [tgt]),
            duration_ms=duration_ms,
            ff_deadzone=self.ff_deadzone,
            ff_k=self.ff_k,
            kp=self.kp if kp is None else float(kp),
            ki=self.ki if ki is None else float(ki),
            dt_ms=dt_ms,
            ramp_rpm_s=ramp_rpm_s,
            ramp_down=ramp_down,
            stop_check=stop_check,
            brake_on_exit=brake_on_exit,
            on_tick=on_tick,
            sleep_fn=sleep_fn,
            ticks_ms_fn=ticks_ms_fn,
            ticks_diff_fn=ticks_diff_fn,
        )
        if is_debug():
            log_action(
                "MotorExt:" + self.name,
                "run_rpm",
                "rpm=%.1f dur_ms=%d dt_ms=%d end=%s"
                % (tgt, int(duration_ms), tdiff(tms(), t0), res.get("end_reason", "ok")),
            )
        return res

    def deinit(self):
        if self._channel is not None:
            try:
                self._channel.deinit()
            except Exception:
                pass
        self._channel = None
        self._inited = False
        self._configured = False
        self.driver_chip = None
        self.ff_deadzone = None
        self.ff_k = None
