# -*- coding: utf-8 -*-
"""
yg_mecanum.mecanum_car —— 四轮麦克纳姆全向底盘驱动 (MecanumCar)
==================================================================
对齐 yugege_motion_lab `mecanum-v1.0` 实车定型算法与 v2.0 显式分层契约：
  - 第 1 层（纯开环）：仅需 4 个轮位引脚 init_wheel('LF'|'RF'|'LR'|'RR', ...) 配齐；
  - 第 2 层（PWM 增强/定距/锁航向）：需 wheels + geom + deadzone_scale（以及 imu）；
  - 第 3 层（RPM 闭环）：需以上全部 + rpm_ff + rpm_pi（转向另需 yaw_turn）；
  - 缺任意前置配置块均抛出明确中文 RuntimeError，绝不隐式读盘或猜参数；
  - 麦轮横向平移自动切换 i_band_strafe / strafe_ramp_rpm_s / strafe_yaw_kp，
    原地转向自动限制在 MPU6050 ±250°/s 安全线以内。
"""

import math
from yg_hal.compat import clamp, ticks_ms, ticks_diff, sleep_ms, wrap_deg
from yg_hal.at8236 import AT8236Channel, SPEED_MAX
from yg_hal.calib_store import load_json, save_json
from yg_hal.debug_log import is_debug, log_action, log_edge
from yg_hal.rpm_ctrl import IncrementalRpmPI, step_ramp, calib_rpm_ff, run_rpm_loop
from yg_base.keys import KeyRegistry


SLOTS = ("LF", "RF", "LR", "RR")
_LEFT_SLOTS = ("LF", "LR")
_RIGHT_SLOTS = ("RF", "RR")

# (LF, RF, LR, RR) 运动学符号映射，匹配实车：左横移 (-,+,+,-)，逆时针 CCW (-,+,-,+)
_DIR_PATTERNS = {
    "fwd": ((1.0, 1.0, 1.0, 1.0), False),
    "forward": ((1.0, 1.0, 1.0, 1.0), False),
    "前": ((1.0, 1.0, 1.0, 1.0), False),
    "前进": ((1.0, 1.0, 1.0, 1.0), False),
    "bwd": ((-1.0, -1.0, -1.0, -1.0), False),
    "backward": ((-1.0, -1.0, -1.0, -1.0), False),
    "后": ((-1.0, -1.0, -1.0, -1.0), False),
    "后退": ((-1.0, -1.0, -1.0, -1.0), False),
    "left": ((-1.0, 1.0, 1.0, -1.0), True),
    "strafe_left": ((-1.0, 1.0, 1.0, -1.0), True),
    "左": ((-1.0, 1.0, 1.0, -1.0), True),
    "左平移": ((-1.0, 1.0, 1.0, -1.0), True),
    "左横移": ((-1.0, 1.0, 1.0, -1.0), True),
    "right": ((1.0, -1.0, -1.0, 1.0), True),
    "strafe_right": ((1.0, -1.0, -1.0, 1.0), True),
    "右": ((1.0, -1.0, -1.0, 1.0), True),
    "右平移": ((1.0, -1.0, -1.0, 1.0), True),
    "右横移": ((1.0, -1.0, -1.0, 1.0), True),
    "lf": ((0.0, 1.0, 1.0, 0.0), True),
    "left_forward": ((0.0, 1.0, 1.0, 0.0), True),
    "左前": ((0.0, 1.0, 1.0, 0.0), True),
    "rf": ((1.0, 0.0, 0.0, 1.0), True),
    "right_forward": ((1.0, 0.0, 0.0, 1.0), True),
    "右前": ((1.0, 0.0, 0.0, 1.0), True),
    "lb": ((-1.0, 0.0, 0.0, -1.0), True),
    "left_backward": ((-1.0, 0.0, 0.0, -1.0), True),
    "左后": ((-1.0, 0.0, 0.0, -1.0), True),
    "rb": ((0.0, -1.0, -1.0, 0.0), True),
    "right_backward": ((0.0, -1.0, -1.0, 0.0), True),
    "右后": ((0.0, -1.0, -1.0, 0.0), True),
}

_SLOT_ALIAS = {
    "LF": "LF", "FL": "LF", "左前": "LF",
    "RF": "RF", "FR": "RF", "右前": "RF",
    "LR": "LR", "RL": "LR", "BL": "LR", "LB": "LR", "左后": "LR",
    "RR": "RR", "BR": "RR", "RB": "RR", "右后": "RR",
}

_CONFIG_HINTS = {
    "wheels": "init_wheel('LF'/'RF'/'LR'/'RR', ...)",
    "geom": "set_geometry(wheel_circ_mm, wheel_track_mm, wheel_base_mm, ticks_per_rev) 或 load_calib()",
    "deadzone_scale": "set_pwm_tuning(...) / set_deadzone_scale(...) 或 load_calib()",
    "rpm_ff": "set_rpm_ff(ff_deadzone_pwm, ff_k_pwm_per_rpm) / calib_rpm_ff() 或 load_calib()",
    "rpm_pi": "set_rpm_pi(...) 或 load_calib()",
    "yaw_turn": "set_yaw_turn(...) 或 load_calib()",
    "imu": "bind_imu(imu_obj)",
}


def _norm_slot(slot):
    key = str(slot or "").strip().upper()
    if key in _SLOT_ALIAS:
        return _SLOT_ALIAS[key]
    raw = str(slot or "").strip()
    if raw in _SLOT_ALIAS:
        return _SLOT_ALIAS[raw]
    raise ValueError("麦轮轮位仅支持 'LF' | 'RF' | 'LR' | 'RR'，收到 %r" % (slot,))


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


class MecanumCar(object):
    """四轮麦轮全向底盘独立驱动类（支持多实例、离线时钟注入与严格三层校验）。"""

    def __init__(self, name="default", ticks_ms_fn=None, ticks_diff_fn=None, sleep_ms_fn=None):
        self.name = str(name or "default")
        self._tms = ticks_ms_fn or ticks_ms
        self._tdiff = ticks_diff_fn or ticks_diff
        self._slp = sleep_ms_fn or sleep_ms

        self._wheels = {}      # slot -> AT8236Channel
        self._wheel_meta = {}  # slot -> dict(in1,in2,motor_dir,enc_a,enc_b,enc_invert)
        self._imu = None
        self._configured_groups = set()

        # 几何参数 (未调用 set_geometry / load_calib 前不可用第2/3层)
        self.wheel_circ_mm = 0.0
        self.wheel_track_mm = 0.0
        self.wheel_base_mm = 0.0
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
        self.pwm_turn_max_pct = 35.0
        self.pwm_turn_min_pct = 10.0
        self.pwm_turn_kp = 2.5
        self.pwm_turn_kd = 0.08
        self.pwm_turn_tol_deg = 1.5
        self.pwm_turn_settle_ms = 120
        self.wheel_scales = {s: 1.0 for s in SLOTS}

        # RPM 前馈 + PI + 外环转向参数 (第3层)
        self.ff_deadzone_pwm = None
        self.ff_k_pwm_per_rpm = None
        self.max_rpm = None

        self.pi_kp = 1.5
        self.pi_ki = 13.0
        self.pi_clamp = 350.0
        self.vel_alpha = 0.55
        self.i_band_straight = 15.0
        self.i_band_strafe = 30.0
        self.tgt_tau_s = 0.035
        self.ramp_rpm_s = 280.0
        self.strafe_ramp_rpm_s = 200.0
        self.stop_rpm_thresh = 5.0
        self.yaw_kp = 1.2
        self.strafe_yaw_kp = 1.5
        self.yaw_max_rpm = 25.0
        self.low_speed_yaw_floor = 0.4

        self.turn_kp = 2.2
        self.max_turn_rpm = 120.0
        self.min_turn_rpm = 12.0
        self.turn_ramp_rpm_s = 220.0
        self.turn_tol_deg = 0.5
        self.turn_settle_ms = 150
        self.turn_timeout_ms = 4000

    # ------------------------------------------------------------------
    # 状态与分层前置校验
    # ------------------------------------------------------------------
    def get_configured_groups(self):
        return sorted(self._configured_groups)

    def _require_slot(self, slot, action="单轮操作"):
        s = _norm_slot(slot)
        ch = self._wheels.get(s)
        if ch is None:
            raise RuntimeError(
                "[MecanumCar:%s] 轮位 %s 尚未初始化 (%s 失败)，请先调用 init_wheel('%s', ...)"
                % (self.name, s, action, s)
            )
        return s, ch

    def _require_groups(self, groups, action="底盘控制"):
        missing = []
        for g in groups:
            if g not in self._configured_groups:
                missing.append(g)
        if missing:
            extra = ""
            if "wheels" in missing:
                lack = [s for s in SLOTS if s not in self._wheels]
                extra = " [缺少轮位: %s]" % (", ".join(lack))
            hints = "; ".join("%s (%s)" % (g, _CONFIG_HINTS[g]) for g in missing)
            raise RuntimeError(
                "[MecanumCar:%s] %s 失败：缺少前置配置 %s%s，请先完成: %s"
                % (self.name, action, ", ".join(missing), extra, hints)
            )
        if "imu" in groups:
            if self._imu is None or not self._imu.is_ready():
                raise RuntimeError(
                    "[MecanumCar:%s] %s 失败：已绑定的陀螺仪尚未 init()" % (self.name, action)
                )
            if not self._imu.is_configured():
                raise RuntimeError(
                    "[MecanumCar:%s] %s 失败：MPU6050 尚未配置比例系数/方向，请先调用 imu.configure(gyro_scale=..., upside_down=...)"
                    % (self.name, action)
                )

    def _check_encoders_ready(self, action):
        for s in SLOTS:
            ch = self._wheels[s]
            if not ch.has_encoder():
                raise RuntimeError(
                    "[MecanumCar:%s] %s 失败：轮位 %s 未配置编码器引脚" % (self.name, action, s)
                )
            if float(ch.ticks_per_rev) <= 0.0:
                raise RuntimeError(
                    "[MecanumCar:%s] %s 失败：轮位 %s 的 ticks_per_rev 未设置 (>0)" % (self.name, action, s)
                )

    def _stop_checker(self, stop_key):
        return KeyRegistry.resolve_checker(stop_key)

    def _parse_direction(self, direction):
        raw = str(direction or "").strip()
        key = raw.lower()
        item = _DIR_PATTERNS.get(key) or _DIR_PATTERNS.get(raw)
        if item is None:
            raise ValueError("[MecanumCar:%s] 不支持的方向: %r" % (self.name, direction))
        return item  # ((lf,rf,lr,rr), is_lateral)

    # ------------------------------------------------------------------
    # 初始化与显式参数配置
    # ------------------------------------------------------------------
    def init_wheel(
        self,
        slot,
        in1,
        in2,
        motor_dir=1,
        enc_a=None,
        enc_b=None,
        enc_invert=1,
        enc_invert_fallback=None,
        enc_inv=None,
        enc_unit=None,
        freq=25000,
        pwm_factory=None,
        pwm_cls=None,
        pin_cls=None,
        enc_cls=None,
    ):
        """分轮显式初始化四个轮位 ('LF'|'RF'|'LR'|'RR')，四轮全部初始化后自动点亮 'wheels'。"""
        s = _norm_slot(slot)
        if enc_inv is not None:
            enc_invert = enc_inv
        elif enc_invert_fallback is not None:
            enc_invert = enc_invert_fallback
        mdir = 1 if int(motor_dir) >= 0 else -1
        einv = 1 if int(enc_invert) >= 0 else -1

        old = self._wheels.pop(s, None)
        if old is not None:
            old.deinit()
        self._configured_groups.discard("wheels")

        ch = AT8236Channel(name="mec_%s_%s" % (self.name, s))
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
        if all(k in self._wheels for k in SLOTS):
            self._configured_groups.add("wheels")
        return True

    def bind_imu(self, imu_obj):
        """显式绑定外部已完成 init() 的 MPU6050 实例。"""
        if imu_obj is None or not hasattr(imu_obj, "get_yaw") or not hasattr(imu_obj, "get_gyro_z"):
            raise TypeError("[MecanumCar:%s] bind_imu 需要有效的 MPU6050 对象" % self.name)
        if not imu_obj.is_ready():
            raise RuntimeError("[MecanumCar:%s] 绑定陀螺仪失败：请先调用 imu.init(...)" % self.name)
        self._imu = imu_obj
        self._configured_groups.add("imu")
        return True

    def set_geometry(self, wheel_circ_mm=154.0, wheel_track_mm=174.0, wheel_base_mm=144.5, ticks_per_rev=1060.8):
        """配置麦轮物理几何与每圈编码器总脉冲并同步已初始化轮位。"""
        wc = float(wheel_circ_mm)
        wt = float(wheel_track_mm)
        wb = float(wheel_base_mm)
        tpr = float(ticks_per_rev)
        if wc <= 0.0 or wt <= 0.0 or wb <= 0.0 or tpr <= 0.0:
            raise ValueError("[MecanumCar:%s] 几何与编码器脉冲参数必须均大于 0" % self.name)
        self.wheel_circ_mm = wc
        self.wheel_track_mm = wt
        self.wheel_base_mm = wb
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
        pwm_turn_max_pct=35.0,
        pwm_turn_min_pct=10.0,
        pwm_turn_kp=2.5,
        pwm_turn_kd=0.08,
        pwm_turn_tol_deg=1.5,
        pwm_turn_settle_ms=120,
        wheel_scales=None,
    ):
        """配置第 2 层 PWM 增强、定距梯形曲线、死区底速与单轮微调比例系数。"""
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
                self.wheel_scales[_norm_slot(k)] = clamp(float(v), 0.1, 2.0)
        self._configured_groups.add("deadzone_scale")
        return True

    def set_deadzone_scale(self, min_run_pct=9.0, wheel_scales=None, **kwargs):
        return self.set_pwm_tuning(min_run_pct=min_run_pct, wheel_scales=wheel_scales, **kwargs)

    def set_rpm_ff(self, ff_deadzone_pwm, ff_k_pwm_per_rpm, max_rpm=None):
        """配置 RPM 闭环前馈参数：|pwm| ≈ ff_deadzone_pwm + ff_k_pwm_per_rpm * |rpm|。"""
        dz = float(ff_deadzone_pwm)
        fk = float(ff_k_pwm_per_rpm)
        if dz < 0.0 or fk <= 0.0:
            raise ValueError("[MecanumCar:%s] ff_deadzone_pwm>=0 且 ff_k_pwm_per_rpm>0" % self.name)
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
        i_band_straight=15.0,
        i_band_strafe=30.0,
        tgt_tau_s=0.035,
        ramp_rpm_s=280.0,
        strafe_ramp_rpm_s=200.0,
        stop_rpm_thresh=5.0,
        yaw_kp=1.2,
        strafe_yaw_kp=1.5,
        yaw_max_rpm=25.0,
        low_speed_yaw_floor=0.4,
    ):
        """配置增量式 2-DOF PI 与直行/横移自适应积分分离带宽。"""
        self.pi_kp = max(0.0, float(kp))
        self.pi_ki = max(0.0, float(ki))
        self.pi_clamp = max(10.0, float(pi_clamp))
        self.vel_alpha = clamp(float(alpha), 0.05, 1.0)
        self.i_band_straight = max(0.0, float(i_band_straight))
        self.i_band_strafe = max(0.0, float(i_band_strafe))
        self.tgt_tau_s = max(0.0, float(tgt_tau_s))
        self.ramp_rpm_s = max(0.0, float(ramp_rpm_s))
        self.strafe_ramp_rpm_s = max(0.0, float(strafe_ramp_rpm_s))
        self.stop_rpm_thresh = max(0.5, float(stop_rpm_thresh))
        self.yaw_kp = max(0.0, float(yaw_kp))
        self.strafe_yaw_kp = max(0.0, float(strafe_yaw_kp))
        self.yaw_max_rpm = abs(float(yaw_max_rpm))
        self.low_speed_yaw_floor = clamp(float(low_speed_yaw_floor), 0.0, 1.0)
        self._configured_groups.add("rpm_pi")
        return True

    def set_yaw_turn(
        self,
        turn_kp=2.2,
        max_turn_rpm=120.0,
        min_turn_rpm=12.0,
        turn_ramp_rpm_s=220.0,
        turn_tol_deg=0.5,
        turn_settle_ms=150,
        turn_timeout_ms=4000,
    ):
        """配置麦轮原地定角转向外环参数（受 ±250°/s 陀螺仪量程约束自动限幅）。"""
        self.turn_kp = max(0.1, float(turn_kp))
        self.max_turn_rpm = max(10.0, float(max_turn_rpm))
        self.min_turn_rpm = clamp(float(min_turn_rpm), 3.0, self.max_turn_rpm)
        self.turn_ramp_rpm_s = max(0.0, float(turn_ramp_rpm_s))
        self.turn_tol_deg = max(0.1, float(turn_tol_deg))
        self.turn_settle_ms = max(20, int(turn_settle_ms))
        self.turn_timeout_ms = max(300, int(turn_timeout_ms))
        self._configured_groups.add("yaw_turn")
        return True

    def _safe_turn_rpm_cap(self, req_max_rpm):
        cap = abs(float(self.max_turn_rpm if req_max_rpm is None else req_max_rpm))
        if self.wheel_circ_mm > 0.0 and (self.wheel_track_mm + self.wheel_base_mm) > 0.0:
            r_eff = (self.wheel_track_mm + self.wheel_base_mm) * 0.5
            # 保护 ±250°/s 陀螺仪：角速度 <= 240°/s
            gyro_cap = (240.0 / 360.0) * (2.0 * math.pi * r_eff) / self.wheel_circ_mm * 60.0
            cap = min(cap, gyro_cap)
        return max(self.min_turn_rpm, cap)

    def save_calib(self, path):
        """显式保存当前底盘内存标定参数到单路径 JSON（绝不双写）。"""
        payload = {
            "calib_type": "4wd_mecanum",
            "chassis": "mecanum",
            "motor_dir": {s: self._wheel_meta[s]["motor_dir"] for s in SLOTS if s in self._wheel_meta},
            "encoder_invert": {s: self._wheel_meta[s]["enc_invert"] for s in SLOTS if s in self._wheel_meta},
        }
        if "geom" in self._configured_groups:
            payload.update({
                "wheel_circumference_mm": self.wheel_circ_mm,
                "wheel_track_mm": self.wheel_track_mm,
                "wheel_base_mm": self.wheel_base_mm,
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
                "i_band_straight": self.i_band_straight,
                "i_band_strafe": self.i_band_strafe,
                "tgt_tau_s": self.tgt_tau_s,
                "ramp_rpm_s": self.ramp_rpm_s,
                "strafe_ramp_rpm_s": self.strafe_ramp_rpm_s,
                "stop_rpm_thresh": self.stop_rpm_thresh,
                "yaw_kp": self.yaw_kp,
                "strafe_yaw_kp": self.strafe_yaw_kp,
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
        """显式读取标定 JSON 并仅点亮 JSON 中实际存在的配置组标记。"""
        data = load_json(path)

        # 可选覆盖已初始化轮位的极性
        md = data.get("motor_dir")
        ei = data.get("encoder_invert")
        for s in SLOTS:
            if s in self._wheels:
                ch = self._wheels[s]
                new_dir = int(md[s]) if (isinstance(md, dict) and s in md) else ch.direction
                new_inv = int(ei[s]) if (isinstance(ei, dict) and s in ei) else ch.enc_invert
                ch.configure(direction=new_dir, ticks_per_rev=ch.ticks_per_rev, enc_invert=new_inv)

        wc = data.get("wheel_circumference_mm")
        wt = data.get("wheel_track_mm")
        wb = data.get("wheel_base_mm")
        tpr = data.get("ticks_per_rev", data.get("pulses_per_rev"))
        if wc is not None and wt is not None and wb is not None and tpr is not None:
            self.set_geometry(wc, wt, wb, tpr)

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
    # 第 1 层：纯开环（仅需 4 轮引脚就绪）
    # ------------------------------------------------------------------
    def _open_vector_raw(self, vy, vx, vw=0.0):
        f_vy, f_vx, f_vw = float(vy), float(vx), float(vw)
        raw = {
            "LF": f_vy + f_vx - f_vw,
            "RF": f_vy - f_vx + f_vw,
            "LR": f_vy - f_vx - f_vw,
            "RR": f_vy + f_vx + f_vw,
        }
        peak = max(abs(v) for v in raw.values())
        if peak > 100.0:
            s = 100.0 / peak
            for k in raw:
                raw[k] *= s
        for slot in SLOTS:
            self._wheels[slot].set_pct(raw[slot])
        return raw

    def open_vector(self, vy, vx, vw=0.0):
        """麦轮三自由度矢量开环直驱 (vy前+, vx右+, vw逆时针CCW+)，单位 % (-100~100)。"""
        self._require_groups(("wheels",), "开环矢量控制")
        f_vy, f_vx, f_vw = float(vy), float(vx), float(vw)
        raw = self._open_vector_raw(f_vy, f_vx, f_vw)
        if is_debug():
            log_edge(
                "MecanumCar:" + self.name,
                ("open_vector", round(f_vy, 1), round(f_vx, 1), round(f_vw, 1)),
                lambda: "vy=%.1f vx=%.1f vw=%.1f" % (f_vy, f_vx, f_vw),
            )
        return raw

    def open_move(self, direction, pct):
        """支持 8 向麦轮开环运动，仅需 4 轮初始化。"""
        self._require_groups(("wheels",), "开环方向移动")
        signs, _ = self._parse_direction(direction)
        p = clamp(abs(float(pct)), 0.0, 100.0)
        cmds = {}
        for slot, sgn in zip(SLOTS, signs):
            val = p * sgn
            cmds[slot] = val
            self._wheels[slot].set_pct(val)
        if is_debug():
            log_edge(
                "MecanumCar:" + self.name,
                ("open_move", str(direction), round(p, 1)),
                lambda: "dir=%s pct=%.1f" % (direction, p),
            )
        return cmds

    def open_spin(self, direction, pct):
        """开环原地旋转 ('left'/'ccw' 逆时针或 'right'/'cw' 顺时针)。"""
        self._require_groups(("wheels",), "开环原地旋转")
        d = str(direction or "").lower().strip()
        p = clamp(abs(float(pct)), 0.0, 100.0)
        if d in ("left", "ccw", "左", "左转", "逆时针"):
            raw = self._open_vector_raw(0.0, 0.0, p)
        elif d in ("right", "cw", "右", "右转", "顺时针"):
            raw = self._open_vector_raw(0.0, 0.0, -p)
        else:
            raise ValueError("[MecanumCar:%s] 未知旋转方向: %r" % (self.name, direction))
        if is_debug():
            log_edge(
                "MecanumCar:" + self.name,
                ("open_spin", d, round(p, 1)),
                lambda: "dir=%s pct=%.1f" % (d, p),
            )
        return raw

    def teleop_pad(self, pad, max_pct=60.0):
        """BLE 手柄实时全向遥控（仅需 4 轮初始化）。"""
        self._require_groups(("wheels",), "手柄遥控")
        if not pad or not pad.is_connected():
            self._stop_raw(brake=True)
            if is_debug():
                log_edge("MecanumCar:" + self.name, "teleop_pad:idle", "disconnected")
            return False
        lx = pad.axis_value("LX") - 128
        ly = -(pad.axis_value("LY") - 128)
        rx = pad.axis_value("RX") - 128
        if abs(lx) < 14:
            lx = 0
        if abs(ly) < 14:
            ly = 0
        if abs(rx) < 14:
            rx = 0
        scale = float(max_pct) / 128.0
        vy = ly * scale
        vx = lx * scale
        vw = -rx * scale  # 右摇杆向右推 (rx>0) -> 顺时针 (-vw)
        if abs(vy) < 2.0 and abs(vx) < 2.0 and abs(vw) < 2.0:
            self._stop_raw(brake=True)
            if is_debug():
                log_edge("MecanumCar:" + self.name, "teleop_pad:idle", "deadband")
            return False
        self._open_vector_raw(vy, vx, vw)
        if is_debug():
            log_edge("MecanumCar:" + self.name, "teleop_pad:active", lambda: "max_pct=%.1f" % float(max_pct))
        return True

    def _stop_raw(self, brake=True):
        for ch in self._wheels.values():
            ch.stop(brake=bool(brake))

    def stop(self, brake=True):
        """停止所有已初始化轮位（短路刹车或滑行）。"""
        brk = bool(brake)
        self._stop_raw(brake=brk)
        if is_debug():
            log_edge("MecanumCar:" + self.name, ("stop", brk), lambda: "brake=%s" % brk)

    # ------------------------------------------------------------------
    # 第 2 层：PWM 增强 / 锁航向 / 定距 / PWM 转向
    # ------------------------------------------------------------------
    def _apply_scaled_pwm_cmds(self, raw_cmds):
        outs = {}
        for slot in SLOTS:
            v = float(raw_cmds[slot])
            if abs(v) < 0.5:
                outs[slot] = 0.0
                self._wheels[slot].coast()
            else:
                mag = max(self.min_run_pct, abs(v)) * self.wheel_scales[slot]
                out_pct = clamp(mag if v > 0 else -mag, -100.0, 100.0)
                outs[slot] = out_pct
                self._wheels[slot].set_pct(out_pct)
        return outs

    def pwm_step_heading(self, direction, pct, target_yaw=0.0):
        """单步航向保持 PWM 输出（适合用户主循环自定义调度）。"""
        self._require_groups(("wheels", "deadzone_scale", "imu"), "单步航向锁 PWM")
        signs, _ = self._parse_direction(direction)
        p = clamp(abs(float(pct)), 0.0, 100.0)
        self._imu.update()
        cur_yaw = float(self._imu.get_yaw())
        yaw_err = wrap_deg(float(target_yaw) - cur_yaw)
        corr = clamp(self.pwm_heading_kp * yaw_err, -self.pwm_heading_max_corr, self.pwm_heading_max_corr)
        raw = {}
        for slot, sgn in zip(SLOTS, signs):
            base = p * sgn
            if slot in _LEFT_SLOTS:
                raw[slot] = base - corr
            else:
                raw[slot] = base + corr
        outs = self._apply_scaled_pwm_cmds(raw)
        if is_debug():
            log_edge(
                "MecanumCar:" + self.name,
                ("pwm_step_heading", str(direction), round(p, 1), round(float(target_yaw), 1)),
                lambda: "dir=%s pct=%.1f tgt=%.1f" % (direction, p, float(target_yaw)),
            )
        return outs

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

        signs, _ = self._parse_direction(direction)
        chk_stop = self._stop_checker(stop_key)
        cruise = clamp(abs(float(pct)), 0.0, 100.0)

        goal_yaw = 0.0
        if lock_yaw:
            self._imu.update()
            goal_yaw = float(self._imu.get_yaw()) if target_yaw is None else float(target_yaw)

        if distance_mm is not None:
            dist = abs(float(distance_mm))
            target_ticks = dist * self.ticks_per_mm
            start_ticks = {s: self._wheels[s].read_ticks() for s in SLOTS}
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
                    avg_tk = sum(abs(self._wheels[s].read_ticks() - start_ticks[s]) for s in SLOTS) / 4.0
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
                if lock_yaw:
                    self._imu.update()
                    err = wrap_deg(goal_yaw - float(self._imu.get_yaw()))
                    corr = clamp(self.pwm_heading_kp * err, -self.pwm_heading_max_corr, self.pwm_heading_max_corr)

                raw = {}
                for slot, sgn in zip(SLOTS, signs):
                    base = cur_pct * sgn
                    raw[slot] = (base - corr) if (slot in _LEFT_SLOTS) else (base + corr)
                self._apply_scaled_pwm_cmds(raw)
                self._slp(int(loop_ms))
        finally:
            self._stop_raw(brake=bool(brake) and (self.brake_mode == "brake"))

        if is_debug():
            act = "pwm_move_distance" if distance_mm is not None else "pwm_move"
            log_action(
                "MecanumCar:" + self.name,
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
        """第 2 层陀螺仪 P+D + 最小死区保底 PWM 定角原地转向 ('rel'/'abs')。"""
        self._require_groups(("wheels", "deadzone_scale", "imu"), "PWM 闭环转向")
        chk_stop = self._stop_checker(stop_key)
        m = str(mode or "rel").lower().strip()
        self._imu.update()
        cur_yaw = float(self._imu.get_yaw())
        goal_yaw = (cur_yaw + float(angle_deg)) if m in ("rel", "relative", "相对") else float(angle_deg)
        p_max = clamp(float(self.pwm_turn_max_pct if max_pct is None else max_pct), 5.0, 100.0)
        p_min = min(self.pwm_turn_min_pct, p_max)
        t_lim = int(timeout_ms) if timeout_ms is not None else self.turn_timeout_ms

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
                    mag = clamp(abs(pd), p_min, p_max)
                    cmd = sgn * mag
                    self._apply_scaled_pwm_cmds({"LF": -cmd, "RF": cmd, "LR": -cmd, "RR": cmd})
                self._slp(int(loop_ms))
        finally:
            self._stop_raw(brake=True)

        self._imu.update()
        final_yaw = float(self._imu.get_yaw())
        if is_debug():
            log_action(
                "MecanumCar:" + self.name,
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
    # 第 3 层：RPM 前馈 + 2-DOF PI 闭环控制
    # ------------------------------------------------------------------
    def _run_rpm_control(
        self,
        signs,
        rpm,
        is_lateral,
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
        self._require_groups(need, "RPM 闭环移动")
        self._check_encoders_ready("RPM 闭环移动")
        chk_stop = self._stop_checker(stop_key)

        eff_i_band = self.i_band_strafe if is_lateral else self.i_band_straight
        eff_ramp_rate = self.strafe_ramp_rpm_s if is_lateral else self.ramp_rpm_s
        eff_yaw_kp = (self.strafe_yaw_kp if is_lateral else self.yaw_kp) if lock_yaw else 0.0

        # 内环斜坡留 1.25x 余量避免外环航向修正被截断
        has_signed = any(abs(signs[i] - signs[0]) > 1e-6 for i in range(4))
        use_outer_ramp = (eff_ramp_rate > 0.0) and ((lock_yaw and eff_yaw_kp > 0.0) or has_signed)
        ctrl_ramp = eff_ramp_rate * 1.25 if use_outer_ramp else eff_ramp_rate

        ctrls = {
            s: IncrementalRpmPI(
                ff_deadzone=self.ff_deadzone_pwm,
                ff_k=self.ff_k_pwm_per_rpm,
                kp=self.pi_kp,
                ki=self.pi_ki,
                pi_clamp=self.pi_clamp,
                out_max=SPEED_MAX,
                alpha=self.vel_alpha,
                i_band=eff_i_band,
                tgt_tau_s=self.tgt_tau_s,
                ramp_rpm_s=ctrl_ramp,
                stop_rpm_thresh=self.stop_rpm_thresh,
            )
            for s in SLOTS
        }

        goal_yaw = 0.0
        if lock_yaw:
            self._imu.update()
            goal_yaw = float(self._imu.get_yaw()) if target_yaw is None else float(target_yaw)

        for s in SLOTS:
            self._wheels[s].clear_ticks()
        start_ticks = {s: self._wheels[s].read_ticks() for s in SLOTS}
        t_act0 = self._tms()
        prev_t = {s: t_act0 for s in SLOTS}
        prev_enc = {s: start_ticks[s] for s in SLOTS}
        slot_signs = {s: signs[i] for i, s in enumerate(SLOTS)}

        rpm_mag = abs(float(rpm))
        dist = 0.0 if distance_mm is None else abs(float(distance_mm))
        target_ticks = dist * self.ticks_per_mm
        eff_dur = int(timeout_ms) if (distance_mm is not None and timeout_ms is not None) else (
            max(6000, int(dist * 35)) if distance_mm is not None else max(1, int(duration_ms))
        )

        outer_val = 0.0
        t_outer_prev = self._tms()
        sq_err = {s: 0.0 for s in SLOTS}
        cnt = {s: 0 for s in SLOTS}
        peak_pwm = 0
        total_ticks = 0
        end_reason = "timeout" if distance_mm is not None else "ok"
        cur_mm = 0.0

        def _loop_phase(dur_lim, scalar_tgt, zero_mode=False):
            nonlocal outer_val, t_outer_prev, peak_pwm, total_ticks, end_reason, cur_mm
            tp = self._tms()
            while self._tdiff(self._tms(), tp) < dur_lim:
                self._slp(int(dt_ms))
                if chk_stop():
                    end_reason = "aborted"
                    return False

                if (not zero_mode) and distance_mm is not None:
                    avg_tk = sum(abs(self._wheels[s].read_ticks() - start_ticks[s]) for s in SLOTS) / 4.0
                    cur_mm = avg_tk / self.ticks_per_mm
                    rem_mm = (target_ticks - avg_tk) / self.ticks_per_mm
                    if rem_mm <= 0.0:
                        end_reason = "ok"
                        return True
                    des_scalar = scalar_tgt
                    if eff_ramp_rate > 0.0:
                        # 按可用减速距离动态封顶避免冲出目标
                        decel_dist = max(30.0, dist * 0.25)
                        if rem_mm < decel_dist:
                            des_scalar = max(self.stop_rpm_thresh + 5.0, scalar_tgt * (rem_mm / decel_dist))
                else:
                    des_scalar = 0.0 if zero_mode else scalar_tgt

                t_now = self._tms()
                dt_outer = max(0.001, self._tdiff(t_now, t_outer_prev) / 1000.0)
                t_outer_prev = t_now
                if use_outer_ramp:
                    outer_val = step_ramp(outer_val, des_scalar, eff_ramp_rate, dt_outer) if eff_ramp_rate > 0.0 else des_scalar
                else:
                    outer_val = des_scalar

                yaw_corr = 0.0
                if lock_yaw and eff_yaw_kp > 0.0 and abs(outer_val) > self.stop_rpm_thresh:
                    self._imu.update()
                    cur_yaw = float(self._imu.get_yaw())
                    y_err = wrap_deg(goal_yaw - cur_yaw)
                    y_scale = clamp(max(self.low_speed_yaw_floor, abs(outer_val) / 30.0), 0.0, 1.0)
                    yaw_corr = clamp(eff_yaw_kp * y_err, -self.yaw_max_rpm, self.yaw_max_rpm) * y_scale

                for s in SLOTS:
                    ch = self._wheels[s]
                    tm = self._tms()
                    real_dt_ms = max(1, self._tdiff(tm, prev_t[s]))
                    prev_t[s] = tm
                    c_enc = ch.read_ticks()
                    d_enc = c_enc - prev_enc[s]
                    prev_enc[s] = c_enc
                    meas_raw = (d_enc / float(ch.ticks_per_rev)) * (60000.0 / float(real_dt_ms))

                    base_m = slot_signs[s] * outer_val
                    tgt_m = (base_m - yaw_corr) if (s in _LEFT_SLOTS) else (base_m + yaw_corr)
                    out_pwm, _, err_m, _, _ = ctrls[s].step(tgt_m, meas_raw, real_dt_ms / 1000.0)
                    ch.set_pwm(out_pwm)
                    if abs(out_pwm) > peak_pwm:
                        peak_pwm = abs(out_pwm)
                    if not zero_mode:
                        sq_err[s] += err_m * err_m
                        cnt[s] += 1

                total_ticks += 1
                if zero_mode and all(abs(ctrls[s].tgt_ramp) < self.stop_rpm_thresh for s in SLOTS):
                    return True
            return True

        try:
            keep_going = _loop_phase(eff_dur, rpm_mag, zero_mode=False)
            if keep_going and end_reason == "ok" and ramp_down and distance_mm is None and eff_ramp_rate > 0.0:
                rem_peak = max(abs(ctrls[s].tgt_ramp) for s in SLOTS)
                if rem_peak >= self.stop_rpm_thresh:
                    decel_ms = int(rem_peak / eff_ramp_rate * 1000.0) + 1500
                    _loop_phase(decel_ms, 0.0, zero_mode=True)
        finally:
            self._stop_raw(brake=True)

        if distance_mm is not None:
            cur_mm = sum(abs(self._wheels[s].read_ticks() - start_ticks[s]) for s in SLOTS) / (4.0 * self.ticks_per_mm)

        rmse = {s: round((sq_err[s] / max(1, cnt[s])) ** 0.5, 2) for s in SLOTS}
        if is_debug():
            act = "rpm_move_distance" if distance_mm is not None else "rpm_move"
            log_action(
                "MecanumCar:" + self.name,
                act,
                "lat=%s rpm=%.1f dt_ms=%d end=%s dist=%.1fmm rmse=%s"
                % (bool(is_lateral), rpm_mag, self._tdiff(self._tms(), t_act0), end_reason, cur_mm, rmse),
            )
        return {
            "ok": end_reason == "ok",
            "aborted": end_reason == "aborted",
            "end_reason": end_reason,
            "is_lateral": bool(is_lateral),
            "used_i_band": eff_i_band,
            "used_ramp_rpm_s": eff_ramp_rate,
            "used_yaw_kp": eff_yaw_kp,
            "ticks": total_ticks,
            "peak_pwm": int(peak_pwm),
            "rmse": rmse,
            "distance_mm": round(cur_mm, 2),
        }

    def rpm_move(self, direction, rpm, duration_ms=1000, lock_yaw=True, target_yaw=None, stop_key=None, ramp_down=True, dt_ms=20):
        """第 3 层定时 RPM 闭环移动（自动区分直行 i_band_straight 与横移 i_band_strafe）。"""
        signs, is_lat = self._parse_direction(direction)
        return self._run_rpm_control(
            signs, rpm, is_lateral=is_lat, duration_ms=duration_ms,
            lock_yaw=lock_yaw, target_yaw=target_yaw, stop_key=stop_key, ramp_down=ramp_down, dt_ms=dt_ms,
        )

    def rpm_move_distance(self, direction, rpm, distance_mm, lock_yaw=True, target_yaw=None, timeout_ms=None, stop_key=None, dt_ms=20):
        """第 3 层定距 RPM 闭环移动。"""
        signs, is_lat = self._parse_direction(direction)
        return self._run_rpm_control(
            signs, rpm, is_lateral=is_lat, distance_mm=distance_mm,
            lock_yaw=lock_yaw, target_yaw=target_yaw, timeout_ms=timeout_ms, stop_key=stop_key, ramp_down=False, dt_ms=dt_ms,
        )

    def rpm_turn(self, mode, angle_deg, max_rpm=None, stop_key=None, tol_deg=None, settle_ms=None, timeout_ms=None, dt_ms=20):
        """第 3 层外环连续航向 + 内环 IncrementalRpmPI 原地定角闭环转向（自动限幅防顶穿 ±250°/s）。"""
        self._require_groups(("wheels", "geom", "rpm_ff", "rpm_pi", "yaw_turn", "imu"), "RPM 闭环转向")
        self._check_encoders_ready("RPM 闭环转向")
        chk_stop = self._stop_checker(stop_key)

        m = str(mode or "rel").lower().strip()
        self._imu.update()
        start_yaw = float(self._imu.get_yaw())
        goal_yaw = (start_yaw + float(angle_deg)) if m in ("rel", "relative", "相对") else float(angle_deg)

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
                i_band=self.i_band_straight,
                tgt_tau_s=self.tgt_tau_s,
                ramp_rpm_s=0.0,
                stop_rpm_thresh=self.stop_rpm_thresh,
            )
            for s in SLOTS
        }
        for s in SLOTS:
            self._wheels[s].clear_ticks()
        prev_t = {s: self._tms() for s in SLOTS}
        prev_enc = {s: self._wheels[s].read_ticks() for s in SLOTS}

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
                    for s in SLOTS:
                        ctrls[s].reset()
                    turn_cmd = 0.0
                    # 刹车期间同步刷新编码器时间戳防重启跳变
                    for s in SLOTS:
                        prev_t[s] = self._tms()
                        prev_enc[s] = self._wheels[s].read_ticks()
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

                for s in SLOTS:
                    ch = self._wheels[s]
                    tgt_m = (-turn_cmd) if (s in _LEFT_SLOTS) else (+turn_cmd)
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
                "MecanumCar:" + self.name,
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
        """全车四轮阶跃辨识前馈参数，可选写入当前内存（不自动写盘）。"""
        self._require_groups(("wheels", "geom"), "前馈参数辨识")
        self._check_encoders_ready("前馈参数辨识")
        chk_stop = self._stop_checker(stop_key)
        t0 = self._tms()
        res = calib_rpm_ff(
            [self._wheels[s] for s in SLOTS],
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
                "MecanumCar:" + self.name,
                "calib_rpm_ff",
                "ok=%s dt_ms=%d dz=%s k=%s"
                % (res.get("ok"), self._tdiff(self._tms(), t0), res.get("ff_deadzone_pwm"), res.get("ff_k_pwm_per_rpm")),
            )
        return res

    def verify_ppr(self, slot="LF", window_ms=10000, known_pprs=(937, 1188, 1320), wait_fn=None):
        """零 PWM 滑行状态核验单轮手转 1 圈脉冲数（自动匹配 937/1188/1320）。"""
        s, ch = self._require_slot(slot, "手转脉冲核验")
        if not ch.has_encoder():
            raise RuntimeError("[MecanumCar:%s] 轮位 %s 未配置编码器" % (self.name, s))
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
                "MecanumCar:" + self.name,
                "verify_ppr",
                "slot=%s ticks=%d ppr=%d dt_ms=%d"
                % (s, int(signed_ticks), int(rec), self._tdiff(self._tms(), t_start)),
            )
        return {
            "slot": s,
            "signed_ticks": int(signed_ticks),
            "abs_ticks": int(abs_ticks),
            "recommended_ppr": int(rec),
            "polarity_ok": signed_ticks >= 0,
        }

    def test_wheel_open(self, slot, pct):
        """单轮开环点动测试（仅需该轮位已 init_wheel）。"""
        s, ch = self._require_slot(slot, "单轮开环点动")
        ch.set_pct(pct)
        return True

    def test_wheel_rpm(self, slot, rpm, duration_ms=1500, stop_key=None, dt_ms=20):
        """单轮 RPM 闭环测试。"""
        s, ch = self._require_slot(slot, "单轮 RPM 闭环")
        self._require_groups(("geom", "rpm_ff", "rpm_pi"), "单轮 RPM 闭环")
        if not ch.has_encoder() or ch.ticks_per_rev <= 0.0:
            raise RuntimeError("[MecanumCar:%s] 轮位 %s 编码器未就绪" % (self.name, s))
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
            i_band=self.i_band_straight,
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
                "MecanumCar:" + self.name,
                "test_wheel_rpm",
                "slot=%s rpm=%.1f dur_ms=%d dt_ms=%d end=%s"
                % (s, float(rpm), int(duration_ms), self._tdiff(self._tms(), t0), res.get("end_reason", "ok")),
            )
        return res

    def get_encoder(self, slot):
        _, ch = self._require_slot(slot, "读取编码器")
        return ch.read_ticks()

    def clear_encoder(self, slot=None):
        if slot is None:
            for ch in self._wheels.values():
                if ch.has_encoder():
                    ch.clear_ticks()
            return True
        _, ch = self._require_slot(slot, "清零编码器")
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
