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
                const thirdPartyLib = pathTool.join(Env.boardDirPath, 'libraries/ThirdParty/yugege_maze/lib');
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
        P.definitions_.imp_yg_maze = 'from yg_maze.maze_car import MazeCar';
        P.definitions_.decl_yg_maze = "car = MazeCar('maze')";
    };

    // ① 履带引脚与 IMU 绑定
    P.forBlock.yg_maze_init_track = function () {
        ensureCar();
        return 'car.init_track(' + pyStr(F(this, 'SIDE', 'L')) +
            ', in1=' + V(this, 'IN1', 15) +
            ', in2=' + V(this, 'IN2', 16) +
            ', motor_dir=' + F(this, 'DIR', '1') +
            ', decay=' + pyStr(F(this, 'DECAY', 'slow')) + ')\n';
    };

    P.forBlock.yg_maze_bind_imu = function () {
        ensureCar();
        const imu = sanitizeId(F(this, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    P.forBlock.yg_maze_deinit = function () {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 六组系数配置与存取
    P.forBlock.yg_maze_init_default_params = function () {
        ensureCar();
        return 'car.set_straight_comp(min_straight_l=38.0, min_straight_r=34.0, scale_straight_l=1.0, scale_straight_r=0.92, straight_base_pct=60.0, straight_ramp_pct_s=120.0)\n' +
            'car.set_heading_pid(heading_kp=2.0, heading_ki=0.4, heading_kd=0.05, heading_i_clamp=15.0, heading_max_corr=30.0)\n' +
            'car.set_turn_comp(min_turn_l=45.0, min_turn_r=45.0, scale_turn_l=1.0, scale_turn_r=0.93, turn_max_pct=68.0, turn_ramp_pct_s=180.0)\n' +
            'car.set_turn_pd(turn_kp=2.3, turn_kd=0.12, turn_tol_deg=1.0, turn_settle_ms=150, turn_timeout_ms=4500)\n' +
            'car.set_antistall_cfg(stall_gz_thresh_dps=5.0, stall_recover_gz_dps=10.0, stall_trigger_ms=80, stall_boost_step_pct=4.0, stall_boost_interval_ms=50, stall_boost_max_pct=22.0)\n' +
            'car.set_tof_stop_cfg(stop_mm=21, decel_start_mm=140, cruise_pct=60.0, consecutive_hits=2, min_clear_mm=18, backoff_target_mm=20, backoff_pct=44.0)\n';
    };

    P.forBlock.yg_maze_set_straight_comp = function () {
        ensureCar();
        return 'car.set_straight_comp(min_straight_l=' + V(this, 'MINL', 38) +
            ', min_straight_r=' + V(this, 'MINR', 34) +
            ', scale_straight_l=' + V(this, 'SCLL', 1.0) +
            ', scale_straight_r=' + V(this, 'SCLR', 0.92) +
            ', straight_base_pct=' + V(this, 'BASE', 60) +
            ', straight_ramp_pct_s=' + V(this, 'RAMP', 120) + ')\n';
    };

    P.forBlock.yg_maze_set_heading_pid = function () {
        ensureCar();
        return 'car.set_heading_pid(heading_kp=' + V(this, 'KP', 2.0) +
            ', heading_ki=' + V(this, 'KI', 0.4) +
            ', heading_kd=' + V(this, 'KD', 0.05) +
            ', heading_i_clamp=' + V(this, 'ICLP', 15) +
            ', heading_max_corr=' + V(this, 'MCLR', 30) + ')\n';
    };

    P.forBlock.yg_maze_set_turn_comp = function () {
        ensureCar();
        return 'car.set_turn_comp(min_turn_l=' + V(this, 'MINL', 45) +
            ', min_turn_r=' + V(this, 'MINR', 45) +
            ', scale_turn_l=' + V(this, 'SCLL', 1.0) +
            ', scale_turn_r=' + V(this, 'SCLR', 0.93) +
            ', turn_max_pct=' + V(this, 'MAXP', 68) +
            ', turn_ramp_pct_s=' + V(this, 'RAMP', 180) + ')\n';
    };

    P.forBlock.yg_maze_set_turn_pd = function () {
        ensureCar();
        return 'car.set_turn_pd(turn_kp=' + V(this, 'KP', 2.3) +
            ', turn_kd=' + V(this, 'KD', 0.12) +
            ', turn_tol_deg=' + V(this, 'TOL', 1.0) +
            ', turn_settle_ms=' + V(this, 'SETMS', 150) +
            ', turn_timeout_ms=' + V(this, 'TMO', 4500) + ')\n';
    };

    P.forBlock.yg_maze_set_antistall = function () {
        ensureCar();
        return 'car.set_antistall_cfg(stall_gz_thresh_dps=' + V(this, 'GZTH', 5.0) +
            ', stall_recover_gz_dps=' + V(this, 'GZRC', 10.0) +
            ', stall_trigger_ms=' + V(this, 'TRMS', 80) +
            ', stall_boost_step_pct=' + V(this, 'STEP', 4.0) +
            ', stall_boost_interval_ms=' + V(this, 'INTV', 50) +
            ', stall_boost_max_pct=' + V(this, 'MAXB', 22.0) + ')\n';
    };

    P.forBlock.yg_maze_set_tof_stop = function () {
        ensureCar();
        return 'car.set_tof_stop_cfg(stop_mm=' + V(this, 'STPMM', 21) +
            ', decel_start_mm=' + V(this, 'DECMM', 140) +
            ', cruise_pct=' + V(this, 'CRSP', 60) +
            ', consecutive_hits=' + V(this, 'HITS', 2) +
            ', min_clear_mm=' + V(this, 'CLRMM', 18) +
            ', backoff_target_mm=' + V(this, 'BKMM', 20) +
            ', backoff_pct=' + V(this, 'BKP', 44) + ')\n';
    };

    P.forBlock.yg_maze_load_calib = function () {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(this, 'PATH', 'calib_maze.json').trim() || 'calib_maze.json') + ')\n';
    };

    P.forBlock.yg_maze_save_calib = function () {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(this, 'PATH', 'calib_maze.json').trim() || 'calib_maze.json') + ')\n';
    };

    // ③ 第 1 层：纯开环与单步
    P.forBlock.yg_maze_open_drive = function () {
        ensureCar();
        return 'car.open_drive(' + V(this, 'LPCT', 50) + ', ' + V(this, 'RPCT', 50) + ')\n';
    };

    P.forBlock.yg_maze_open_move = function () {
        ensureCar();
        return 'car.open_move(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 50) + ')\n';
    };

    P.forBlock.yg_maze_step_heading = function () {
        ensureCar();
        return 'car.step_heading(' + V(this, 'PCT', 60) + ', target_yaw=' + V(this, 'YAW', 0) + ')\n';
    };

    P.forBlock.yg_maze_reset_heading_i = function () {
        ensureCar();
        return 'car.reset_heading_integral()\n';
    };

    P.forBlock.yg_maze_drive_heading_time = function () {
        ensureCar();
        return 'car.drive_heading_time(' + pyStr(F(this, 'DIR', 'fwd')) + ', ' + V(this, 'PCT', 60) +
            ', duration_ms=' + V(this, 'MS', 1000) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_maze_stop = function () {
        ensureCar();
        return 'car.stop(brake=' + F(this, 'BRK', 'True') + ')\n';
    };

    // ④ 连续展开角防卡死转向
    P.forBlock.yg_maze_turn = function () {
        ensureCar();
        return 'car.turn(' + pyStr(F(this, 'MODE', 'rel')) + ', ' + V(this, 'ANG', 90) +
            ', max_pct=' + V(this, 'MAXP', 68) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_maze_snap_cardinal = function () {
        ensureCar();
        return 'car.snap_cardinal(max_pct=' + V(this, 'MAXP', 68) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ TOF 减速前停与避让
    P.forBlock.yg_maze_drive_until_tof = function () {
        ensureCar();
        const tof = sanitizeId(F(this, 'TOF', 'tof_front'), 'tof_front');
        return 'car.drive_until_tof(' + tof +
            ', pct=' + V(this, 'PCT', 60) +
            ', stop_mm=' + V(this, 'STPMM', 21) +
            ', decel_start_mm=' + V(this, 'DECMM', 140) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_maze_ensure_clearance = function () {
        ensureCar();
        const tof = sanitizeId(F(this, 'TOF', 'tof_front'), 'tof_front');
        return 'car.ensure_turn_clearance(' + tof +
            ', min_clear_mm=' + V(this, 'CLRMM', 18) +
            ', backoff_target_mm=' + V(this, 'BKMM', 20) +
            ', backoff_pct=' + V(this, 'BKP', 44) +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 死区扫频与单履带测试
    P.forBlock.yg_maze_scan_deadzone = function () {
        ensureCar();
        return 'car.scan_deadzone(mode=' + pyStr(F(this, 'MODE', 'straight')) +
            ', start_pct=' + V(this, 'START', 20) +
            ', step_pct=' + V(this, 'STEP', 5) +
            ', max_pct=' + V(this, 'MAXP', 70) +
            ', apply_config=' + F(this, 'APPLY', 'True') +
            ', stop_key=' + stopArg(F(this, 'STOP', 'NONE')) + ')\n';
    };

    P.forBlock.yg_maze_test_track_open = function () {
        ensureCar();
        return 'car.test_track_open(' + pyStr(F(this, 'SIDE', 'L')) + ', ' + V(this, 'PCT', 40) + ')\n';
    };
})();
