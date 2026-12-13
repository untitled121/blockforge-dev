# -*- coding: utf-8 -*-
"""
yg_diff.diff_car —— 双轮差速编码器底盘驱动 (DiffCar)
======================================================
对齐 yugege_motion_lab `diff-v1.0` (370 M3/M4 实车基线) 与 v2.0 显式分层契约：
  - 分轮显式初始化 init_wheel('L'|'R', ...)，支持可选 lock_idle_channels(pin_pairs)
    拉低未被 gpio_guard 登记的空闲通道（已分配给 MotorExt 等执行器时明确跳过不抢占）；
  - 第 1 层（纯开环）：仅需左右两轮引脚就绪；
  - 第 2 层（PWM 增强/定距/锁航向）：需 wheels + geom + deadzone_scale（+ imu）；
  - 第 3 层（RPM 闭环）：保留低速刹车阶段航向纠偏保底权重 (low_speed_yaw_floor >= 0.4)，
    原地转向默认限幅 <= 100 RPM 并结合轮周/轮距自动防护 MPU6050 ±250°/s 饱和。
"""

import math
from yg_hal.compat import Pin, PWM, clamp, ticks_ms, ticks_diff, sleep_ms, wrap_deg
from yg_hal.gpio_guard import gpio_guard
from yg_hal.at8236 import AT8236Channel, SPEED_MAX
from yg_hal.calib_store import load_json, save_json
from yg_hal.debug_log import is_debug, log_action, log_edge
from yg_hal.rpm_ctrl import IncrementalRpmPI, step_ramp, calib_rpm_ff, run_rpm_loop
from yg_base.keys import KeyRegistry


SIDES = ("L", "R")

_SIDE_ALIAS = {
    "L": "L", "LEFT": "L", "左": "L", "左轮": "L",
    "R": "R", "RIGHT": "R", "右": "R", "右轮": "R",
}

_CONFIG_HINTS = {
    "wheels": "init_wheel('L', ...) 与 init_wheel('R', ...)",
    "geom": "set_geometry(wheel_circ_mm, wheel_track_mm, ticks_per_rev) 或 load_calib()",
    "deadzone_scale": "set_pwm_tuning(...) / set_deadzone_scale(...) 或 load_calib()",
    "rpm_ff": "set_rpm_ff(ff_deadzone_pwm, ff_k_pwm_per_rpm) / calib_rpm_ff() 或 load_calib()",
    "rpm_pi": "set_rpm_pi(...) 或 load_calib()",
    "yaw_turn": "set_yaw_turn(...) 或 load_calib()",
    "imu": "bind_imu(imu_obj)",
}


def _norm_side(side):
    k = str(side or "").strip().upper()
    if k in _SIDE_ALIAS:
        return _SIDE_ALIAS[k]
    raw = str(side or "").strip()
    if raw in _SIDE_ALIAS:
        return _SIDE_ALIAS[raw]
    raise ValueError("双轮差速轮位仅支持 'L' | 'R'，收到 %r" % (side,))


def _compute_trapezoid_pct(cur_mm, remain_mm, total_mm, cruise_pct, min_pct, accel_mm=35.0, decel_pct=25.0, linear_decel=True):
    total_mm = max(1.0, float(total_mm))
    cur_mm = max(0.0, float(cur_mm))
    remain_mm = max(0.0, float(remain_mm))
    v_cruise = clamp(abs(float(cruise_pct)), 1.0, 100.0)
    v_min = clamp(float(min_pct), 1.0, v_cruise)
    if not linear_decel:
        return v_cruise
    eff_decel = total_mm * (clamp(float(decel_pct), 0.0, 90.0) / 100.0)
    eff_accel = min(max(0.0, float(accel_mm)), max(0.0, total_mm - eff_decel))
    if eff_accel > 0.0 and cur_mm < eff_accel:
        v_acc = v_min + (v_cruise - v_min) * ((cur_mm / eff_accel) ** 0.5)
    else:
        v_acc = v_cruise
    if eff_decel > 0.0 and remain_mm <= eff_decel:
        v_dec = v_min + (v_cruise - v_min) * (remain_mm / max(1e-6, eff_decel))
    else:
        v_dec = v_cruise
    return clamp(min(v_acc, v_dec), v_min, v_cruise)


class DiffCar(object):
    """两轮差速编码器底盘驱动类（370 AT8236 基线，完全独立于其余车型）。"""

    def __init__(self, name="default", ticks_ms_fn=None, ticks_diff_fn=None, sleep_ms_fn=None):
        self.name = str(name or "default")
        self._tms = ticks_ms_fn or ticks_ms
        self._tdiff = ticks_diff_fn or ticks_diff
        self._slp = sleep_ms_fn or sleep_ms

        self._wheels = {}
        self._wheel_meta = {}
        self._imu = None
        self._configured_groups = set()

        # 几何参数 (未配置前不可进入第2/3层)
        self.wheel_circ_mm = 0.0
        self.wheel_track_mm = 0.0
        self.ticks_per_rev = 0.0
        self.ticks_per_mm = 0.0

        # PWM 增强参数 (第2层)
        self.min_run_pct = 9.0
        self.accel_mm = 35.0
        self.decel_pct = 25.0
        self.linear_decel = True
        self.brake_mode = "brake"
        self.pwm_heading_kp = 2.0
        self.pwm_heading_max_corr = 25.0
        self.pwm_turn_max_pct = 45.0
        self.pwm_turn_min_pct = 12.0
        self.pwm_turn_kp = 2.2
        self.pwm_turn_kd = 0.08
        self.pwm_turn_tol_deg = 1.0
        self.pwm_turn_settle_ms = 120
        self.wheel_scales = {"L": 1.0, "R": 1.0}

        # RPM 闭环与前馈参数 (第3层)
        self.ff_deadzone_pwm = None
        self.ff_k_pwm_per_rpm = None
        self.max_rpm = None

        self.pi_kp = 1.5
        self.pi_ki = 13.0
        self.pi_clamp = 350.0
        self.vel_alpha = 0.55
        self.i_band = 25.0
        self.tgt_tau_s = 0.035
        self.ramp_rpm_s = 200.0
        self.stop_rpm_thresh = 5.0
        self.yaw_kp = 2.2
        self.yaw_max_rpm = 35.0
        self.low_speed_yaw_floor = 0.4

        self.turn_kp = 2.0
        self.max_turn_rpm = 100.0
        self.min_turn_rpm = 10.0
        self.turn_ramp_rpm_s = 250.0
        self.turn_tol_deg = 0.7
        self.turn_settle_ms = 150
        self.turn_timeout_ms = 4000

    def get_configured_groups(self):
        return sorted(self._configured_groups)

    def _require_side(self, side, action="单轮操作"):
        s = _norm_side(side)
        ch = self._wheels.get(s)
        if ch is None:
            raise RuntimeError(
                "[DiffCar:%s] 轮位 %s 尚未初始化 (%s 失败)，请先调用 init_wheel('%s', ...)"
                % (self.name, s, action, s)
            )
        return s, ch

    def _require_groups(self, groups, action="底盘控制"):
        missing = [g for g in groups if g not in self._configured_groups]
        if missing:
            extra = ""
            if "wheels" in missing:
                lack = [s for s in SIDES if s not in self._wheels]
                extra = " [缺少轮位: %s]" % (", ".join(lack))
            hints = "; ".join("%s (%s)" % (g, _CONFIG_HINTS[g]) for g in missing)
            raise RuntimeError(
                "[DiffCar:%s] %s 失败：缺少前置配置 %s%s，请先完成: %s"
                % (self.name, action, ", ".join(missing), extra, hints)
            )
        if "imu" in groups:
            if self._imu is None or not self._imu.is_ready():
                raise RuntimeError("[DiffCar:%s] %s 失败：陀螺仪尚未 init()" % (self.name, action))
            if not self._imu.is_configured():
                raise RuntimeError(
                    "[DiffCar:%s] %s 失败：MPU6050 尚未配置比例系数/方向，请先调用 imu.configure(gyro_scale=..., upside_down=...)"
                    % (self.name, action)
                )

    def _check_encoders_ready(self, action):
        for s in SIDES:
            ch = self._wheels[s]
            if not ch.has_encoder():
                raise RuntimeError("[DiffCar:%s] %s 失败：轮位 %s 未绑定编码器" % (self.name, action, s))
            if float(ch.ticks_per_rev) <= 0.0:
                raise RuntimeError("[DiffCar:%s] %s 失败：轮位 %s ticks_per_rev <= 0" % (self.name, action, s))

    def _stop_checker(self, stop_key):
        return KeyRegistry.resolve_checker(stop_key)

    # ------------------------------------------------------------------
    # 初始化、空闲通道下拉与显式配置
    # ------------------------------------------------------------------
    def init_wheel(
        self,
        side,
        in1,
        in2,
        motor_dir=1,
        enc_a=None,
        enc_b=None,
        enc_invert=1,
        enc_inv=None,
        enc_unit=None,
        freq=25000,
        pwm_factory=None,
        pwm_cls=None,
        pin_cls=None,
        enc_cls=None,
    ):
        """显式初始化差速左右轮 ('L'|'R')，配齐双轮后点亮 'wheels'。"""
        s = _norm_side(side)
        if enc_inv is not None:
            enc_invert = enc_inv
        mdir = 1 if int(motor_dir) >= 0 else -1
        einv = 1 if int(enc_invert) >= 0 else -1

        old = self._wheels.pop(s, None)
        if old is not None:
            old.deinit()
        self._configured_groups.discard("wheels")

        ch = AT8236Channel(name="diff_%s_%s" % (self.name, s))
        ch.init(
            in1=in1,
            in2=in2,
            enc_a=enc_a,
            enc_b=enc_b,
            enc_unit=enc_unit,
            freq=freq,
            direction=mdir,
            enc_invert=einv,
            ticks_per_rev=self.ticks_per_rev,
            pwm_factory=pwm_factory,
            pwm_cls=pwm_cls,
            pin_cls=pin_cls,
            enc_cls=enc_cls,
        )
        self._wheels[s] = ch
        self._wheel_meta[s] = {
            "in1": int(in1),
            "in2": int(in2),
            "motor_dir": mdir,
            "enc_a": None if enc_a is None else int(enc_a),
            "enc_b": None if enc_b is None else int(enc_b),
            "enc_invert": einv,
        }
        if all(k in self._wheels for k in SIDES):
            self._configured_groups.add("wheels")
        return True

    def lock_idle_channels(self, pin_pairs, pin_cls=None, pwm_cls=None):
        """
        将未使用的空闲驱动通道引脚拉低停机（例如 370 车型不用的 M1/M2）。
        注意：若某个引脚已被 gpio_guard 登记（例如 MotorExt 独立执行器或 I2C），
        则明确跳过、绝不抢占、也不抛出异常。
        """
        p_cls = pin_cls if pin_cls is not None else Pin
        w_cls = pwm_cls if pwm_cls is not None else PWM
        locked = []
        skipped = []

        for pair in pin_pairs:
            p1, p2 = int(pair[0]), int(pair[1])
            occ1 = gpio_guard.get_pin_info(p1)
            occ2 = gpio_guard.get_pin_info(p2)
            if occ1 is not None or occ2 is not None:
                skipped.append({
                    "pins": (p1, p2),
                    "owners": (
                        None if occ1 is None else occ1["owner"],
                        None if occ2 is None else occ2["owner"],
                    ),
                })
                continue

            for p in (p1, p2):
                if w_cls is not None and p_cls is not None:
                    try:
                        pw = w_cls(p_cls(p))
                        pw.deinit()
                    except Exception:
                        pass
                if p_cls is not None:
                    try:
                        po = p_cls(p, getattr(p_cls, "OUT", 1))
                        po.value(0)
                    except Exception:
                        pass
            locked.append((p1, p2))

        return {"locked": locked, "skipped": skipped}

    def bind_imu(self, imu_obj):
        if imu_obj is None or not hasattr(imu_obj, "get_yaw") or not hasattr(imu_obj, "get_gyro_z"):
            raise TypeError("[DiffCar:%s] bind_imu 需要有效的 MPU6050 对象" % self.name)
        if not imu_obj.is_ready():
            raise RuntimeError("[DiffCar:%s] 绑定陀螺仪失败：请先调用 imu.init(...)" % self.name)
        self._imu = imu_obj
        self._configured_groups.add("imu")
        return True

    def set_geometry(self, wheel_circ_mm=210.0, wheel_track_mm=172.0, ticks_per_rev=937.0):
        wc = float(wheel_circ_mm)
        wt = float(wheel_track_mm)
        tpr = float(ticks_per_rev)
        if wc <= 0.0 or wt <= 0.0 or tpr <= 0.0:
            raise ValueError("[DiffCar:%s] 轮周/轮距/每圈脉冲必须大于 0" % self.name)
        self.wheel_circ_mm = wc
        self.wheel_track_mm = wt
        self.ticks_per_rev = tpr
        self.ticks_per_mm = tpr / wc
        for ch in self._wheels.values():
            ch.configure(direction=ch.direction, ticks_per_rev=tpr, enc_invert=ch.enc_invert)
        self._configured_groups.add("geom")
        return True

    def set_pwm_tuning(
        self,
        min_run_pct=9.0,
        accel_mm=35.0,
        decel_pct=25.0,
        linear_decel=True,
        brake_mode="brake",
        pwm_heading_kp=2.0,
        pwm_heading_max_corr=25.0,
        pwm_turn_max_pct=45.0,
        pwm_turn_min_pct=12.0,
        pwm_turn_kp=2.2,
        pwm_turn_kd=0.08,
        pwm_turn_tol_deg=1.0,
        pwm_turn_settle_ms=120,
        wheel_scales=None,
    ):
        self.min_run_pct = clamp(float(min_run_pct), 0.0, 95.0)
        self.accel_mm = max(0.0, float(accel_mm))
        self.decel_pct = clamp(float(decel_pct), 0.0, 90.0)
        self.linear_decel = bool(linear_decel)
        self.brake_mode = "coast" if str(brake_mode).lower().strip() == "coast" else "brake"
        self.pwm_heading_kp = max(0.0, float(pwm_heading_kp))
        self.pwm_heading_max_corr = max(0.0, float(pwm_heading_max_corr))
        self.pwm_turn_max_pct = clamp(float(pwm_turn_max_pct), 5.0, 100.0)
        self.pwm_turn_min_pct = clamp(float(pwm_turn_min_pct), 1.0, self.pwm_turn_max_pct)
        self.pwm_turn_kp = max(0.1, float(pwm_turn_kp))
        self.pwm_turn_kd = max(0.0, float(pwm_turn_kd))
        self.pwm_turn_tol_deg = max(0.1, float(pwm_turn_tol_deg))
        self.pwm_turn_settle_ms = max(20, int(pwm_turn_settle_ms))
        if isinstance(wheel_scales, dict):
            for k, v in wheel_scales.items():
                self.wheel_scales[_norm_side(k)] = clamp(float(v), 0.1, 2.0)
        self._configured_groups.add("deadzone_scale")
        return True

    def set_deadzone_scale(self, min_run_pct=9.0, wheel_scales=None, **kwargs):
        return self.set_pwm_tuning(min_run_pct=min_run_pct, wheel_scales=wheel_scales, **kwargs)

    def set_rpm_ff(self, ff_deadzone_pwm, ff_k_pwm_per_rpm, max_rpm=None):
        dz = float(ff_deadzone_pwm)
        fk = float(ff_k_pwm_per_rpm)
        if dz < 0.0 or fk <= 0.0:
            raise ValueError("[DiffCar:%s] ff_deadzone_pwm>=0 且 ff_k_pwm_per_rpm>0" % self.name)
        self.ff_deadzone_pwm = dz
        self.ff_k_pwm_per_rpm = fk
        self.max_rpm = None if max_rpm is None else float(max_rpm)
        self._configured_groups.add("rpm_ff")
        return True

    def set_rpm_pi(
        self,
        kp=1.5,
        ki=13.0,
        pi_clamp=350.0,
        alpha=0.55,
        i_band=25.0,
        tgt_tau_s=0.035,
        ramp_rpm_s=200.0,
        stop_rpm_thresh=5.0,
        yaw_kp=2.2,
        yaw_max_rpm=35.0,
        low_speed_yaw_floor=0.4,
    ):
        self.pi_kp = max(0.0, float(kp))
        self.pi_ki = max(0.0, float(ki))
        self.pi_clamp = max(10.0, float(pi_clamp))
        self.vel_alpha = clamp(float(alpha), 0.05, 1.0)
        self.i_band = max(0.0, float(i_band))
        self.tgt_tau_s = max(0.0, float(tgt_tau_s))
        self.ramp_rpm_s = max(0.0, float(ramp_rpm_s))
        self.stop_rpm_thresh = max(0.5, float(stop_rpm_thresh))
        self.yaw_kp = max(0.0, float(yaw_kp))
        self.yaw_max_rpm = abs(float(yaw_max_rpm))
        self.low_speed_yaw_floor = clamp(float(low_speed_yaw_floor), 0.2, 1.0)
        self._configured_groups.add("rpm_pi")
        return True

    def set_yaw_turn(
        self,
        turn_kp=2.0,
        max_turn_rpm=100.0,
        min_turn_rpm=10.0,
        turn_ramp_rpm_s=250.0,
        turn_tol_deg=0.7,
        turn_settle_ms=150,
        turn_timeout_ms=4000,
    ):
        """配置双轮差速原地转向外环参数（硬上限 <= 100 RPM / ±250°/s 保护）。"""
        self.turn_kp = max(0.1, float(turn_kp))
        self.max_turn_rpm = clamp(float(max_turn_rpm), 10.0, 100.0)
        self.min_turn_rpm = clamp(float(min_turn_rpm), 3.0, self.max_turn_rpm)
        self.turn_ramp_rpm_s = max(0.0, float(turn_ramp_rpm_s))
        self.turn_tol_deg = max(0.1, float(turn_tol_deg))
        self.turn_settle_ms = max(20, int(turn_settle_ms))
        self.turn_timeout_ms = max(300, int(turn_timeout_ms))
        self._configured_groups.add("yaw_turn")
        return True

    def _safe_turn_rpm_cap(self, req_max_rpm):
        # 严格限制在 100 RPM 及 MPU6050 ±250°/s 安全角速度极限内
        cap = min(abs(float(self.max_turn_rpm if req_max_rpm is None else req_max_rpm)), self.max_turn_rpm, 100.0)
        if self.wheel_circ_mm > 0.0 and self.wheel_track_mm > 0.0:
            gyro_cap = (240.0 * self.wheel_track_mm * math.pi) / (6.0 * self.wheel_circ_mm)
            cap = min(cap, gyro_cap)
        return max(self.min_turn_rpm, cap)

    def save_calib(self, path):
        payload = {
            "calib_type": "2wd_diff",
            "chassis": "diff",
            "motor_dir": {s: self._wheel_meta[s]["motor_dir"] for s in SIDES if s in self._wheel_meta},
            "encoder_invert": {s: self._wheel_meta[s]["enc_invert"] for s in SIDES if s in self._wheel_meta},
        }
        if "geom" in self._configured_groups:
            payload.update({
                "wheel_circumference_mm": self.wheel_circ_mm,
                "wheel_track_mm": self.wheel_track_mm,
                "ticks_per_rev": self.ticks_per_rev,
                "ticks_per_mm": round(self.ticks_per_mm, 4),
            })
        if "deadzone_scale" in self._configured_groups:
            payload["pwm_tuning"] = {
                "min_run_pct": self.min_run_pct,
                "accel_mm": self.accel_mm,
                "decel_pct": self.decel_pct,
                "linear_decel": self.linear_decel,
                "brake_mode": self.brake_mode,
                "pwm_heading_kp": self.pwm_heading_kp,
                "pwm_heading_max_corr": self.pwm_heading_max_corr,
                "pwm_turn_max_pct": self.pwm_turn_max_pct,
                "pwm_turn_min_pct": self.pwm_turn_min_pct,
                "pwm_turn_kp": self.pwm_turn_kp,
                "pwm_turn_kd": self.pwm_turn_kd,
                "pwm_turn_tol_deg": self.pwm_turn_tol_deg,
                "pwm_turn_settle_ms": self.pwm_turn_settle_ms,
                "wheel_scales": dict(self.wheel_scales),
            }
        if "rpm_ff" in self._configured_groups:
            payload["rpm_ff"] = {
                "ff_deadzone_pwm": self.ff_deadzone_pwm,
                "ff_k_pwm_per_rpm": self.ff_k_pwm_per_rpm,
                "max_rpm": self.max_rpm,
            }
        if "rpm_pi" in self._configured_groups:
            payload["rpm_pi"] = {
                "kp": self.pi_kp,
                "ki": self.pi_ki,
                "pi_clamp": self.pi_clamp,
                "alpha": self.vel_alpha,
                "i_band": self.i_band,
                "tgt_tau_s": self.tgt_tau_s,
                "ramp_rpm_s": self.ramp_rpm_s,
                "stop_rpm_thresh": self.stop_rpm_thresh,
                "yaw_kp": self.yaw_kp,
                "yaw_max_rpm": self.yaw_max_rpm,
                "low_speed_yaw_floor": self.low_speed_yaw_floor,
            }
        if "yaw_turn" in self._configured_groups:
            payload["yaw_turn"] = {
                "turn_kp": self.turn_kp,
                "max_turn_rpm": self.max_turn_rpm,
                "min_turn_rpm": self.min_turn_rpm,
                "turn_ramp_rpm_s": self.turn_ramp_rpm_s,
                "turn_tol_deg": self.turn_tol_deg,
                "turn_settle_ms": self.turn_settle_ms,
                "turn_timeout_ms": self.turn_timeout_ms,
            }
        return save_json(path, payload, merge=False)

    def load_calib(self, path):
        data = load_json(path)
        md = data.get("motor_dir")
        ei = data.get("encoder_invert")
        for s in SIDES:
            if s in self._wheels:
                ch = self._wheels[s]
                new_dir = int(md[s]) if (isinstance(md, dict) and s in md) else ch.direction
                new_inv = int(ei[s]) if (isinstance(ei, dict) and s in ei) else ch.enc_invert
                ch.configure(direction=new_dir, ticks_per_rev=ch.ticks_per_rev, enc_invert=new_inv)

        wc = data.get("wheel_circumference_mm")
        wt = data.get("wheel_track_mm")
        tpr = data.get("ticks_per_rev", data.get("pulses_per_rev"))
        if wc is not None and wt is not None and tpr is not None:
            self.set_geometry(wc, wt, tpr)

        pt = data.get("pwm_tuning")
        if isinstance(pt, dict):
            self.set_pwm_tuning(**pt)
        elif "min_run_pct" in data or "wheel_scales" in data:
            self.set_pwm_tuning(
                min_run_pct=data.get("min_run_pct", 9.0),
                wheel_scales=data.get("wheel_scales"),
            )

        ff = data.get("rpm_ff")
        if isinstance(ff, dict) and "ff_deadzone_pwm" in ff and "ff_k_pwm_per_rpm" in ff:
            self.set_rpm_ff(ff["ff_deadzone_pwm"], ff["ff_k_pwm_per_rpm"], max_rpm=ff.get("max_rpm"))

        pi = data.get("rpm_pi")
        if isinstance(pi, dict):
            self.set_rpm_pi(**pi)

        yt = data.get("yaw_turn")
        if isinstance(yt, dict):
            self.set_yaw_turn(**yt)
        return data

    # ------------------------------------------------------------------
    # 第 1 层：纯开环（仅需 L/R 引脚初始化）
    # ------------------------------------------------------------------
    def _open_drive_raw(self, l_pct, r_pct):
        lp = clamp(float(l_pct), -100.0, 100.0)
        rp = clamp(float(r_pct), -100.0, 100.0)
        self._wheels["L"].set_pct(lp)
        self._wheels["R"].set_pct(rp)
        return (lp, rp)

    def open_drive(self, l_pct, r_pct):
        self._require_groups(("wheels",), "开环差速驱动")
        lp, rp = self._open_drive_raw(l_pct, r_pct)
        if is_debug():
            log_edge(
                "DiffCar:" + self.name,
                ("open_drive", round(lp, 1), round(rp, 1)),
                lambda: "l=%.1f r=%.1f" % (lp, rp),
            )
        return (lp, rp)

    def _parse_direction_signs(self, direction):
        d = str(direction or "").lower().strip()
        if d in ("fwd", "forward", "前", "前进"):
            return (1.0, 1.0), False
        if d in ("bwd", "backward", "后", "后退"):
            return (-1.0, -1.0), False
        if d in ("left", "ccw", "左", "左转", "逆时针"):
            return (-1.0, 1.0), True
        if d in ("right", "cw", "右", "右转", "顺时针"):
            return (1.0, -1.0), True
        if "strafe" in d or "平移" in d or "横移" in d:
            raise RuntimeError("[DiffCar:%s] 双轮差速底盘不支持横向平移 (%r)" % (self.name, direction))
        raise ValueError("[DiffCar:%s] 未知方向: %r" % (self.name, direction))

    def open_move(self, direction, pct):
        self._require_groups(("wheels",), "开环方向运动")
        (sl, sr), _ = self._parse_direction_signs(direction)
        p = clamp(abs(float(pct)), 0.0, 100.0)
        out = self._open_drive_raw(sl * p, sr * p)
        if is_debug():
            log_edge(
                "DiffCar:" + self.name,
                ("open_move", str(direction), round(p, 1)),
                lambda: "dir=%s pct=%.1f" % (direction, p),
            )
        return out

    def teleop_pad(self, pad, max_pct=60.0):
        self._require_groups(("wheels",), "手柄差速遥控")
        if not pad or not pad.is_connected():
            self._stop_raw(brake=True)
            if is_debug():
                log_edge("DiffCar:" + self.name, "teleop_pad:idle", "disconnected")
            return False
        ly = -(pad.axis_value("LY") - 128)
        rx = pad.axis_value("RX") - 128
        if abs(ly) < 14:
            ly = 0
        if abs(rx) < 14:
            rx = 0
        scale = float(max_pct) / 128.0
        vy = ly * scale
        turn = rx * scale
        if abs(vy) < 2.0 and abs(turn) < 2.0:
            self._stop_raw(brake=True)
            if is_debug():
                log_edge("DiffCar:" + self.name, "teleop_pad:idle", "deadband")
            return False
        self._open_drive_raw(vy + turn, vy - turn)
        if is_debug():
            log_edge("DiffCar:" + self.name, "teleop_pad:active", lambda: "max_pct=%.1f" % float(max_pct))
        return True

    def _stop_raw(self, brake=True):
        for ch in self._wheels.values():
            ch.stop(brake=bool(brake))

    def stop(self, brake=True):
        brk = bool(brake)
        self._stop_raw(brake=brk)
        if is_debug():
            log_edge("DiffCar:" + self.name, ("stop", brk), lambda: "brake=%s" % brk)

    # ------------------------------------------------------------------
    # 第 2 层：PWM 增强 / 航向保持 / 定距 / PWM 转向
    # ------------------------------------------------------------------
    def _apply_scaled_pwm(self, l_raw, r_raw):
        res = []
        for s, val in (("L", l_raw), ("R", r_raw)):
            if abs(val) < 0.5:
                self._wheels[s].coast()
                res.append(0.0)
            else:
                mag = max(self.min_run_pct, abs(val)) * self.wheel_scales[s]
                out = clamp(mag if val > 0 else -mag, -100.0, 100.0)
                self._wheels[s].set_pct(out)
                res.append(out)
        return (res[0], res[1])

    def pwm_step_heading(self, base_pct, target_yaw=0.0):
        self._require_groups(("wheels", "deadzone_scale", "imu"), "单步航向保持 PWM")
        self._imu.update()
        err = wrap_deg(float(target_yaw) - float(self._imu.get_yaw()))
        corr = clamp(self.pwm_heading_kp * err, -self.pwm_heading_max_corr, self.pwm_heading_max_corr)
        bp = clamp(float(base_pct), -100.0, 100.0)
        out = self._apply_scaled_pwm(bp - corr, bp + corr)
        if is_debug():
            log_edge(
                "DiffCar:" + self.name,
                ("pwm_step_heading", round(bp, 1), round(float(target_yaw), 1)),
                lambda: "pct=%.1f tgt=%.1f" % (bp, float(target_yaw)),
            )
        return out

    def _run_pwm_control(
        self,
        direction,
        pct,
        duration_ms=None,
        distance_mm=None,
        lock_yaw=True,
        target_yaw=None,
        timeout_ms=None,
        stop_key=None,
        brake=True,
        loop_ms=15,
    ):
        need = ["wheels", "deadzone_scale"]
        if distance_mm is not None:
            need.append("geom")
        if lock_yaw:
            need.append("imu")
        self._require_groups(need, "PWM 增强移动")
        if distance_mm is not None:
            self._check_encoders_ready("PWM 定距")

        (sl, sr), is_spin = self._parse_direction_signs(direction)
        if distance_mm is not None and is_spin:
            raise ValueError("[DiffCar:%s] 定距移动仅支持 fwd / bwd" % self.name)
        chk_stop = self._stop_checker(stop_key)
        cruise = clamp(abs(float(pct)), 0.0, 100.0)

        goal_yaw = 0.0
        if lock_yaw and not is_spin:
            self._imu.update()
            goal_yaw = float(self._imu.get_yaw()) if target_yaw is None else float(target_yaw)

        if distance_mm is not None:
            dist = abs(float(distance_mm))
            target_ticks = dist * self.ticks_per_mm
            start_ticks = {s: self._wheels[s].read_ticks() for s in SIDES}
            eff_timeout = int(timeout_ms) if timeout_ms is not None else max(6000, int(dist * 35))
        else:
            dist = 0.0
            target_ticks = 0.0
            start_ticks = {}
            eff_timeout = max(1, int(duration_ms))

        t0 = self._tms()
        end_reason = "timeout" if distance_mm is not None else "ok"
        cur_mm = 0.0
        try:
            while self._tdiff(self._tms(), t0) < eff_timeout:
                if chk_stop():
                    end_reason = "aborted"
                    break
                if distance_mm is not None:
                    avg_tk = 0.5 * (
                        abs(self._wheels["L"].read_ticks() - start_ticks["L"])
                        + abs(self._wheels["R"].read_ticks() - start_ticks["R"])
                    )
                    cur_mm = avg_tk / self.ticks_per_mm
                    rem_tk = target_ticks - avg_tk
                    if rem_tk <= 0.0:
                        end_reason = "ok"
                        break
                    cur_pct = _compute_trapezoid_pct(
                        cur_mm,
                        rem_tk / self.ticks_per_mm,
                        dist,
                        cruise,
                        self.min_run_pct,
                        accel_mm=self.accel_mm,
                        decel_pct=self.decel_pct,
                        linear_decel=self.linear_decel,
                    )
                else:
                    cur_pct = cruise

                corr = 0.0
                if lock_yaw and not is_spin:
                    self._imu.update()
                    err = wrap_deg(goal_yaw - float(self._imu.get_yaw()))
                    corr = clamp(self.pwm_heading_kp * err, -self.pwm_heading_max_corr, self.pwm_heading_max_corr)

                self._apply_scaled_pwm(cur_pct * sl - corr, cur_pct * sr + corr)
                self._slp(int(loop_ms))
        finally:
            self._stop_raw(brake=bool(brake) and (self.brake_mode == "brake"))

        if is_debug():
            act = "pwm_move_distance" if distance_mm is not None else "pwm_move"
            log_action(
                "DiffCar:" + self.name,
                act,
                "dir=%s pct=%.1f dt_ms=%d end=%s dist=%.1fmm"
                % (direction, cruise, self._tdiff(self._tms(), t0), end_reason, cur_mm),
            )
        return {
            "ok": end_reason == "ok",
            "aborted": end_reason == "aborted",
            "end_reason": end_reason,
            "distance_mm": round(cur_mm, 2),
        }

    def pwm_move(self, direction, pct, duration_ms=1000, lock_yaw=True, target_yaw=None, stop_key=None, brake=True, loop_ms=15):
        return self._run_pwm_control(
            direction, pct, duration_ms=duration_ms, lock_yaw=lock_yaw,
            target_yaw=target_yaw, stop_key=stop_key, brake=brake, loop_ms=loop_ms,
        )

    def pwm_move_distance(self, direction, pct, distance_mm, lock_yaw=True, target_yaw=None, timeout_ms=None, stop_key=None, loop_ms=15):
        return self._run_pwm_control(
            direction, pct, distance_mm=distance_mm, lock_yaw=lock_yaw,
            target_yaw=target_yaw, timeout_ms=timeout_ms, stop_key=stop_key, brake=True, loop_ms=loop_ms,
        )

    def pwm_turn(self, mode, angle_deg, max_pct=None, stop_key=None, loop_ms=10, timeout_ms=None):
        self._require_groups(("wheels", "deadzone_scale", "imu"), "PWM 闭环转向")
        chk_stop = self._stop_checker(stop_key)
        m = str(mode or "rel").lower().strip()
        self._imu.update()
        goal_yaw = (float(self._imu.get_yaw()) + float(angle_deg)) if m in ("rel", "relative", "相对") else float(angle_deg)
        p_max = clamp(float(self.pwm_turn_max_pct if max_pct is None else max_pct), 5.0, 100.0)
        p_min = min(self.pwm_turn_min_pct, p_max)
        t_lim = self.turn_timeout_ms if timeout_ms is None else int(timeout_ms)

        in_tol_ms = 0
        end_reason = "timeout"
        t0 = self._tms()
        t_prev = t0
        try:
            while self._tdiff(self._tms(), t0) < t_lim:
                if chk_stop():
                    end_reason = "aborted"
                    break
                now = self._tms()
                dt_ms = max(1, self._tdiff(now, t_prev))
                t_prev = now
                self._imu.update()
                yaw = float(self._imu.get_yaw())
                gz = float(self._imu.get_gyro_z())
                err = goal_yaw - yaw
                if abs(err) <= self.pwm_turn_tol_deg:
                    self._stop_raw(brake=True)
                    in_tol_ms += dt_ms
                    if in_tol_ms >= self.pwm_turn_settle_ms:
                        end_reason = "ok"
                        break
                else:
                    in_tol_ms = 0
                    pd = self.pwm_turn_kp * err - self.pwm_turn_kd * gz
                    sgn = 1.0 if pd >= 0.0 else -1.0
                    cmd = sgn * clamp(abs(pd), p_min, p_max)
                    self._apply_scaled_pwm(-cmd, cmd)
                self._slp(int(loop_ms))
        finally:
            self._stop_raw(brake=True)

        self._imu.update()
        final_yaw = float(self._imu.get_yaw())
        if is_debug():
            log_action(
                "DiffCar:" + self.name,
                "pwm_turn",
                "mode=%s tgt=%.1f final=%.2f err=%.2f dt_ms=%d end=%s"
                % (m, goal_yaw, final_yaw, goal_yaw - final_yaw, self._tdiff(self._tms(), t0), end_reason),
            )
        return {
            "ok": end_reason == "ok",
            "aborted": end_reason == "aborted",
            "end_reason": end_reason,
            "target_deg": round(goal_yaw, 2),
            "final_yaw_deg": round(final_yaw, 2),
            "angle_err_deg": round(goal_yaw - final_yaw, 2),
        }

    # ------------------------------------------------------------------
    # 第 3 层：RPM 前馈 + PI 闭环（含低速刹车段航向权重保底 + ±250°/s 保护）
    # ------------------------------------------------------------------
    def _run_rpm_control(
        self,
        direction,
        rpm,
        duration_ms=None,
        distance_mm=None,
        lock_yaw=True,
        target_yaw=None,
        timeout_ms=None,
        stop_key=None,
        ramp_down=True,
        dt_ms=20,
    ):
        need = ["wheels", "geom", "rpm_ff", "rpm_pi"]
        if lock_yaw:
            need.append("imu")
        self._require_groups(need, "RPM 闭环直行")
        self._check_encoders_ready("RPM 闭环直行")

        (sl, sr), is_spin = self._parse_direction_signs(direction)
        if is_spin:
            raise ValueError("[DiffCar:%s] 请使用 rpm_turn 执行差速原地转向" % self.name)
        chk_stop = self._stop_checker(stop_key)

        eff_yaw_kp = self.yaw_kp if lock_yaw else 0.0
        use_outer_ramp = (self.ramp_rpm_s > 0.0) and lock_yaw and (eff_yaw_kp > 0.0)
        ctrl_ramp = self.ramp_rpm_s * 1.25 if use_outer_ramp else self.ramp_rpm_s

        ctrls = {
            s: IncrementalRpmPI(
                ff_deadzone=self.ff_deadzone_pwm,
                ff_k=self.ff_k_pwm_per_rpm,
                kp=self.pi_kp,
                ki=self.pi_ki,
                pi_clamp=self.pi_clamp,
                out_max=SPEED_MAX,
                alpha=self.vel_alpha,
                i_band=self.i_band,
                tgt_tau_s=self.tgt_tau_s,
                ramp_rpm_s=ctrl_ramp,
                stop_rpm_thresh=self.stop_rpm_thresh,
            )
            for s in SIDES
        }

        goal_yaw = 0.0
        if lock_yaw:
            self._imu.update()
            goal_yaw = float(self._imu.get_yaw()) if target_yaw is None else float(target_yaw)

        for s in SIDES:
            self._wheels[s].clear_ticks()
        start_ticks = {s: self._wheels[s].read_ticks() for s in SIDES}
        t_act0 = self._tms()
        prev_t = {s: t_act0 for s in SIDES}
        prev_enc = {s: start_ticks[s] for s in SIDES}

        rpm_mag = abs(float(rpm))
        dist = 0.0 if distance_mm is None else abs(float(distance_mm))
        target_ticks = dist * self.ticks_per_mm
        eff_dur = int(timeout_ms) if (distance_mm is not None and timeout_ms is not None) else (
            max(6000, int(dist * 35)) if distance_mm is not None else max(1, int(duration_ms))
        )

        outer_val = 0.0
        t_outer_prev = self._tms()
        sq_err = {s: 0.0 for s in SIDES}
        cnt = {s: 0 for s in SIDES}
        peak_pwm = 0
        total_ticks = 0
        min_yaw_scale = 1.0
        end_reason = "timeout" if distance_mm is not None else "ok"
        cur_mm = 0.0
        side_signs = {"L": sl, "R": sr}

        def _loop_phase(dur_lim, scalar_tgt, zero_mode=False):
            nonlocal outer_val, t_outer_prev, peak_pwm, total_ticks, end_reason, cur_mm, min_yaw_scale
            tp = self._tms()
            while self._tdiff(self._tms(), tp) < dur_lim:
                self._slp(int(dt_ms))
                if chk_stop():
                    end_reason = "aborted"
                    return False

                if (not zero_mode) and distance_mm is not None:
                    avg_tk = 0.5 * (
                        abs(self._wheels["L"].read_ticks() - start_ticks["L"])
                        + abs(self._wheels["R"].read_ticks() - start_ticks["R"])
                    )
                    cur_mm = avg_tk / self.ticks_per_mm
                    rem_mm = (target_ticks - avg_tk) / self.ticks_per_mm
                    if rem_mm <= 0.0:
                        end_reason = "ok"
                        return True
                    des_scalar = scalar_tgt
                    if self.ramp_rpm_s > 0.0:
                        decel_dist = max(30.0, dist * 0.25)
                        if rem_mm < decel_dist:
                            des_scalar = max(self.stop_rpm_thresh + 5.0, scalar_tgt * (rem_mm / decel_dist))
                else:
                    des_scalar = 0.0 if zero_mode else scalar_tgt

                t_now = self._tms()
                dt_outer = max(0.001, self._tdiff(t_now, t_outer_prev) / 1000.0)
                t_outer_prev = t_now
                if use_outer_ramp:
                    outer_val = step_ramp(outer_val, des_scalar, self.ramp_rpm_s, dt_outer) if self.ramp_rpm_s > 0.0 else des_scalar
                else:
                    outer_val = des_scalar

                yaw_corr = 0.0
                if lock_yaw and eff_yaw_kp > 0.0 and abs(outer_val) > self.stop_rpm_thresh:
                    self._imu.update()
                    cur_yaw = float(self._imu.get_yaw())
                    y_err = wrap_deg(goal_yaw - cur_yaw)
                    # 低速刹车段保底航向纠偏权重 >= 0.4，防止万向轮末段甩尾
                    y_scale = clamp(max(self.low_speed_yaw_floor, abs(outer_val) / 30.0), 0.0, 1.0)
                    if y_scale < min_yaw_scale:
                        min_yaw_scale = y_scale
                    yaw_corr = clamp(eff_yaw_kp * y_err, -self.yaw_max_rpm, self.yaw_max_rpm) * y_scale

                for s in SIDES:
                    ch = self._wheels[s]
                    tm = self._tms()
                    real_dt_ms = max(1, self._tdiff(tm, prev_t[s]))
                    prev_t[s] = tm
                    c_enc = ch.read_ticks()
                    d_enc = c_enc - prev_enc[s]
                    prev_enc[s] = c_enc
                    meas_raw = (d_enc / float(ch.ticks_per_rev)) * (60000.0 / float(real_dt_ms))

                    base_m = side_signs[s] * outer_val
                    tgt_m = (base_m - yaw_corr) if s == "L" else (base_m + yaw_corr)
                    out_pwm, _, err_m, _, _ = ctrls[s].step(tgt_m, meas_raw, real_dt_ms / 1000.0)
                    ch.set_pwm(out_pwm)
                    if abs(out_pwm) > peak_pwm:
                        peak_pwm = abs(out_pwm)
                    if not zero_mode:
                        sq_err[s] += err_m * err_m
                        cnt[s] += 1

                total_ticks += 1
                if zero_mode and all(abs(ctrls[s].tgt_ramp) < self.stop_rpm_thresh for s in SIDES):
                    return True
            return True

        try:
            keep_going = _loop_phase(eff_dur, rpm_mag, zero_mode=False)
            if keep_going and end_reason == "ok" and ramp_down and distance_mm is None and self.ramp_rpm_s > 0.0:
                rem_peak = max(abs(ctrls[s].tgt_ramp) for s in SIDES)
                if rem_peak >= self.stop_rpm_thresh:
                    decel_ms = int(rem_peak / self.ramp_rpm_s * 1000.0) + 1500
                    _loop_phase(decel_ms, 0.0, zero_mode=True)
        finally:
            self._stop_raw(brake=True)

        if distance_mm is not None:
            cur_mm = 0.5 * (
                abs(self._wheels["L"].read_ticks() - start_ticks["L"])
                + abs(self._wheels["R"].read_ticks() - start_ticks["R"])
            ) / self.ticks_per_mm

        rmse = {s: round((sq_err[s] / max(1, cnt[s])) ** 0.5, 2) for s in SIDES}
        if is_debug():
            act = "rpm_move_distance" if distance_mm is not None else "rpm_move"
            log_action(
                "DiffCar:" + self.name,
                act,
                "dir=%s rpm=%.1f dt_ms=%d end=%s dist=%.1fmm rmse=%s"
                % (direction, rpm_mag, self._tdiff(self._tms(), t_act0), end_reason, cur_mm, rmse),
            )
        return {
            "ok": end_reason == "ok",
            "aborted": end_reason == "aborted",
            "end_reason": end_reason,
            "ticks": total_ticks,
            "peak_pwm": int(peak_pwm),
            "rmse": rmse,
            "min_yaw_scale": round(min_yaw_scale, 3),
            "distance_mm": round(cur_mm, 2),
        }

    def rpm_move(self, direction, rpm, duration_ms=1000, lock_yaw=True, target_yaw=None, stop_key=None, ramp_down=True, dt_ms=20):
        return self._run_rpm_control(
            direction, rpm, duration_ms=duration_ms, lock_yaw=lock_yaw,
            target_yaw=target_yaw, stop_key=stop_key, ramp_down=ramp_down, dt_ms=dt_ms,
        )

    def rpm_move_distance(self, direction, rpm, distance_mm, lock_yaw=True, target_yaw=None, timeout_ms=None, stop_key=None, dt_ms=20):
        return self._run_rpm_control(
            direction, rpm, distance_mm=distance_mm, lock_yaw=lock_yaw,
            target_yaw=target_yaw, timeout_ms=timeout_ms, stop_key=stop_key, ramp_down=False, dt_ms=dt_ms,
        )

    def rpm_turn(self, mode, angle_deg, max_rpm=None, stop_key=None, tol_deg=None, settle_ms=None, timeout_ms=None, dt_ms=20):
        """差速原地 RPM 定角转向（硬限幅 <= 100 RPM，防顶穿 MPU6050 ±250°/s 量程）。"""
        self._require_groups(("wheels", "geom", "rpm_ff", "rpm_pi", "yaw_turn", "imu"), "RPM 闭环转向")
        self._check_encoders_ready("RPM 闭环转向")
        chk_stop = self._stop_checker(stop_key)

        m = str(mode or "rel").lower().strip()
        self._imu.update()
        goal_yaw = (float(self._imu.get_yaw()) + float(angle_deg)) if m in ("rel", "relative", "相对") else float(angle_deg)

        max_r = self._safe_turn_rpm_cap(max_rpm)
        min_r = min(self.min_turn_rpm, max_r)
        tol = self.turn_tol_deg if tol_deg is None else abs(float(tol_deg))
        s_ms = self.turn_settle_ms if settle_ms is None else max(20, int(settle_ms))
        t_lim = self.turn_timeout_ms if timeout_ms is None else max(300, int(timeout_ms))

        ctrls = {
            s: IncrementalRpmPI(
                ff_deadzone=self.ff_deadzone_pwm,
                ff_k=self.ff_k_pwm_per_rpm,
                kp=self.pi_kp,
                ki=self.pi_ki,
                pi_clamp=self.pi_clamp,
                out_max=SPEED_MAX,
                alpha=self.vel_alpha,
                i_band=self.i_band,
                tgt_tau_s=self.tgt_tau_s,
                ramp_rpm_s=0.0,
                stop_rpm_thresh=self.stop_rpm_thresh,
            )
            for s in SIDES
        }
        for s in SIDES:
            self._wheels[s].clear_ticks()
        prev_t = {s: self._tms() for s in SIDES}
        prev_enc = {s: self._wheels[s].read_ticks() for s in SIDES}

        turn_cmd = 0.0
        settle_start = None
        peak_pwm = 0
        end_reason = "timeout"
        t0 = self._tms()
        t_prev = t0

        try:
            while self._tdiff(self._tms(), t0) < t_lim:
                self._slp(int(dt_ms))
                if chk_stop():
                    end_reason = "aborted"
                    break
                t_now = self._tms()
                dt_ramp = max(0.001, self._tdiff(t_now, t_prev) / 1000.0)
                t_prev = t_now

                self._imu.update()
                yaw = float(self._imu.get_yaw())
                err = goal_yaw - yaw
                if abs(err) <= tol:
                    self._stop_raw(brake=True)
                    for s in SIDES:
                        ctrls[s].reset()
                        prev_t[s] = self._tms()
                        prev_enc[s] = self._wheels[s].read_ticks()
                    turn_cmd = 0.0
                    if settle_start is None:
                        settle_start = t_now
                    elif self._tdiff(t_now, settle_start) >= s_ms:
                        end_reason = "ok"
                        break
                    continue

                settle_start = None
                mag_des = clamp(abs(err) * self.turn_kp, min_r, max_r)
                des_cmd = mag_des if err > 0.0 else -mag_des
                if des_cmd * turn_cmd < 0.0:
                    turn_cmd = 0.0
                if abs(des_cmd) > abs(turn_cmd) and self.turn_ramp_rpm_s > 0.0:
                    turn_cmd = step_ramp(turn_cmd, des_cmd, self.turn_ramp_rpm_s, dt_ramp)
                else:
                    turn_cmd = des_cmd

                for s in SIDES:
                    ch = self._wheels[s]
                    tgt_m = (-turn_cmd) if s == "L" else (+turn_cmd)
                    tm = self._tms()
                    real_dt_ms = max(1, self._tdiff(tm, prev_t[s]))
                    prev_t[s] = tm
                    c_enc = ch.read_ticks()
                    d_enc = c_enc - prev_enc[s]
                    prev_enc[s] = c_enc
                    meas_raw = (d_enc / float(ch.ticks_per_rev)) * (60000.0 / float(real_dt_ms))
                    out_pwm, _, _, _, _ = ctrls[s].step(tgt_m, meas_raw, real_dt_ms / 1000.0)
                    ch.set_pwm(out_pwm)
                    if abs(out_pwm) > peak_pwm:
                        peak_pwm = abs(out_pwm)
        finally:
            self._stop_raw(brake=True)

        self._imu.update()
        final_yaw = float(self._imu.get_yaw())
        if is_debug():
            log_action(
                "DiffCar:" + self.name,
                "rpm_turn",
                "mode=%s tgt=%.1f final=%.2f err=%.2f dt_ms=%d end=%s"
                % (m, goal_yaw, final_yaw, goal_yaw - final_yaw, self._tdiff(self._tms(), t0), end_reason),
            )
        return {
            "ok": end_reason == "ok",
            "aborted": end_reason == "aborted",
            "end_reason": end_reason,
            "target_deg": round(goal_yaw, 2),
            "final_yaw_deg": round(final_yaw, 2),
            "angle_err_deg": round(goal_yaw - final_yaw, 2),
            "capped_max_rpm": round(max_r, 2),
            "peak_pwm": int(peak_pwm),
        }

    # ------------------------------------------------------------------
    # 标定与单轮调试接口
    # ------------------------------------------------------------------
    def calib_rpm_ff(
        self,
        step_pcts=(15, -15, 25, -25, 35, -35),
        hold_ms=900,
        settle_ms=350,
        pause_ms=300,
        stop_key=None,
        apply_config=True,
    ):
        self._require_groups(("wheels", "geom"), "前馈参数辨识")
        self._check_encoders_ready("前馈参数辨识")
        chk_stop = self._stop_checker(stop_key)
        t0 = self._tms()
        res = calib_rpm_ff(
            [self._wheels["L"], self._wheels["R"]],
            step_pcts=step_pcts,
            hold_ms=hold_ms,
            settle_ms=settle_ms,
            pause_ms=pause_ms,
            stop_check=chk_stop,
            sleep_fn=self._slp,
            ticks_ms_fn=self._tms,
            ticks_diff_fn=self._tdiff,
        )
        if res.get("ok") and apply_config:
            self.set_rpm_ff(res["ff_deadzone_pwm"], res["ff_k_pwm_per_rpm"], max_rpm=res.get("max_rpm"))
        if is_debug():
            log_action(
                "DiffCar:" + self.name,
                "calib_rpm_ff",
                "ok=%s dt_ms=%d dz=%s k=%s"
                % (res.get("ok"), self._tdiff(self._tms(), t0), res.get("ff_deadzone_pwm"), res.get("ff_k_pwm_per_rpm")),
            )
        return res

    def verify_ppr(self, side="L", window_ms=10000, known_pprs=(937, 1188, 1320), wait_fn=None):
        s, ch = self._require_side(side, "手转脉冲核验")
        if not ch.has_encoder():
            raise RuntimeError("[DiffCar:%s] 轮位 %s 未绑定编码器" % (self.name, s))
        self._stop_raw(brake=False)
        ch.clear_ticks()
        t_start = self._tms()
        if wait_fn is not None:
            wait_fn()
        else:
            t0 = t_start
            prev = 0
            idle = 0
            while self._tdiff(self._tms(), t0) < int(window_ms):
                self._slp(100)
                cur = abs(ch.read_ticks())
                if cur - prev <= 2 and cur >= 200:
                    idle += 100
                    if idle >= 1500:
                        break
                else:
                    idle = 0
                prev = cur
        signed_ticks = ch.read_ticks()
        abs_ticks = abs(signed_ticks)
        rec = abs_ticks
        for cand in known_pprs:
            if abs(abs_ticks - cand) <= 0.12 * cand:
                rec = int(cand)
                break
        if is_debug():
            log_action(
                "DiffCar:" + self.name,
                "verify_ppr",
                "side=%s ticks=%d ppr=%d dt_ms=%d"
                % (s, int(signed_ticks), int(rec), self._tdiff(self._tms(), t_start)),
            )
        return {
            "side": s,
            "signed_ticks": int(signed_ticks),
            "abs_ticks": int(abs_ticks),
            "recommended_ppr": int(rec),
            "polarity_ok": signed_ticks >= 0,
        }

    def test_wheel_open(self, side, pct):
        _, ch = self._require_side(side, "单轮开环点动")
        ch.set_pct(pct)
        return True

    def test_wheel_rpm(self, side, rpm, duration_ms=1500, stop_key=None, dt_ms=20):
        s, ch = self._require_side(side, "单轮 RPM 闭环")
        self._require_groups(("geom", "rpm_ff", "rpm_pi"), "单轮 RPM 闭环")
        if not ch.has_encoder() or ch.ticks_per_rev <= 0.0:
            raise RuntimeError("[DiffCar:%s] 轮位 %s 编码器未就绪" % (self.name, s))
        chk_stop = self._stop_checker(stop_key)
        t0 = self._tms()
        res = run_rpm_loop(
            [ch],
            target_rpms_fn=lambda _t: [float(rpm)],
            duration_ms=duration_ms,
            ff_deadzone=self.ff_deadzone_pwm,
            ff_k=self.ff_k_pwm_per_rpm,
            kp=self.pi_kp,
            ki=self.pi_ki,
            pi_clamp=self.pi_clamp,
            alpha=self.vel_alpha,
            i_band=self.i_band,
            tgt_tau_s=self.tgt_tau_s,
            ramp_rpm_s=self.ramp_rpm_s,
            stop_rpm_thresh=self.stop_rpm_thresh,
            dt_ms=dt_ms,
            stop_check=chk_stop,
            sleep_fn=self._slp,
            ticks_ms_fn=self._tms,
            ticks_diff_fn=self._tdiff,
        )
        if is_debug():
            log_action(
                "DiffCar:" + self.name,
                "test_wheel_rpm",
                "side=%s rpm=%.1f dur_ms=%d dt_ms=%d end=%s"
                % (s, float(rpm), int(duration_ms), self._tdiff(self._tms(), t0), res.get("end_reason", "ok")),
            )
        return res

    def get_encoder(self, side):
        _, ch = self._require_side(side, "读取编码器")
        return ch.read_ticks()

    def clear_encoder(self, side=None):
        if side is None:
            for ch in self._wheels.values():
                if ch.has_encoder():
                    ch.clear_ticks()
            return True
        _, ch = self._require_side(side, "清零编码器")
        ch.clear_ticks()
        return True

    def deinit(self):
        for ch in self._wheels.values():
            try:
                ch.deinit()
            except Exception:
                pass
        self._wheels.clear()
        self._wheel_meta.clear()
        self._configured_groups.discard("wheels")
        self._imu = None
        self._configured_groups.discard("imu")
