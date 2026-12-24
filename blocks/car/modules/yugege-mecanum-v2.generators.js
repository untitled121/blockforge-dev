/**
 * 自动生成 Mixly 模块代码生成：yugege-mecanum-v2
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  gen.definitions_ = gen.definitions_ || Object.create(null);
  var O = (global.Blockly && Blockly.Order) || {};
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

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
        const c = gen.valueToCode(b, k, ATOMIC);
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
        gen.definitions_.imp_yg_mecanum = 'from yg_mecanum.mecanum_car import MecanumCar';
        gen.definitions_.decl_yg_mecanum = "car = MecanumCar('mecanum')";
    };

    // ① 引脚与绑定
    gen.forBlock['yg_mecanum_init_wheel'] = function (block) {
        ensureCar();
        const slot = pyStr(F(block, 'SLOT', 'LF'));
        const in1 = V(block, 'IN1', 15);
        const in2 = V(block, 'IN2', 16);
        const mdir = F(block, 'DIR', '1');
        const ea = V(block, 'EA', -1);
        const eb = V(block, 'EB', -1);
        const einv = F(block, 'EINV', '-1');
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return 'car.init_wheel(' + slot + ', in1=' + in1 + ', in2=' + in2 +
            ', motor_dir=' + mdir + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ', enc_invert=' + einv + ')\n';
    };

    gen.forBlock['yg_mecanum_bind_imu'] = function (block) {
        ensureCar();
        const imu = sanitizeId(F(block, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    gen.forBlock['yg_mecanum_deinit'] = function (block) {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 标定系数与存取
    gen.forBlock['yg_mecanum_init_default_params'] = function (block) {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=154.0, wheel_track_mm=174.0, wheel_base_mm=144.5, ticks_per_rev=1060.8)\n' +
            "car.set_pwm_tuning(min_run_pct=9.0, accel_mm=35.0, decel_pct=25.0, pwm_heading_kp=2.0, brake_mode='brake')\n" +
            'car.set_rpm_ff(ff_deadzone_pwm=24.4, ff_k_pwm_per_rpm=2.41, max_rpm=259.7)\n' +
            'car.set_rpm_pi(kp=1.5, ki=13.0, i_band_straight=15.0, i_band_strafe=30.0, ramp_rpm_s=280.0, strafe_ramp_rpm_s=200.0, yaw_kp=1.2, strafe_yaw_kp=1.5)\n' +
            'car.set_yaw_turn(turn_kp=2.2, max_turn_rpm=120.0, min_turn_rpm=12.0, turn_tol_deg=0.5, turn_settle_ms=150)\n';
    };

    gen.forBlock['yg_mecanum_set_geometry'] = function (block) {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=' + V(block, 'CIRC', 154) +
            ', wheel_track_mm=' + V(block, 'TRACK', 174) +
            ', wheel_base_mm=' + V(block, 'BASE', 144.5) +
            ', ticks_per_rev=' + V(block, 'TPR', 1060.8) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_pwm_tuning'] = function (block) {
        ensureCar();
        return 'car.set_pwm_tuning(min_run_pct=' + V(block, 'MIN', 9) +
            ', accel_mm=' + V(block, 'ACC', 35) +
            ', decel_pct=' + V(block, 'DEC', 25) +
            ', pwm_heading_kp=' + V(block, 'HKP', 2.0) +
            ', brake_mode=' + pyStr(F(block, 'BRK', 'brake')) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_rpm_ff'] = function (block) {
        ensureCar();
        return 'car.set_rpm_ff(ff_deadzone_pwm=' + V(block, 'DZ', 24.4) +
            ', ff_k_pwm_per_rpm=' + V(block, 'FK', 2.41) +
            ', max_rpm=' + V(block, 'MAXR', 259.7) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_rpm_pi'] = function (block) {
        ensureCar();
        return 'car.set_rpm_pi(kp=' + V(block, 'KP', 1.5) +
            ', ki=' + V(block, 'KI', 13.0) +
            ', i_band_straight=' + V(block, 'IB_S', 15) +
            ', i_band_strafe=' + V(block, 'IB_X', 30) +
            ', ramp_rpm_s=' + V(block, 'RAMP', 280) +
            ', strafe_ramp_rpm_s=' + V(block, 'SRAMP', 200) +
            ', yaw_kp=' + V(block, 'YKP', 1.2) +
            ', strafe_yaw_kp=' + V(block, 'SYKP', 1.5) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_yaw_turn'] = function (block) {
        ensureCar();
        return 'car.set_yaw_turn(turn_kp=' + V(block, 'TKP', 2.2) +
            ', max_turn_rpm=' + V(block, 'MAXR', 120) +
            ', min_turn_rpm=' + V(block, 'MINR', 12) +
            ', turn_tol_deg=' + V(block, 'TOL', 0.5) +
            ', turn_settle_ms=' + V(block, 'SETMS', 150) + ')\n';
    };

    gen.forBlock['yg_mecanum_load_calib'] = function (block) {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(block, 'PATH', 'calib_mecanum.json').trim() || 'calib_mecanum.json') + ')\n';
    };

    gen.forBlock['yg_mecanum_save_calib'] = function (block) {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(block, 'PATH', 'calib_mecanum.json').trim() || 'calib_mecanum.json') + ')\n';
    };

    // ③ 第 1 层：纯开环
    gen.forBlock['yg_mecanum_open_move'] = function (block) {
        ensureCar();
        return 'car.open_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) + ')\n';
    };

    gen.forBlock['yg_mecanum_open_vector'] = function (block) {
        ensureCar();
        return 'car.open_vector(' + V(block, 'VY', 50) + ', ' + V(block, 'VX', 0) + ', ' + V(block, 'VW', 0) + ')\n';
    };

    gen.forBlock['yg_mecanum_open_spin'] = function (block) {
        ensureCar();
        return 'car.open_spin(' + pyStr(F(block, 'DIR', 'left')) + ', ' + V(block, 'PCT', 40) + ')\n';
    };

    gen.forBlock['yg_mecanum_teleop_pad'] = function (block) {
        ensureCar();
        const pad = sanitizeId(F(block, 'PAD', 'pad0'), 'pad0');
        return 'car.teleop_pad(' + pad + ', max_pct=' + V(block, 'MAXP', 60) + ')\n';
    };

    gen.forBlock['yg_mecanum_stop'] = function (block) {
        ensureCar();
        return 'car.stop(brake=' + F(block, 'BRK', 'True') + ')\n';
    };

    // ④ 第 2 层：PWM 增强与定距
    gen.forBlock['yg_mecanum_pwm_move'] = function (block) {
        ensureCar();
        return 'car.pwm_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) +
            ', duration_ms=' + V(block, 'MS', 1000) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_pwm_distance'] = function (block) {
        ensureCar();
        return 'car.pwm_move_distance(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) +
            ', distance_mm=' + V(block, 'DIST', 500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_pwm_step_heading'] = function (block) {
        ensureCar();
        return 'car.pwm_step_heading(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 45) +
            ', target_yaw=' + V(block, 'YAW', 0) + ')\n';
    };

    gen.forBlock['yg_mecanum_pwm_turn'] = function (block) {
        ensureCar();
        return 'car.pwm_turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_pct=' + V(block, 'MAXP', 35) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ 第 3 层：RPM 闭环
    gen.forBlock['yg_mecanum_rpm_move'] = function (block) {
        ensureCar();
        return 'car.rpm_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'RPM', 140) +
            ', duration_ms=' + V(block, 'MS', 1500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_rpm_distance'] = function (block) {
        ensureCar();
        return 'car.rpm_move_distance(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'RPM', 120) +
            ', distance_mm=' + V(block, 'DIST', 500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_rpm_turn'] = function (block) {
        ensureCar();
        return 'car.rpm_turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_rpm=' + V(block, 'MAXR', 120) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 校准与单轮测试
    gen.forBlock['yg_mecanum_calib_ff'] = function (block) {
        ensureCar();
        return 'car.calib_rpm_ff(stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_verify_ppr'] = function (block) {
        ensureCar();
        return ['car.verify_ppr(' + pyStr(F(block, 'SLOT', 'LF')) + ', window_ms=int(' + V(block, 'SEC', 10) + ' * 1000))', ATOMIC];
    };

    gen.forBlock['yg_mecanum_test_wheel_open'] = function (block) {
        ensureCar();
        return 'car.test_wheel_open(' + pyStr(F(block, 'SLOT', 'LF')) + ', ' + V(block, 'PCT', 40) + ')\n';
    };

    gen.forBlock['yg_mecanum_test_wheel_rpm'] = function (block) {
        ensureCar();
        return 'car.test_wheel_rpm(' + pyStr(F(block, 'SLOT', 'LF')) + ', ' + V(block, 'RPM', 100) +
            ', duration_ms=' + V(block, 'MS', 1500) + ')\n';
    };

    gen.forBlock['yg_mecanum_get_encoder'] = function (block) {
        ensureCar();
        return ['car.get_encoder(' + pyStr(F(block, 'SLOT', 'LF')) + ')', ATOMIC];
    };

    gen.forBlock['yg_mecanum_clear_encoder'] = function (block) {
        ensureCar();
        const s = F(block, 'SLOT', 'ALL');
        if (s === 'ALL') return 'car.clear_encoder()\n';
        return 'car.clear_encoder(' + pyStr(s) + ')\n';
    };
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens["yugege-mecanum-v2"] = 29;
})(window);
