# -*- coding: utf-8 -*-
"""
yg_hal.rpm_ctrl —— 实车定型的前馈 + 2-DOF 增量式 PI 速度闭环内核
========================================================================
来源：/Users/a3500/Desktop/MIX/yugege_motion_lab/exp_rpm_pid.py (mecanum-v1.0 / diff-v1.0)
包含：
  1. IncrementalRpmPI：前馈死区+斜率、斜坡限幅、2-DOF 目标一阶平滑、积分分离、抗饱和、收尾清零；
  2. calib_rpm_ff：阶跃占空比着地前馈标定与最小二乘线性拟合（纯函数返回结果，不隐式写盘）；
  3. run_rpm_loop：50Hz 同步阻塞控制辅助函数（严格禁用后台 machine.Timer 做 PID）。
"""

from .compat import clamp, sleep_ms, ticks_ms, ticks_diff


def step_ramp(cur_val, tgt_val, rate_per_s, dt_s):
    """按给定斜率 (单位/秒) 对目标值做单步限斜率逼近。"""
    if rate_per_s <= 0.0:
        return float(tgt_val)
    md = float(rate_per_s) * max(0.001, float(dt_s))
    diff = float(tgt_val) - float(cur_val)
    if diff > md:
        return cur_val + md
    if diff < -md:
        return cur_val - md
    return float(tgt_val)


class IncrementalRpmPI(object):
    """
    前馈 PWM + 软斜坡限幅 + 2-DOF 目标平滑 + 积分分离抗饱和增量式 PI 控制器。
    输出刻度：-out_max ~ +out_max（默认 ±1000 PWM 刻度）。
    """

    def __init__(
        self,
        ff_deadzone,
        ff_k,
        kp=1.5,
        ki=13.0,
        pi_clamp=350.0,
        out_max=1000.0,
        alpha=0.55,
        i_band=15.0,
        tgt_tau_s=0.035,
        ramp_rpm_s=280.0,
        stop_rpm_thresh=5.0,
    ):
        if ff_deadzone is None or ff_k is None:
            raise RuntimeError("[IncrementalRpmPI] 必须显式配置前馈参数 ff_deadzone 与 ff_k")
        self.ff_deadzone = max(0.0, float(ff_deadzone))
        self.ff_k = max(0.0, float(ff_k))
        self.kp = float(kp)
        self.ki = float(ki)
        self.pi_clamp = abs(float(pi_clamp))
        self.out_max = abs(float(out_max))
        self.alpha = clamp(float(alpha), 0.05, 1.0)
        self.i_band = max(0.0, float(i_band))
        self.tgt_tau_s = max(0.0, float(tgt_tau_s))
        self.ramp_rpm_s = max(0.0, float(ramp_rpm_s))
        self.stop_rpm_thresh = max(0.5, float(stop_rpm_thresh))
        self.reset()

    def reset(self):
        self.u_pi = 0.0
        self.prev_err = 0.0
        self.rpm_filt = 0.0
        self.tgt_filt = 0.0
        self.tgt_ramp = 0.0
        self._has_sample = False

    def compute_ff(self, target_rpm):
        tgt = float(target_rpm)
        if abs(tgt) < 0.5:
            return 0.0
        sgn = 1.0 if tgt > 0 else -1.0
        return sgn * (self.ff_deadzone + self.ff_k * abs(tgt))

    def step(self, target_rpm, meas_rpm_raw, dt_s):
        dt = max(0.001, float(dt_s))
        if not self._has_sample:
            self.rpm_filt = float(meas_rpm_raw)
            self._has_sample = True
        else:
            self.rpm_filt = self.alpha * float(meas_rpm_raw) + (1.0 - self.alpha) * self.rpm_filt

        tgt = float(target_rpm)
        self.tgt_ramp = tgt if self.ramp_rpm_s <= 0.0 else step_ramp(self.tgt_ramp, tgt, self.ramp_rpm_s, dt)

        if abs(tgt) < 0.5 and abs(self.tgt_ramp) < self.stop_rpm_thresh:
            self.reset()
            return 0, self.rpm_filt, 0.0, 0.0, 0.0

        ref = self.tgt_ramp
        if self.tgt_tau_s <= 1e-4:
            self.tgt_filt = ref
        else:
            ta = dt / (self.tgt_tau_s + dt)
            self.tgt_filt = ta * ref + (1.0 - ta) * self.tgt_filt

        u_ff = self.compute_ff(ref)
        err_p = self.tgt_filt - self.rpm_filt
        err = ref - self.rpm_filt
        du_p = self.kp * (err_p - self.prev_err)
        du_i = self.ki * dt * err if (self.i_band <= 0.0 or abs(err) <= self.i_band) else 0.0
        du = du_p + du_i
        cand_pi = clamp(self.u_pi + du, -self.pi_clamp, self.pi_clamp)
        cand_total = u_ff + cand_pi

        # 抗饱和：总输出顶到满幅且误差仍推向饱和侧时冻结积分
        if (cand_total >= self.out_max and err > 0.0 and du > 0.0) or (
            cand_total <= -self.out_max and err < 0.0 and du < 0.0
        ):
            pass
        else:
            self.u_pi = cand_pi

        out_pwm = int(round(clamp(u_ff + self.u_pi, -self.out_max, self.out_max)))
        self.prev_err = err_p
        return out_pwm, self.rpm_filt, err, u_ff, self.u_pi


def _validate_encoder_channels(channels):
    if not channels:
        raise RuntimeError("[rpm_ctrl] 至少需要 1 个电机通道才能运行 RPM 闭环/标定")
    for i, ch in enumerate(channels):
        if not getattr(ch, "_inited", False):
            raise RuntimeError("[rpm_ctrl] 通道 #%d 尚未初始化引脚 (init)" % i)
        if not ch.has_encoder():
            raise RuntimeError("[rpm_ctrl] 通道 #%d 未绑定编码器，无法测量 RPM" % i)
        if float(getattr(ch, "ticks_per_rev", 0.0)) <= 0.0:
            raise RuntimeError(
                "[rpm_ctrl] 通道 #%d 尚未配置有效的 ticks_per_rev (>0)，请先调用 configure(...)" % i
            )


def calib_rpm_ff(
    channels,
    step_pcts=(15, -15, 25, -25, 35, -35),
    hold_ms=900,
    settle_ms=350,
    pause_ms=300,
    stop_check=None,
    sleep_fn=None,
    ticks_ms_fn=None,
    ticks_diff_fn=None,
):
    """
    阶跃占空比标定各轮稳态 RPM，并最小二乘拟合前馈模型: |pwm| ≈ ff_deadzone + ff_k * |rpm|。
    不隐式读写 JSON；调用方可根据返回值自行显式保存。
    """
    _validate_encoder_channels(channels)
    slp = sleep_fn or sleep_ms
    tms = ticks_ms_fn or ticks_ms
    tdiff = ticks_diff_fn or ticks_diff

    records = []
    has_negative_polarity = False
    aborted = False

    try:
        for pct in step_pcts:
            if stop_check is not None and stop_check():
                aborted = True
                break
            pwm = int(round(float(pct) * 10.0))
            for ch in channels:
                ch.set_pwm(pwm)

            slp(int(settle_ms))
            if stop_check is not None and stop_check():
                aborted = True
                break

            for ch in channels:
                ch.clear_ticks()
            t0 = tms()
            measure_ms = max(1, int(hold_ms) - int(settle_ms))
            slp(measure_ms)
            dt_ms = max(1, tdiff(tms(), t0))

            rpms = []
            for ch in channels:
                ticks = ch.read_ticks()
                tpr = float(ch.ticks_per_rev)
                rpm = (ticks / tpr) * (60000.0 / float(dt_ms))
                rpms.append(rpm)
                if (pwm > 0 and rpm < -5.0) or (pwm < 0 and rpm > 5.0):
                    has_negative_polarity = True

            records.append({"pct": pct, "pwm": pwm, "rpms": rpms})

            for ch in channels:
                ch.brake()
            if int(pause_ms) > 0:
                slp(int(pause_ms))
    finally:
        for ch in channels:
            try:
                ch.brake()
            except Exception:
                pass

    avg_points = []
    for rec in records:
        rpms = rec["rpms"]
        mean_abs_rpm = sum(abs(r) for r in rpms) / float(len(rpms))
        if mean_abs_rpm > 5.0:
            avg_points.append((mean_abs_rpm, abs(float(rec["pwm"]))))

    est_deadzone = 0.0
    est_k_ff = 0.0
    max_rpm_meas = max(p[0] for p in avg_points) if avg_points else 0.0

    if len(avg_points) >= 2:
        n = float(len(avg_points))
        sx = sum(p[0] for p in avg_points)
        sy = sum(p[1] for p in avg_points)
        sxx = sum(p[0] * p[0] for p in avg_points)
        sxy = sum(p[0] * p[1] for p in avg_points)
        denom = n * sxx - sx * sx
        if abs(denom) > 1e-6:
            est_k_ff = max(0.5, (n * sxy - sx * sy) / denom)
            est_deadzone = max(20.0, (sy - est_k_ff * sx) / n)

    return {
        "ok": (not aborted) and (not has_negative_polarity) and (len(avg_points) >= 2),
        "aborted": aborted,
        "has_negative_polarity": has_negative_polarity,
        "max_rpm": round(max_rpm_meas, 2),
        "ff_deadzone_pwm": round(est_deadzone, 2),
        "ff_k_pwm_per_rpm": round(est_k_ff, 3),
        "records": records,
    }


def run_rpm_loop(
    channels,
    target_rpms_fn,
    duration_ms,
    ff_deadzone,
    ff_k,
    kp=1.5,
    ki=13.0,
    pi_clamp=350.0,
    out_max=1000.0,
    alpha=0.55,
    i_band=15.0,
    tgt_tau_s=0.035,
    ramp_rpm_s=280.0,
    stop_rpm_thresh=5.0,
    dt_ms=20,
    ramp_down=True,
    stop_check=None,
    brake_on_exit=True,
    on_tick=None,
    sleep_fn=None,
    ticks_ms_fn=None,
    ticks_diff_fn=None,
):
    """
    50Hz 同步阻塞 RPM 闭环控制辅助函数（严禁后台 Timer）。
    :param channels: 通道对象列表/元组 (支持 AT8236Channel / MotorExt)
    :param target_rpms_fn: 目标 RPM 列表/标量，或可调用函数 target_rpms_fn(elapsed_ms) -> list[float] | float
    """
    _validate_encoder_channels(channels)
    if ff_deadzone is None or ff_k is None:
        raise RuntimeError("[rpm_ctrl] 必须显式传入前馈参数 ff_deadzone 与 ff_k")

    slp = sleep_fn or sleep_ms
    tms = ticks_ms_fn or ticks_ms
    tdiff = ticks_diff_fn or ticks_diff

    n_ch = len(channels)
    ctrls = [
        IncrementalRpmPI(
            ff_deadzone=ff_deadzone,
            ff_k=ff_k,
            kp=kp,
            ki=ki,
            pi_clamp=pi_clamp,
            out_max=out_max,
            alpha=alpha,
            i_band=i_band,
            tgt_tau_s=tgt_tau_s,
            ramp_rpm_s=ramp_rpm_s,
            stop_rpm_thresh=stop_rpm_thresh,
        )
        for _ in range(n_ch)
    ]

    def _eval_targets(el_ms):
        val = target_rpms_fn(el_ms) if callable(target_rpms_fn) else target_rpms_fn
        if isinstance(val, (list, tuple)):
            if len(val) != n_ch:
                raise ValueError("[rpm_ctrl] 目标 RPM 长度 %d 与通道数 %d 不匹配" % (len(val), n_ch))
            return [float(x) for x in val]
        return [float(val) for _ in range(n_ch)]

    for ch in channels:
        ch.clear_ticks()
    prev_t = [tms() for _ in range(n_ch)]
    prev_ticks = [ch.read_ticks() for ch in channels]

    sq_err_sum = [0.0 for _ in range(n_ch)]
    sample_cnt = [0 for _ in range(n_ch)]
    peak_pwm = 0
    aborted = False
    end_reason = "ok"
    total_ticks = 0

    def _run_phase(dur_ms, zero_mode=False):
        nonlocal peak_pwm, aborted, end_reason, total_ticks
        t0 = tms()
        while tdiff(tms(), t0) < int(dur_ms):
            slp(int(dt_ms))
            if stop_check is not None and stop_check():
                aborted = True
                end_reason = "aborted"
                return False

            el = tdiff(tms(), t0)
            targets = [0.0 for _ in range(n_ch)] if zero_mode else _eval_targets(el)
            tick_info = []

            for i, ch in enumerate(channels):
                now = tms()
                real_dt_ms = max(1, tdiff(now, prev_t[i]))
                prev_t[i] = now
                cur_ticks = ch.read_ticks()
                d_ticks = cur_ticks - prev_ticks[i]
                prev_ticks[i] = cur_ticks
                meas_raw = (d_ticks / float(ch.ticks_per_rev)) * (60000.0 / float(real_dt_ms))

                out_pwm, rpm_f, err, u_ff, u_pi = ctrls[i].step(targets[i], meas_raw, real_dt_ms / 1000.0)
                ch.set_pwm(out_pwm)

                if abs(out_pwm) > peak_pwm:
                    peak_pwm = abs(out_pwm)
                if not zero_mode:
                    sq_err_sum[i] += err * err
                    sample_cnt[i] += 1
                tick_info.append((targets[i], rpm_f, err, out_pwm, u_ff, u_pi))

            total_ticks += 1
            if on_tick is not None:
                on_tick(el, tick_info)

            if zero_mode and all(abs(c.tgt_ramp) < stop_rpm_thresh for c in ctrls):
                return True
        return True

    try:
        completed = _run_phase(int(duration_ms), zero_mode=False)
        if completed and (not aborted) and ramp_down and float(ramp_rpm_s) > 0.0:
            peak_rem = max(abs(c.tgt_ramp) for c in ctrls)
            if peak_rem >= float(stop_rpm_thresh):
                decel_ms = int(peak_rem / float(ramp_rpm_s) * 1000.0) + 1500
                _run_phase(decel_ms, zero_mode=True)
    finally:
        for ch in channels:
            try:
                ch.stop(brake=bool(brake_on_exit))
            except Exception:
                pass

    rmse_list = [round((sq_err_sum[i] / max(1, sample_cnt[i])) ** 0.5, 2) for i in range(n_ch)]
    return {
        "ok": not aborted,
        "aborted": aborted,
        "end_reason": end_reason,
        "ticks": total_ticks,
        "peak_pwm": int(peak_pwm),
        "rmse": rmse_list,
    }
