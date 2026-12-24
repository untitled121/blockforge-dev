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
                const thirdPartyLib = pathTool.join(Env.boardDirPath, 'libraries/ThirdParty/yugege_diff/lib');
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

    const parsePinPairs = function (raw) {
        const parts = String(raw || '10,11;8,3').split(/[;\n|]+/);
        const pairs = [];
        for (let i = 0; i < parts.length; i++) {
            const nums = parts[i].match(/-?\d+/g);
            if (nums && nums.length >= 2) {
                pairs.push('(' + parseInt(nums[0], 10) + ', ' + parseInt(nums[1], 10) + ')');
            }
        }
        if (pairs.length === 0) return '((10, 11), (8, 3))';
        return '(' + pairs.join(', ') + ',)' ;
    };

    const ensureCar = function () {
        P.definitions_.imp_yg_diff = 'from yg_diff.diff_car import DiffCar';
        P.definitions_.decl_yg_diff = "car = DiffCar('diff')";
    };

    // ① 分轮引脚与绑定
    P.forBlock.yg_diff_init_wheel = function () {
        ensureCar();
        const side = pyStr(F(this, 'SIDE', 'L'));
        const in1 = V(this, 'IN1', 15);
        const in2 = V(this, 'IN2', 16);
        const mdir = F(this, 'DIR', '1');
        const ea = V(this, 'EA', -1);
        const eb = V(this, 'EB', -1);
        const einv = F(this, 'EINV', '-1');
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return 'car.init_wheel(' + side + ', in1=' + in1 + ', in2=' + in2 +
            ', motor_dir=' + mdir + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ', enc_invert=' + einv + ')\n';
    };

    P.forBlock.yg_diff_lock_idle = function () {
        ensureCar();
        const pairsPy = parsePinPairs(F(this, 'PAIRS', '10,11;8,3'));
        return 'car.lock_idle_channels(' + pairsPy + ')\n';
    };

    P.forBlock.yg_diff_bind_imu = function () {
        ensureCar();
        const imu = sanitizeId(F(this, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    P.forBlock.yg_diff_deinit = function () {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 标定系数与存取
    P.forBlock.yg_diff_init_default_params = function () {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=210.0, wheel_track_mm=172.0, ticks_per_rev=937.0)\n' +
            "car.set_pwm_tuning(min_run_pct=9.0, accel_mm=35.0, decel_pct=25.0, pwm_heading_kp=2.0, brake_mode='brake')\n" +
            'car.set_rpm_ff(ff_deadzone_pwm=30.84, ff_k_pwm_per_rpm=1.764, max_rpm=182.4)\n' +
            'car.set_rpm_pi(kp=1.5, ki=13.0, i_band=25.0, ramp_rpm_s=200.0, yaw_kp=2.2, low_speed_yaw_floor=0.4)\n' +
            'car.set_yaw_turn(turn_kp=2.0, max_turn_rpm=100.0, min_turn_rpm=10.0, turn_tol_deg=0.7, turn_settle_ms=150)\n';
    };

    P.forBlock.yg_diff_set_geometry = function () {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=' + V(this, 'CIRC', 210) +
            ', wheel_track_mm=' + V(this, 'TRACK', 172) +
            ', ticks_per_rev=' + V(this, 'TPR', 937) + ')\n';
    };

    P.forBlock.yg_diff_set_pwm_tuning = function () {
        ensureCar();
        return 'car.set_pwm_tuning(min_run_pct=' + V(this, 'MIN', 9) +
            ', accel_mm=' + V(this, 'ACC', 35) +
            ', decel_pct=' + V(this, 'DEC', 25) +
            ', pwm_heading_kp=' + V(this, 'HKP', 2.0) +
            ', brake_mode=' + pyStr(F(this, 'BRK', 'brake')) + ')\n';
    };

    P.forBlock.yg_diff_set_rpm_ff = function () {
        ensureCar();
        return 'car.set_rpm_ff(ff_deadzone_pwm=' + V(this, 'DZ', 30.84) +
            ', ff_k_pwm_per_rpm=' + V(this, 'FK', 1.764) +
            ', max_rpm=' + V(this, 'MAXR', 182.4) + ')\n';
    };

    P.forBlock.yg_diff_set_rpm_pi = function () {
        ensureCar();
        return 'car.set_rpm_pi(kp=' + V(this, 'KP', 1.5) +
            ', ki=' + V(this, 'KI', 13.0) +
            ', i_band=' + V(this, 'IB', 25) +
            ', ramp_rpm_s=' + V(this, 'RAMP', 200) +
            ', yaw_kp=' + V(this, 'YKP', 2.2) +
            ', low_speed_yaw_floor=' + V(this, 'YFL', 0.4) + ')\n';
    };

    P.forBlock.yg_diff_set_yaw_turn = function () {
        ensureCar();
        return 'car.set_yaw_turn(turn_kp=' + V(this, 'TKP', 2.0) +
            ', max_turn_rpm=' + V(this, 'MAXR', 100) +
            ', min_turn_rpm=' + V(this, 'MINR', 10) +
            ', turn_tol_deg=' + V(this, 'TOL', 0.7) +
            ', turn_settle_ms=' + V(this, 'SETMS', 150) + ')\n';
    };

    P.forBlock.yg_diff_load_calib = function () {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(this, 'PATH', 'calib_diff.json').trim() || 'calib_diff.json') + ')\n';
    };

    P.forBlock.yg_diff_save_calib = function () {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(this, 'PATH', 'calib_diff.json').trim() || 'calib_diff.json') + ')\n';
    };

    // ③ 第 1 层：纯开环
    P.forBlock.yg_diff_open_drive = function () {
        ensureCar();
        return 'car.open_drive(' + V(this, 'LPCT', 50) + ', ' + V(this, 'RPCT', 50) + ')\n';
    };

    P.forBlock.yg_diff_open_move = function () {
        ensureCar();
        return 'car.open_move(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 50) + ')\n';
    };

    P.forBlock.yg_diff_teleop_pad = function () {
        ensureCar();
        const pad = sanitizeId(F(this, 'PAD', 'pad0'), 'pad0');
        return 'car.teleop_pad(' + pad + ', max_pct=' + V(this, 'MAXP', 60) + ')\n';
    };

    P.forBlock.yg_diff_stop = function () {
        ensureCar();
        return 'car.stop(brake=' + F(this, 'BRK', 'True') + ')\n';
    };

    // ④ 第 2 层：PWM 增强与定距
    P.forBlock.yg_diff_pwm_move = function () {
        ensureCar();
        return 'car.pwm_move(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 50) +
            ', duration_ms=' + V(this, 'MS', 1000) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_diff_pwm_distance = function () {
        ensureCar();
        return 'car.pwm_move_distance(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 50) +
            ', distance_mm=' + V(this, 'DIST', 500) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_diff_pwm_step_heading = function () {
        ensureCar();
        return 'car.pwm_step_heading(' + V(this, 'PCT', 45) + ', target_yaw=' + V(this, 'YAW', 0) + ')\n';
    };

    P.forBlock.yg_diff_pwm_turn = function () {
        ensureCar();
        return 'car.pwm_turn(' + pyStr(F(this, 'MODE', 'rel')) + ', ' + V(this, 'ANG', 90) +
            ', max_pct=' + V(this, 'MAXP', 45) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ 第 3 层：RPM 速度闭环
    P.forBlock.yg_diff_rpm_move = function () {
        ensureCar();
        return 'car.rpm_move(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'RPM', 120) +
            ', duration_ms=' + V(this, 'MS', 1500) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_diff_rpm_distance = function () {
        ensureCar();
        return 'car.rpm_move_distance(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'RPM', 100) +
            ', distance_mm=' + V(this, 'DIST', 500) +
            ', lock_yaw=' + F(this, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_diff_rpm_turn = function () {
        ensureCar();
        return 'car.rpm_turn(' + pyStr(F(this, 'MODE', 'rel')) + ', ' + V(this, 'ANG', 90) +
            ', max_rpm=' + V(this, 'MAXR', 100) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 校准与单轮测试
    P.forBlock.yg_diff_calib_ff = function () {
        ensureCar();
        return 'car.calib_rpm_ff(stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_diff_verify_ppr = function () {
        ensureCar();
        return ['car.verify_ppr(' + pyStr(F(this, 'SIDE', 'L')) + ', window_ms=int(' + V(this, 'SEC', 10) + ' * 1000))', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_diff_test_wheel_open = function () {
        ensureCar();
        return 'car.test_wheel_open(' + pyStr(F(this, 'SIDE', 'L')) + ', ' + V(this, 'PCT', 40) + ')\n';
    };

    P.forBlock.yg_diff_test_wheel_rpm = function () {
        ensureCar();
        return 'car.test_wheel_rpm(' + pyStr(F(this, 'SIDE', 'L')) + ', ' + V(this, 'RPM', 100) +
            ', duration_ms=' + V(this, 'MS', 1500) + ')\n';
    };

    P.forBlock.yg_diff_get_encoder = function () {
        ensureCar();
        return ['car.get_encoder(' + pyStr(F(this, 'SIDE', 'L')) + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_diff_clear_encoder = function () {
        ensureCar();
        const s = F(this, 'SIDE', 'ALL');
        if (s === 'ALL') return 'car.clear_encoder()\n';
        return 'car.clear_encoder(' + pyStr(s) + ')\n';
    };
})();
