/**
 * 自动生成 Mixly 模块代码生成：yugege-maze-v2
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
        gen.definitions_.imp_yg_maze = 'from yg_maze.maze_car import MazeCar';
        gen.definitions_.decl_yg_maze = "car = MazeCar('maze')";
    };

    // ① 履带引脚与 IMU 绑定
    gen.forBlock['yg_maze_init_track'] = function (block) {
        ensureCar();
        return 'car.init_track(' + pyStr(F(block, 'SIDE', 'L')) +
            ', in1=' + V(block, 'IN1', 15) +
            ', in2=' + V(block, 'IN2', 16) +
            ', motor_dir=' + F(block, 'DIR', '1') +
            ', decay=' + pyStr(F(block, 'DECAY', 'slow')) + ')\n';
    };

    gen.forBlock['yg_maze_bind_imu'] = function (block) {
        ensureCar();
        const imu = sanitizeId(F(block, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    gen.forBlock['yg_maze_deinit'] = function (block) {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 六组系数配置与存取
    gen.forBlock['yg_maze_init_default_params'] = function (block) {
        ensureCar();
        return 'car.set_straight_comp(min_straight_l=38.0, min_straight_r=34.0, scale_straight_l=1.0, scale_straight_r=0.92, straight_base_pct=60.0, straight_ramp_pct_s=120.0)\n' +
            'car.set_heading_pid(heading_kp=2.0, heading_ki=0.4, heading_kd=0.05, heading_i_clamp=15.0, heading_max_corr=30.0)\n' +
            'car.set_turn_comp(min_turn_l=45.0, min_turn_r=45.0, scale_turn_l=1.0, scale_turn_r=0.93, turn_max_pct=68.0, turn_ramp_pct_s=180.0)\n' +
            'car.set_turn_pd(turn_kp=2.3, turn_kd=0.12, turn_tol_deg=1.0, turn_settle_ms=150, turn_timeout_ms=4500)\n' +
            'car.set_antistall_cfg(stall_gz_thresh_dps=5.0, stall_recover_gz_dps=10.0, stall_trigger_ms=80, stall_boost_step_pct=4.0, stall_boost_interval_ms=50, stall_boost_max_pct=22.0)\n' +
            'car.set_tof_stop_cfg(stop_mm=21, decel_start_mm=140, cruise_pct=60.0, consecutive_hits=2, min_clear_mm=18, backoff_target_mm=20, backoff_pct=44.0)\n';
    };

    gen.forBlock['yg_maze_set_straight_comp'] = function (block) {
        ensureCar();
        return 'car.set_straight_comp(min_straight_l=' + V(block, 'MINL', 38) +
            ', min_straight_r=' + V(block, 'MINR', 34) +
            ', scale_straight_l=' + V(block, 'SCLL', 1.0) +
            ', scale_straight_r=' + V(block, 'SCLR', 0.92) +
            ', straight_base_pct=' + V(block, 'BASE', 60) +
            ', straight_ramp_pct_s=' + V(block, 'RAMP', 120) + ')\n';
    };

    gen.forBlock['yg_maze_set_heading_pid'] = function (block) {
        ensureCar();
        return 'car.set_heading_pid(heading_kp=' + V(block, 'KP', 2.0) +
            ', heading_ki=' + V(block, 'KI', 0.4) +
            ', heading_kd=' + V(block, 'KD', 0.05) +
            ', heading_i_clamp=' + V(block, 'ICLP', 15) +
            ', heading_max_corr=' + V(block, 'MCLR', 30) + ')\n';
    };

    gen.forBlock['yg_maze_set_turn_comp'] = function (block) {
        ensureCar();
        return 'car.set_turn_comp(min_turn_l=' + V(block, 'MINL', 45) +
            ', min_turn_r=' + V(block, 'MINR', 45) +
            ', scale_turn_l=' + V(block, 'SCLL', 1.0) +
            ', scale_turn_r=' + V(block, 'SCLR', 0.93) +
            ', turn_max_pct=' + V(block, 'MAXP', 68) +
            ', turn_ramp_pct_s=' + V(block, 'RAMP', 180) + ')\n';
    };

    gen.forBlock['yg_maze_set_turn_pd'] = function (block) {
        ensureCar();
        return 'car.set_turn_pd(turn_kp=' + V(block, 'KP', 2.3) +
            ', turn_kd=' + V(block, 'KD', 0.12) +
            ', turn_tol_deg=' + V(block, 'TOL', 1.0) +
            ', turn_settle_ms=' + V(block, 'SETMS', 150) +
            ', turn_timeout_ms=' + V(block, 'TMO', 4500) + ')\n';
    };

    gen.forBlock['yg_maze_set_antistall'] = function (block) {
        ensureCar();
        return 'car.set_antistall_cfg(stall_gz_thresh_dps=' + V(block, 'GZTH', 5.0) +
            ', stall_recover_gz_dps=' + V(block, 'GZRC', 10.0) +
            ', stall_trigger_ms=' + V(block, 'TRMS', 80) +
            ', stall_boost_step_pct=' + V(block, 'STEP', 4.0) +
            ', stall_boost_interval_ms=' + V(block, 'INTV', 50) +
            ', stall_boost_max_pct=' + V(block, 'MAXB', 22.0) + ')\n';
    };

    gen.forBlock['yg_maze_set_tof_stop'] = function (block) {
        ensureCar();
        return 'car.set_tof_stop_cfg(stop_mm=' + V(block, 'STPMM', 21) +
            ', decel_start_mm=' + V(block, 'DECMM', 140) +
            ', cruise_pct=' + V(block, 'CRSP', 60) +
            ', consecutive_hits=' + V(block, 'HITS', 2) +
            ', min_clear_mm=' + V(block, 'CLRMM', 18) +
            ', backoff_target_mm=' + V(block, 'BKMM', 20) +
            ', backoff_pct=' + V(block, 'BKP', 44) + ')\n';
    };

    gen.forBlock['yg_maze_load_calib'] = function (block) {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(block, 'PATH', 'calib_maze.json').trim() || 'calib_maze.json') + ')\n';
    };

    gen.forBlock['yg_maze_save_calib'] = function (block) {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(block, 'PATH', 'calib_maze.json').trim() || 'calib_maze.json') + ')\n';
    };

    // ③ 第 1 层：纯开环与单步
    gen.forBlock['yg_maze_open_drive'] = function (block) {
        ensureCar();
        return 'car.open_drive(' + V(block, 'LPCT', 50) + ', ' + V(block, 'RPCT', 50) + ')\n';
    };

    gen.forBlock['yg_maze_open_move'] = function (block) {
        ensureCar();
        return 'car.open_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) + ')\n';
    };

    gen.forBlock['yg_maze_step_heading'] = function (block) {
        ensureCar();
        return 'car.step_heading(' + V(block, 'PCT', 60) + ', target_yaw=' + V(block, 'YAW', 0) + ')\n';
    };

    gen.forBlock['yg_maze_reset_heading_i'] = function (block) {
        ensureCar();
        return 'car.reset_heading_integral()\n';
    };

    gen.forBlock['yg_maze_drive_heading_time'] = function (block) {
        ensureCar();
        return 'car.drive_heading_time(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 60) +
            ', duration_ms=' + V(block, 'MS', 1000) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_stop'] = function (block) {
        ensureCar();
        return 'car.stop(brake=' + F(block, 'BRK', 'True') + ')\n';
    };

    // ④ 连续展开角防卡死转向
    gen.forBlock['yg_maze_turn'] = function (block) {
        ensureCar();
        return 'car.turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_pct=' + V(block, 'MAXP', 68) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_snap_cardinal'] = function (block) {
        ensureCar();
        return 'car.snap_cardinal(max_pct=' + V(block, 'MAXP', 68) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ TOF 减速前停与避让
    gen.forBlock['yg_maze_drive_until_tof'] = function (block) {
        ensureCar();
        const tof = sanitizeId(F(block, 'TOF', 'tof_front'), 'tof_front');
        return 'car.drive_until_tof(' + tof +
            ', pct=' + V(block, 'PCT', 60) +
            ', stop_mm=' + V(block, 'STPMM', 21) +
            ', decel_start_mm=' + V(block, 'DECMM', 140) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_ensure_clearance'] = function (block) {
        ensureCar();
        const tof = sanitizeId(F(block, 'TOF', 'tof_front'), 'tof_front');
        return 'car.ensure_turn_clearance(' + tof +
            ', min_clear_mm=' + V(block, 'CLRMM', 18) +
            ', backoff_target_mm=' + V(block, 'BKMM', 20) +
            ', backoff_pct=' + V(block, 'BKP', 44) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 死区扫频与单履带测试
    gen.forBlock['yg_maze_scan_deadzone'] = function (block) {
        ensureCar();
        return 'car.scan_deadzone(mode=' + pyStr(F(block, 'MODE', 'straight')) +
            ', start_pct=' + V(block, 'START', 20) +
            ', step_pct=' + V(block, 'STEP', 5) +
            ', max_pct=' + V(block, 'MAXP', 70) +
            ', apply_config=' + F(block, 'APPLY', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_test_track_open'] = function (block) {
        ensureCar();
        return 'car.test_track_open(' + pyStr(F(block, 'SIDE', 'L')) + ', ' + V(block, 'PCT', 40) + ')\n';
    };
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens["yugege-maze-v2"] = 24;
})(window);
