(() => {
    'use strict';

    goog.require('Blockly.Python');
    if (typeof goog !== 'undefined' && goog.require) {
        try { goog.require('path'); } catch (e) {}
    }

    try {
        const w = (typeof window !== 'undefined') ? window : null;
        const SELECTED_BOARD = w && w.Mixly && w.Mixly.Config ? w.Mixly.Config.SELECTED_BOARD : null;
        const Env = w && w.Mixly ? w.Mixly.Env : null;
        if (SELECTED_BOARD && SELECTED_BOARD.upload && Array.isArray(SELECTED_BOARD.upload.libPath) && Env && Env.boardDirPath) {
            const pathTool = (typeof path !== 'undefined') ? path : (typeof require !== 'undefined' ? require('path') : null);
            if (pathTool) {
                const thirdPartyLib = pathTool.join(Env.boardDirPath, 'libraries/ThirdParty/yugege_mecanum/lib');
                if (!SELECTED_BOARD.upload.libPath.includes(thirdPartyLib)) {
                    SELECTED_BOARD.upload.libPath.unshift(thirdPartyLib);
                }
            }
        }
    } catch (e) {}

    const P = Blockly.Python;
    P.forBlock = P.forBlock || {};

    const _KW = new Set([
        'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
        'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
        'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
        'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'
    ]);

    const sanitizeId = function (raw, fallback) {
        let s = String(raw === undefined || raw === null ? '' : raw).trim().replace(/[^A-Za-z0-9_]/g, '_');
        if (!s || /^_+$/.test(s)) return fallback;
        if (/^[0-9]/.test(s)) s = '_' + s;
        if (_KW.has(s)) s = s + '_var';
        return s;
    };

    const pyStr = function (raw) {
        return "'" + String(raw === undefined || raw === null ? '' : raw)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/\n/g, '\\n') + "'";
    };

    const V = function (b, k, d) {
        const c = P.valueToCode(b, k, P.ORDER_ATOMIC);
        return c ? c : String(d === undefined ? 0 : d);
    };

    const F = function (b, k, d) {
        const v = b.getFieldValue(k);
        return (v === null || v === undefined) ? String(d === undefined ? '' : d) : v;
    };

    const stopArg = function (raw) {
        const s = String(raw || '').trim();
        if (!s || s.toUpperCase() === 'NONE' || s === '无' || s === '不急停') return 'None';
        return pyStr(s);
    };

    const ensureCar = function () {
        P.definitions_.imp_yg_mecanum = 'from yg_mecanum.mecanum_car import MecanumCar';
        P.definitions_.decl_yg_mecanum = "car = MecanumCar('mecanum')";
    };

    // ① 引脚与绑定
    P.forBlock.yg_mecanum_init_wheel = function () {
        ensureCar();
        const slot = pyStr(F(this, 'SLOT', 'LF'));
        const in1 = V(this, 'IN1', 15);
        const in2 = V(this, 'IN2', 16);
        const mdir = F(this, 'DIR', '1');
        const ea = V(this, 'EA', -1);
        const eb = V(this, 'EB', -1);
        const einv = F(this, 'EINV', '-1');
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return 'car.init_wheel(' + slot + ', in1=' + in1 + ', in2=' + in2 +
            ', motor_dir=' + mdir + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ', enc_invert=' + einv + ')\n';
    };

    P.forBlock.yg_mecanum_bind_imu = function () {
        ensureCar();
        const imu = sanitizeId(F(this, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    P.forBlock.yg_mecanum_deinit = function () {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 标定系数与存取
    P.forBlock.yg_mecanum_init_default_params = function () {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=154.0, wheel_track_mm=174.0, wheel_base_mm=144.5, ticks_per_rev=1060.8)\n' +
            "car.set_pwm_tuning(min_run_pct=9.0, accel_mm=35.0, decel_pct=25.0, pwm_heading_kp=2.0, brake_mode='brake')\n" +
            'car.set_rpm_ff(ff_deadzone_pwm=24.4, ff_k_pwm_per_rpm=2.41, max_rpm=259.7)\n' +
            'car.set_rpm_pi(kp=1.5, ki=13.0, i_band_straight=15.0, i_band_strafe=30.0, ramp_rpm_s=280.0, strafe_ramp_rpm_s=200.0, yaw_kp=1.2, strafe_yaw_kp=1.5)\n' +
            'car.set_yaw_turn(turn_kp=2.2, max_turn_rpm=120.0, min_turn_rpm=12.0, turn_tol_deg=0.5, turn_settle_ms=150)\n';
    };

    P.forBlock.yg_mecanum_set_geometry = function () {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=' + V(this, 'CIRC', 154) +
            ', wheel_track_mm=' + V(this, 'TRACK', 174) +
            ', wheel_base_mm=' + V(this, 'BASE', 144.5) +
            ', ticks_per_rev=' + V(this, 'TPR', 1060.8) + ')\n';
    };

    P.forBlock.yg_mecanum_set_pwm_tuning = function () {
        ensureCar();
        return 'car.set_pwm_tuning(min_run_pct=' + V(this, 'MIN', 9) +
            ', accel_mm=' + V(this, 'ACC', 35) +
            ', decel_pct=' + V(this, 'DEC', 25) +
            ', pwm_heading_kp=' + V(this, 'HKP', 2.0) +
            ', brake_mode=' + pyStr(F(this, 'BRK', 'brake')) + ')\n';
    };

    P.forBlock.yg_mecanum_set_rpm_ff = function () {
        ensureCar();
        return 'car.set_rpm_ff(ff_deadzone_pwm=' + V(this, 'DZ', 24.4) +
            ', ff_k_pwm_per_rpm=' + V(this, 'FK', 2.41) +
            ', max_rpm=' + V(this, 'MAXR', 259.7) + ')\n';
    };

    P.forBlock.yg_mecanum_set_rpm_pi = function () {
        ensureCar();
        return 'car.set_rpm_pi(kp=' + V(this, 'KP', 1.5) +
            ', ki=' + V(this, 'KI', 13.0) +
            ', i_band_straight=' + V(this, 'IB_S', 15) +
            ', i_band_strafe=' + V(this, 'IB_X', 30) +
            ', ramp_rpm_s=' + V(this, 'RAMP', 280) +
            ', strafe_ramp_rpm_s=' + V(this, 'SRAMP', 200) +
            ', yaw_kp=' + V(this, 'YKP', 1.2) +
            ', strafe_yaw_kp=' + V(this, 'SYKP', 1.5) + ')\n';
    };

    P.forBlock.yg_mecanum_set_yaw_turn = function () {
        ensureCar();
        return 'car.set_yaw_turn(turn_kp=' + V(this, 'TKP', 2.2) +
            ', max_turn_rpm=' + V(this, 'MAXR', 120) +
            ', min_turn_rpm=' + V(this, 'MINR', 12) +
            ', turn_tol_deg=' + V(this, 'TOL', 0.5) +
            ', turn_settle_ms=' + V(this, 'SETMS', 150) + ')\n';
    };

    P.forBlock.yg_mecanum_load_calib = function () {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(this, 'PATH', 'calib_mecanum.json').trim() || 'calib_mecanum.json') + ')\n';
    };

    P.forBlock.yg_mecanum_save_calib = function () {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(this, 'PATH', 'calib_mecanum.json').trim() || 'calib_mecanum.json') + ')\n';
    };

    // ③ 第 1 层：纯开环
    P.forBlock.yg_mecanum_open_move = function () {
        ensureCar();
        return 'car.open_move(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 50) + ')\n';
    };

    P.forBlock.yg_mecanum_open_vector = function () {
        ensureCar();
        return 'car.open_vector(' + V(this, 'VY', 50) + ', ' + V(this, 'VX', 0) + ', ' + V(this, 'VW', 0) + ')\n';
    };

    P.forBlock.yg_mecanum_open_spin = function () {
        ensureCar();
        return 'car.open_spin(' + pyStr(F(this, 'DIR', 'left')) + ', ' + V(this, 'PCT', 40) + ')\n';
    };

    P.forBlock.yg_mecanum_teleop_pad = function () {
        ensureCar();
        const pad = sanitizeId(F(this, 'PAD', 'pad0'), 'pad0');
        return 'car.teleop_pad(' + pad + ', max_pct=' + V(this, 'MAXP', 60) + ')\n';
    };

    P.forBlock.yg_mecanum_stop = function () {
        ensureCar();
        return 'car.stop(brake=' + F(this, 'BRK', 'True') + ')\n';
    };

    // ④ 第 2 层：PWM 增强与定距
    P.forBlock.yg_mecanum_pwm_move = function () {
        ensureCar();
        return 'car.pwm_move(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 50) +
            ', duration_ms=' + V(this, 'MS', 1000) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_mecanum_pwm_distance = function () {
        ensureCar();
        return 'car.pwm_move_distance(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 50) +
            ', distance_mm=' + V(this, 'DIST', 500) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_mecanum_pwm_step_heading = function () {
        ensureCar();
        return 'car.pwm_step_heading(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 45) +
            ', target_yaw=' + V(this, 'YAW', 0) + ')\n';
    };

    P.forBlock.yg_mecanum_pwm_turn = function () {
        ensureCar();
        return 'car.pwm_turn(' + pyStr(F(this, 'MODE', 'rel')) + ', ' + V(this, 'ANG', 90) +
            ', max_pct=' + V(this, 'MAXP', 35) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ 第 3 层：RPM 闭环
    P.forBlock.yg_mecanum_rpm_move = function () {
        ensureCar();
        return 'car.rpm_move(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'RPM', 140) +
            ', duration_ms=' + V(this, 'MS', 1500) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_mecanum_rpm_distance = function () {
        ensureCar();
        return 'car.rpm_move_distance(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'RPM', 120) +
            ', distance_mm=' + V(this, 'DIST', 500) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_mecanum_rpm_turn = function () {
        ensureCar();
        return 'car.rpm_turn(' + pyStr(F(this, 'MODE', 'rel')) + ', ' + V(this, 'ANG', 90) +
            ', max_rpm=' + V(this, 'MAXR', 120) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 校准与单轮测试
    P.forBlock.yg_mecanum_calib_ff = function () {
        ensureCar();
        return 'car.calib_rpm_ff(stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_mecanum_verify_ppr = function () {
        ensureCar();
        return ['car.verify_ppr(' + pyStr(F(this, 'SLOT', 'LF')) + ', window_ms=int(' + V(this, 'SEC', 10) + ' * 1000))', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_mecanum_test_wheel_open = function () {
        ensureCar();
        return 'car.test_wheel_open(' + pyStr(F(this, 'SLOT', 'LF')) + ', ' + V(this, 'PCT', 40) + ')\n';
    };

    P.forBlock.yg_mecanum_test_wheel_rpm = function () {
        ensureCar();
        return 'car.test_wheel_rpm(' + pyStr(F(this, 'SLOT', 'LF')) + ', ' + V(this, 'RPM', 100) +
            ', duration_ms=' + V(this, 'MS', 1500) + ')\n';
    };

    P.forBlock.yg_mecanum_get_encoder = function () {
        ensureCar();
        return ['car.get_encoder(' + pyStr(F(this, 'SLOT', 'LF')) + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_mecanum_clear_encoder = function () {
        ensureCar();
        const s = F(this, 'SLOT', 'ALL');
        if (s === 'ALL') return 'car.clear_encoder()\n';
        return 'car.clear_encoder(' + pyStr(s) + ')\n';
    };
})();
