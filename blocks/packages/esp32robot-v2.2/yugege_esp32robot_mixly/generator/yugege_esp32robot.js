/**
 * ESP32S3Robot MicroPython 代码生成器 (全新 7 大分类编排版)
 * 宇哥哥机器人 (YugegeRobot) 核心图形化驱动生成器
 */
(() => {
    'use strict';

    goog.require('Blockly.Python');
    if (typeof goog !== 'undefined' && goog.require) {
        try { goog.require('path'); } catch (e) {}
    }

    // 自动将本第三方库的 lib 目录注册进 Mixly 上传依赖搜索路径 (兼容任意 Mixly 3.0 安装环境)
    try {
        const SELECTED_BOARD = window.Mixly?.Config?.SELECTED_BOARD;
        const Env = window.Mixly?.Env;
        if (SELECTED_BOARD?.upload && Array.isArray(SELECTED_BOARD.upload.libPath) && Env?.boardDirPath) {
            const pathTool = (typeof path !== 'undefined') ? path : (typeof require !== 'undefined' ? require('path') : null);
            if (pathTool) {
                const thirdPartyLib = pathTool.join(Env.boardDirPath, 'libraries/ThirdParty/yugege_esp32robot_mixly/lib');
                if (!SELECTED_BOARD.upload.libPath.includes(thirdPartyLib)) {
                    SELECTED_BOARD.upload.libPath.unshift(thirdPartyLib);
                }
            }
        }
    } catch (e) {
        console.warn('[yugege_esp32robot] Auto-register libPath notice:', e);
    }

    const P = Blockly.Python;

    // ------------------------- 基础辅助工具 -------------------------
    const V = function (block, name, def) {
        let code = P.valueToCode(block, name, P.ORDER_ATOMIC);
        if (!code) code = String(def === undefined ? 0 : def);
        return code;
    };
    const F = function (block, name, def) {
        let val = block.getFieldValue(name);
        if (val === null || val === undefined) val = String(def === undefined ? '' : def);
        return val;
    };
    const B = function (block, name) {
        const v = String(block.getFieldValue(name));
        return (v === 'TRUE' || v === 'true' || v === '1') ? 'True' : 'False';
    };
    const imp = function () {
        P.definitions_['import_esp32s3robot'] = 'from yugege_robot import YugegeRobot';
        P.definitions_['init_esp32s3robot'] = 'robot = YugegeRobot()';
    };
    const impTime = function () {
        P.definitions_['import_time'] = 'import time';
    };
    const bleImp = function () {
        imp();
        P.definitions_['import_codex_pad'] = 'import codex_pad_ble';
        P.definitions_['init_codex_pad'] = 'ble = codex_pad_ble.CodexPadBLE()';
    };
    const initSetup = function (key, code) {
        imp();
        P.setups_['setup_esp32s3robot_' + key] = code;
        return '';
    };
    const call = function (method, args) {
        imp();
        return 'robot.' + method + '(' + args.join(', ') + ')\n';
    };
    const value = function (method, args) {
        imp();
        return ['robot.' + method + '(' + args.join(', ') + ')', P.ORDER_ATOMIC];
    };
    const branchOf = function (block, name) {
        const code = P.statementToCode(block, name);
        return code && code.trim() ? code : P.INDENT + 'pass\n';
    };

    // =========================================================================
    // ⚙️ 分类 1：系统与板载交互 (SYSTEM & INTERACTION)
    // =========================================================================

    P.forBlock.esp32s3robot_install_drivers = function () {
        imp();
        P.definitions_['import_all_drivers'] = 
            'import yugege_robot\n' +
            'import chassis\n' +
            'import oled_mixin\n' +
            'import carui\n' +
            'import ui\n' +
            'import mpu6050\n' +
            'import color_mixin\n' +
            'import color_sensor\n' +
            'import motor_mixin\n' +
            'import espnow_mixin\n' +
            'import rtos_mixin\n' +
            'import peripherals\n' +
            'import config\n' +
            'import line\n' +
            'import _utils\n' +
            'import codex_pad_ble\n' +
            'import tof050c\n' +
            'import vl6180x\n' +
            'import tof_mixin\n' +
            'import ws2812b\n' +
            'import ring_mixin\n' +
            'import gyro_calib\n' +
            'import maze_car';
        return '# 【首次使用】一键固化全部底层驱动与出厂标定到开发板\n' +
            'try:\n' +
            '    import uos\n' +
            '    if "calib.json" not in uos.listdir():\n' +
            '        robot.configure_mecanum_calib(save=True)\n' +
            '    if "calib_diff.json" not in uos.listdir():\n' +
            '        robot.configure_diff_calib(save=True)\n' +
            '    if "calib_skid.json" not in uos.listdir():\n' +
            '        robot.configure_skid_calib(save=True)\n' +
            '    if "maze_calib.json" not in uos.listdir():\n' +
            '        robot.configure_maze_calib(save=True)\n' +
            '    if "color_calib.json" not in uos.listdir():\n' +
            '        robot.setColorWhiteBalance(1.65, 1.0, 1.35, save=True)\n' +
            'except Exception:\n' +
            '    pass\n' +
            'print("🚀 宇哥哥 ESP32-S3 全部核心驱动与出厂标定已固化就绪！")\n';
    };

    P.forBlock.esp32s3robot_init = function () {
        const chassis_type = F(this, 'CHASSIS_TYPE', 'mecanum');
        const driver_chip = F(this, 'DRIVER_CHIP', 'at8236');
        const i2c_id = F(this, 'I2C_ID', '0');
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        return initSetup('init',
            "robot.init(chassis_type='" + chassis_type + "', driver_chip='" + driver_chip +
            "', i2c_id=" + i2c_id + ", sda=" + sda + ", scl=" + scl + ")\n");
    };

    P.forBlock.esp32s3robot_config_chassis_geometry = function () {
        const chassis_type = F(this, 'CHASSIS_TYPE', 'current');
        const circ = V(this, 'CIRC', 300);
        const track = V(this, 'TRACK', 160);
        const base = V(this, 'BASE', 144.5);
        const tpr = V(this, 'TPR', 680);
        return call('configChassisGeometry', [
            'wheel_circumference=' + circ,
            'wheel_track=' + track,
            'wheel_base=' + base,
            'ticks_per_rev=' + tpr,
            "chassis_type='" + chassis_type + "'"
        ]);
    };

    P.forBlock.esp32s3robot_config_diff_wiring = function () {
        const lm = F(this, 'LEFT_MOTOR', '2');
        const rm = F(this, 'RIGHT_MOTOR', '1');
        return call('configDiffWiring', ['left_motor=' + lm, 'right_motor=' + rm]);
    };

    P.forBlock.esp32s3robot_config_4wd_wiring = function () {
        const lf = F(this, 'LF', '3');
        const rf = F(this, 'RF', '4');
        const lr = F(this, 'LR', '2');
        const rr = F(this, 'RR', '1');
        return call('config4wdWiring', ['lf=' + lf, 'rf=' + rf, 'lr=' + lr, 'rr=' + rr]);
    };

    P.forBlock.esp32s3robot_config_drv8837_pins = function () {
        const l1 = V(this, 'L_IN1', 5);
        const l2 = V(this, 'L_IN2', 6);
        const r1 = V(this, 'R_IN1', 16);
        const r2 = V(this, 'R_IN2', 17);
        const ld = F(this, 'L_DIR', '-1');
        const rd = F(this, 'R_DIR', '1');
        const decay = F(this, 'DECAY', 'True');
        return call('configDrv8837Pins', [
            'left_in1=' + l1, 'left_in2=' + l2,
            'right_in1=' + r1, 'right_in2=' + r2,
            'left_dir=' + ld, 'right_dir=' + rd,
            'slow_decay=' + decay
        ]);
    };

    P.forBlock.esp32s3robot_config_2wd_dirs = function () {
        const ld = F(this, 'L_DIR', '-1');
        const le = F(this, 'L_ENC', '-1');
        const rd = F(this, 'R_DIR', '1');
        const re = F(this, 'R_ENC', '-1');
        return call('configDiffMotorDirs', [
            'left_dir=' + ld, 'right_dir=' + rd,
            'left_enc_inv=' + le, 'right_enc_inv=' + re
        ]);
    };

    P.forBlock.esp32s3robot_config_4wd_dirs = function () {
        const m1d = F(this, 'M1_DIR', '1');
        const m1e = F(this, 'M1_ENC', '1');
        const m2d = F(this, 'M2_DIR', '-1');
        const m2e = F(this, 'M2_ENC', '1');
        const m3d = F(this, 'M3_DIR', '-1');
        const m3e = F(this, 'M3_ENC', '1');
        const m4d = F(this, 'M4_DIR', '1');
        const m4e = F(this, 'M4_ENC', '1');
        return call('configAllMotorDirs', [
            m1d, m2d, m3d, m4d,
            'e1_inv=' + m1e, 'e2_inv=' + m2e, 'e3_inv=' + m3e, 'e4_inv=' + m4e
        ]);
    };

    P.forBlock.esp32s3robot_set_smooth_drive = function () {
        const en = F(this, 'ENABLE', 'True');
        const accel = V(this, 'ACCEL', 25);
        return call('set_smooth_drive', [en, 'accel=' + accel]);
    };

    P.forBlock.esp32s3robot_emergency_stop = function () {
        return call('emergency_stop', []);
    };

    P.forBlock.esp32s3robot_config_motor_pins = function () {
        const m = F(this, 'MOTOR', '1');
        const in1 = V(this, 'IN1', 10);
        const in2 = V(this, 'IN2', 11);
        const enc_a = V(this, 'ENC_A', 12);
        const enc_b = V(this, 'ENC_B', 13);
        const inv = F(this, 'INVERT', 'False');
        const enc_inv = F(this, 'ENC_INVERT', 'False');
        return call('config_motor_pins', [
            m, in1, in2, enc_a, enc_b,
            'invert=' + inv,
            'enc_invert=' + (enc_inv === 'True' ? '-1' : '1')
        ]);
    };

    P.forBlock.esp32s3robot_calib_mecanum_json = function () {
        const circ = V(this, 'CIRC', 154);
        const track = V(this, 'TRACK', 174);
        const base = V(this, 'BASE', 144.5);
        const tpr = V(this, 'TPR', 1060.8);
        const sm = V(this, 'STRAFE_M', 1.156);
        const min_run = V(this, 'MIN_RUN', 90);
        const gs = V(this, 'GYRO_SCALE', 0.998);
        const save = F(this, 'SAVE', 'True');
        return call('configure_mecanum_calib', [
            'wheel_circ=' + circ, 'wheel_track=' + track, 'wheel_base=' + base,
            'ticks_per_rev=' + tpr, 'strafe_scale_m=' + sm, 'min_run=' + min_run,
            'gyro_scale=' + gs, 'save=' + save
        ]);
    };

    P.forBlock.esp32s3robot_calib_diff_json = function () {
        const circ = V(this, 'CIRC', 300);
        const track = V(this, 'TRACK', 160);
        const tpr = V(this, 'TPR', 680);
        const min_run = V(this, 'MIN_RUN', 90);
        const gs = V(this, 'GYRO_SCALE', 1.0091);
        const ud = F(this, 'UPSIDE_DOWN', 'True');
        const save = F(this, 'SAVE', 'True');
        return call('configure_diff_calib', [
            'wheel_circ=' + circ, 'wheel_track=' + track, 'ticks_per_rev=' + tpr,
            'min_run=' + min_run, 'gyro_scale=' + gs, 'mpu_upside_down=' + ud, 'save=' + save
        ]);
    };

    P.forBlock.esp32s3robot_calib_skid_json = function () {
        const circ = V(this, 'CIRC', 154);
        const track = V(this, 'TRACK', 174);
        const base = V(this, 'BASE', 144.5);
        const tpr = V(this, 'TPR', 1060.8);
        const min_run = V(this, 'MIN_RUN', 160);
        const gs = V(this, 'GYRO_SCALE', 1.0);
        const ud = F(this, 'UPSIDE_DOWN', 'False');
        const save = F(this, 'SAVE', 'True');
        return call('configure_skid_calib', [
            'wheel_circ=' + circ, 'wheel_track=' + track, 'wheel_base=' + base,
            'ticks_per_rev=' + tpr, 'min_run=' + min_run, 'gyro_scale=' + gs,
            'mpu_upside_down=' + ud, 'save=' + save
        ]);
    };

    P.forBlock.esp32s3robot_calib_maze_json = function () {
        const circ = V(this, 'CIRC', 200);
        const track = V(this, 'TRACK', 120);
        const ld = F(this, 'L_DIR', '-1');
        const rd = F(this, 'R_DIR', '1');
        const gs = V(this, 'GYRO_SCALE', 1.0);
        const ud = F(this, 'UPSIDE_DOWN', 'False');
        const save = F(this, 'SAVE', 'True');
        return call('configure_maze_calib', [
            'wheel_circ=' + circ, 'wheel_track=' + track, 'left_dir=' + ld,
            'right_dir=' + rd, 'gyro_scale=' + gs, 'mpu_upside_down=' + ud, 'save=' + save
        ]);
    };

    P.forBlock.esp32s3robot_calib_color_json = function () {
        const kr = V(this, 'KR', 1.65);
        const kg = V(this, 'KG', 1.0);
        const kb = V(this, 'KB', 1.35);
        const save = F(this, 'SAVE', 'True');
        return call('setColorWhiteBalance', [kr, kg, kb, 'save=' + save]);
    };

    P.forBlock.esp32s3robot_load_calib_file = function () {
        const file = F(this, 'FILE', 'current');
        if (file === 'current') {
            return call('load_calibration', []);
        }
        return call('load_calibration', ["'" + file + "'"]);
    };

    P.forBlock.esp32s3robot_save_calib_file = function () {
        const file = F(this, 'FILE', 'current');
        if (file === 'current') {
            return call('save_calibration', []);
        }
        return call('save_calibration', ["'" + file + "'"]);
    };

    P.forBlock.esp32s3robot_config_keys = function () {
        const preset = F(this, 'PRESET', 'maze');
        return call('configKeys', ["preset='" + preset + "'"]);
    };

    P.forBlock.esp32s3robot_key_is_event = function () {
        const key = F(this, 'KEY', '1');
        const evt = F(this, 'EVENT', 'single');
        return value('key_poll_event', [key, "'" + evt + "'"]);
    };

    P.forBlock.esp32s3robot_key_pressed = function () {
        const key = F(this, 'KEY', '1');
        return value('key_is_pressed', [key]);
    };

    P.forBlock.esp32s3robot_any_key_pressed = function () {
        return value('any_key_pressed', []);
    };

    P.forBlock.esp32s3robot_wait_key_press = function () {
        const key = F(this, 'KEY', '1');
        return call('wait_press', [key]);
    };

    P.forBlock.esp32s3robot_rgb_preset = function () {
        const color = F(this, 'COLOR', 'red');
        return call('set_preset', ["'" + color + "'"]);
    };

    P.forBlock.esp32s3robot_set_rgb_color = function () {
        const r = V(this, 'R', 255);
        const g = V(this, 'G', 0);
        const b = V(this, 'B', 0);
        const br = V(this, 'BRIGHTNESS', 20);
        return call('set_rgb_color', [r, g, b, br]);
    };

    P.forBlock.esp32s3robot_rgb_celebrate = function () {
        return call('rgb_celebrate', []);
    };

    P.forBlock.esp32s3robot_play_preset_tone = function () {
        const tone = F(this, 'TONE', 'success');
        return call('play_preset_tone', ["'" + tone + "'"]);
    };

    P.forBlock.esp32s3robot_play_tone = function () {
        const freq = V(this, 'FREQ', 1000);
        const duration = V(this, 'DURATION', 100);
        const count = V(this, 'COUNT', 1);
        const interval = V(this, 'INTERVAL', 50);
        return call('playTone', [freq, duration, count, interval]);
    };

    P.forBlock.esp32s3robot_get_battery_voltage = function () {
        return value('getBatteryVoltage', []);
    };

    P.forBlock.esp32s3robot_enable_battery_guard = function () {
        const v = V(this, 'VOLTAGE', 6.8);
        return call('enable_battery_guard', ['threshold_v=' + v]);
    };

    // =========================================================================
    // 🏎️ 分类 2：双轮差速驱动底盘 (2WD DIFFERENTIAL)
    // =========================================================================

    P.forBlock.esp32s3robot_diff_straight = function () {
        const speed = V(this, 'SPEED', 50);
        return call('diffStraight', [speed]);
    };

    P.forBlock.esp32s3robot_diff_straight_dist = function () {
        const speed = V(this, 'SPEED', 50);
        const dist = V(this, 'DISTANCE', 100);
        const closed = F(this, 'CLOSED', 'True');
        return call('diffStraightDistance', [speed, dist, closed]);
    };

    P.forBlock.esp32s3robot_diff_drive = function () {
        const left = V(this, 'LEFT', 50);
        const right = V(this, 'RIGHT', 50);
        const lock = F(this, 'LOCK', 'False');
        return call('diffDrive', [left, right, lock]);
    };

    P.forBlock.esp32s3robot_diff_spin = function () {
        const speed = V(this, 'SPEED', 30);
        const angle = V(this, 'ANGLE', 90);
        const closed = F(this, 'CLOSED', 'True');
        return call('diffSpin', [angle, speed, closed]);
    };

    P.forBlock.esp32s3robot_diff_spin_continuous = function () {
        const speed = V(this, 'SPEED', 40);
        const dir = F(this, 'DIR', '1');
        return call('diffSpinContinuous', [speed, dir]);
    };

    P.forBlock.esp32s3robot_diff_stop = function () {
        return call('diffStop', []);
    };

    P.forBlock.esp32s3robot_diff_stop_mode = function () {
        const mode = F(this, 'MODE', 'brake');
        return call('setStopMode', ["'" + mode + "'"]);
    };

    P.forBlock.esp32s3robot_diff_drive_heading = function () {
        const spd = V(this, 'SPEED', 50);
        const angle = V(this, 'ANGLE', 0);
        return call('drive_heading', [spd, 'target_deg=' + angle]);
    };

    P.forBlock.esp32s3robot_diff_turn_to = function () {
        const angle = V(this, 'ANGLE', 90);
        const spd = V(this, 'SPEED', 35);
        const tol = V(this, 'TOL', 1.5);
        return call('turn_to', [angle, 'speed_pct=' + spd, 'tol_deg=' + tol]);
    };

    P.forBlock.esp32s3robot_set_deadzone_comp = function () {
        const left = V(this, 'LEFT', 0);
        const right = V(this, 'RIGHT', 0);
        return call('setDeadzoneComp', [left, right]);
    };

    P.forBlock.esp32s3robot_init_chassis = function () {
        const track = V(this, 'TRACK', 160);
        const circ = V(this, 'CIRC', 300);
        return call('configChassisGeometry', ['wheel_circumference=' + circ, 'wheel_track=' + track, "chassis_type='diff'"]);
    };

    // =========================================================================
    // 🚙 分类 3：四轮普通驱动底盘 (4WD SKID-STEER)
    // =========================================================================

    P.forBlock.esp32s3robot_skid_straight = function () {
        const speed = V(this, 'SPEED', 50);
        return call('skidStraight', [speed]);
    };

    P.forBlock.esp32s3robot_skid_straight_dist = function () {
        const speed = V(this, 'SPEED', 50);
        const dist = V(this, 'DISTANCE', 100);
        const closed = F(this, 'CLOSED', 'True');
        return call('skidStraightDistance', [speed, dist, closed]);
    };

    P.forBlock.esp32s3robot_skid_drive = function () {
        const left = V(this, 'LEFT', 50);
        const right = V(this, 'RIGHT', 50);
        const lock = F(this, 'LOCK', 'False');
        return call('skidDrive', [left, right, lock]);
    };

    P.forBlock.esp32s3robot_skid_spin = function () {
        const speed = V(this, 'SPEED', 30);
        const angle = V(this, 'ANGLE', 90);
        const closed = F(this, 'CLOSED', 'True');
        return call('skidSpin', [angle, speed, closed]);
    };

    P.forBlock.esp32s3robot_skid_spin_continuous = function () {
        const speed = V(this, 'SPEED', 40);
        const dir = F(this, 'DIR', '1');
        return call('skidSpinContinuous', [speed, dir]);
    };

    P.forBlock.esp32s3robot_skid_stop = function () {
        return call('skidStop', []);
    };

    // =========================================================================
    // 🚜 分类 4：麦轮全向底盘 (4WD MECANUM)
    // =========================================================================

    P.forBlock.esp32s3robot_mecanum_move = function () {
        const dir = F(this, 'DIR', '前进');
        const speed = V(this, 'SPEED', 50);
        const closed = F(this, 'CLOSED', 'True');
        return call('mecanumMove', ["'" + dir + "'", speed, closed]);
    };

    P.forBlock.esp32s3robot_mecanum_move_dist = function () {
        const dir = F(this, 'DIR', '前进');
        const speed = V(this, 'SPEED', 50);
        const dist = V(this, 'DISTANCE', 100);
        const closed = F(this, 'CLOSED', 'True');
        return call('mecanumMoveDistance', ["'" + dir + "'", speed, dist, closed]);
    };

    P.forBlock.esp32s3robot_mecanum_spin = function () {
        const speed = V(this, 'SPEED', 30);
        const angle = V(this, 'ANGLE', 90);
        const closed = F(this, 'CLOSED', 'True');
        return call('mecanumSpin', [angle, speed, closed]);
    };

    P.forBlock.esp32s3robot_mecanum_spin_continuous = function () {
        const speed = V(this, 'SPEED', 40);
        const dir = F(this, 'DIR', '1');
        return call('mecanumSpinContinuous', [speed, dir]);
    };

    P.forBlock.esp32s3robot_mecanum_vector_move = function () {
        const vy = V(this, 'VY', 0);
        const vx = V(this, 'VX', 0);
        const vw = V(this, 'VW', 0);
        return call('mecanumVectorMove', [vy, vx, vw]);
    };

    P.forBlock.esp32s3robot_mecanum_set_accel = function () {
        const accel = V(this, 'ACCEL', 8);
        return call('setMecanumAccel', [accel]);
    };

    P.forBlock.esp32s3robot_mecanum_all_stop = function () {
        return call('mecanumAllStop', []);
    };

    // =========================================================================
    // 🧭 分类 5：姿态与航向陀螺仪 (MPU6050 ATTITUDE & IMU)
    // =========================================================================

    P.forBlock.esp32s3robot_init_mpu6050 = function () {
        const i2c_id = F(this, 'I2C_ID', '0');
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        return call('initMPU6050', ['sda=' + sda, 'scl=' + scl, 'i2c_id=' + i2c_id]);
    };

    P.forBlock.esp32s3robot_set_gyro_scale = function () {
        const factor = V(this, 'FACTOR', 1.0091);
        const target = F(this, 'SAVE_TARGET', 'none');
        if (target === 'none') {
            return call('setGyroScaleFactor', [factor, 'save=False']);
        }
        if (target === 'current') {
            return call('setGyroScaleFactor', [factor, 'save=True']);
        }
        return call('setGyroScaleFactor', [factor, 'save=True', "calib_file='" + target + "'"]);
    };

    P.forBlock.esp32s3robot_get_gyro_scale = function () {
        return value('getGyroScaleFactor', []);
    };

    P.forBlock.esp32s3robot_calib_gyro_interactive = function () {
        const chassis = F(this, 'CHASSIS', 'current');
        const mode = F(this, 'MODE', 'full');
        const rounds = V(this, 'ROUNDS', 1);
        const i2c_id = F(this, 'I2C_ID', 'auto');
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        const key_mode = F(this, 'KEY_MODE', 'auto');
        const ok_pin = V(this, 'OK_PIN', 35);
        const cancel_pin = V(this, 'CANCEL_PIN', 37);
        const target = F(this, 'TARGET_FILE', 'current');
        const args = [
            "mode='" + mode + "'",
            'rounds=' + rounds,
        ];
        if (chassis !== 'current') {
            args.push("chassis='" + chassis + "'");
        }
        if (i2c_id !== 'auto') {
            args.push('i2c_id=' + i2c_id);
            args.push('sda=' + sda);
            args.push('scl=' + scl);
        }
        if (key_mode === 'custom') {
            args.push('key_ok_pin=' + ok_pin);
            args.push('key_cancel_pin=' + cancel_pin);
        }
        args.push('save=True');
        if (target !== 'current') {
            args.push("calib_file='" + target + "'");
        }
        return call('calibrateGyroScaleInteractive', args);
    };

    P.forBlock.esp32s3robot_calib_gyro_calc = function () {
        const tgt = V(this, 'TARGET', 360);
        const meas = V(this, 'MEASURED', 356.8);
        const target = F(this, 'SAVE_TARGET', 'current');
        if (target === 'none') {
            return call('calibrateGyroScaleFromAngle', [tgt, meas, 'save=False']);
        }
        if (target === 'current') {
            return call('calibrateGyroScaleFromAngle', [tgt, meas, 'save=True']);
        }
        return call('calibrateGyroScaleFromAngle', [tgt, meas, 'save=True', "calib_file='" + target + "'"]);
    };

    P.forBlock.esp32s3robot_get_mpu6050_yaw = function () {
        const fmt = F(this, 'FORMAT', 'raw');
        return value('get_mpu6050_yaw', ["'" + fmt + "'"]);
    };

    P.forBlock.esp32s3robot_reset_yaw = function () {
        const angle = V(this, 'ANGLE', 0);
        return call('resetYaw', [angle]);
    };

    P.forBlock.esp32s3robot_spin_to_angle = function () {
        const angle = V(this, 'ANGLE', 90);
        const spd = V(this, 'SPEED', 40);
        return call('spin_to_angle', [angle, 'speed_pwm=' + spd + ' * 10']);
    };

    P.forBlock.esp32s3robot_drive_straight_heading = function () {
        const spd = V(this, 'SPEED', 40);
        return call('drive_straight_heading', [spd]);
    };

    P.forBlock.esp32s3robot_get_mpu6050_data = function () {
        const t = F(this, 'TYPE', 'getAngleZ');
        return value(t, []);
    };

    P.forBlock.esp32s3robot_calibrate_mpu6050 = function () {
        return call('calibrateMPU6050', []);
    };

    P.forBlock.esp32s3robot_update_mpu6050 = function () {
        return call('updateMPU6050', []);
    };

    P.forBlock.esp32s3robot_is_car_tilted = function () {
        return value('is_car_tilted', []);
    };

    P.forBlock.esp32s3robot_set_mpu6050_upside_down = function () {
        const mode = F(this, 'MODE', 'False');
        return call('setMPU6050UpsideDown', [mode]);
    };

    // =========================================================================
    // 🎨 分类 6：颜色识别传感器 (TCS34725 COLOR SENSOR)
    // =========================================================================

    P.forBlock.esp32s3robot_init_color_sensor = function () {
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        return call('initColorSensor', ['sda=' + sda, 'scl=' + scl]);
    };

    P.forBlock.esp32s3robot_is_color = function () {
        const c = F(this, 'COLOR', '红色');
        return value('is_color', ["'" + c + "'"]);
    };

    P.forBlock.esp32s3robot_get_color_name = function () {
        const lang = F(this, 'LANG', 'cn');
        return value('get_color_name', ["lang='" + lang + "'"]);
    };

    P.forBlock.esp32s3robot_get_color_param = function () {
        const p = F(this, 'PARAM', 'h');
        return value('get_color_param', ["'" + p + "'"]);
    };

    P.forBlock.esp32s3robot_sync_color_to_rgb = function () {
        const br = V(this, 'BRIGHTNESS', 20);
        return call('sync_color_to_rgb', ['brightness=' + br + ' / 100.0']);
    };

    P.forBlock.esp32s3robot_calibrate_color_white = function () {
        return call('calibrate_color_white', []);
    };

    // =========================================================================
    // 📡 分类 7：无线与遥控联动 (WIRELESS & TELEOP)
    // =========================================================================

    P.forBlock.esp32s3robot_teleop_pad_update = function () {
        bleImp();
        imp();
        const chassis = F(this, 'CHASSIS_TYPE', 'mecanum');
        const max_spd = V(this, 'MAX_SPEED', 60);
        return 'robot.teleop_pad_update(ble, "' + chassis + '", ' + max_spd + ')\n';
    };

    P.forBlock.esp32s3robot_ble_stick_init = function () {
        bleImp();
        const mac = V(this, 'MAC', '"16:00:00:00:03:86"');
        return 'print("[BLE] init...")\n' +
            'ble.init()\n' +
            'print("[BLE] connecting:", ' + mac + ')\n' +
            'ble.connect(' + mac + ', 5000)\n' +
            'print("[BLE] connected:", ble.wait_connect(12000))\n';
    };

    P.forBlock.esp32s3robot_ble_stick_connect_by_buttons = function () {
        bleImp();
        return 'print("[BLE] init...")\n' +
            'ble.init()\n' +
            'print("[BLE] scanning by button mask...")\n' +
            "ble.scan_and_connect(['START', 'A'])\n" +
            'print("[BLE] connected:", ble.wait_connect(12000))\n';
    };

    P.forBlock.esp32s3robot_ble_stick_is_connected = function () {
        bleImp();
        return ['ble.is_connected()', P.ORDER_ATOMIC];
    };

    P.forBlock.esp32s3robot_ble_stick_button = function () {
        bleImp();
        const btn = F(this, 'BUTTON', 'A');
        return ['ble.button_state("' + btn + '")', P.ORDER_ATOMIC];
    };

    P.forBlock.esp32s3robot_ble_stick_analog = function () {
        bleImp();
        const axis = F(this, 'AXIS', 'LX');
        return ['ble.axis_value("' + axis + '")', P.ORDER_ATOMIC];
    };

    P.forBlock.esp32s3robot_espnow_init = function () {
        const mac = V(this, 'MAC', '"FF:FF:FF:FF:FF:FF"');
        const ch = V(this, 'CHANNEL', 1);
        return call('espnowInit', [mac, ch]);
    };

    P.forBlock.esp32s3robot_espnow_send_string = function () {
        const data = V(this, 'DATA', '""');
        return call('espnowSend', [data]);
    };

    P.forBlock.esp32s3robot_espnow_available = function () {
        return value('espnowAvailable', []);
    };

    P.forBlock.esp32s3robot_espnow_read = function () {
        return value('espnowGetReceivedData', []);
    };

    P.forBlock.esp32s3robot_espnow_broadcast_master_init = function () {
        const ch = V(this, 'CHANNEL', 6);
        return call('espnowInitBroadcastMaster', [ch]);
    };

    P.forBlock.esp32s3robot_espnow_broadcast_send = function () {
        const data = V(this, 'DATA', '""');
        return call('espnowSendBroadcast', [data]);
    };

    P.forBlock.esp32s3robot_espnow_broadcast_slave_init = function () {
        const ch = V(this, 'CHANNEL', 6);
        return call('espnowInitBroadcastSlave', [ch]);
    };

    // =========================================================================
    // 🔧 分类 8：独立电机与执行机构 (ACTUATOR & FREERTOS)
    // =========================================================================

    P.forBlock.esp32s3robot_motor_run_open = function () {
        const id = F(this, 'id', '1');
        const speed = V(this, 'SPEED', 50);
        return call('motorRunPct', [id, speed]);
    };

    P.forBlock.esp32s3robot_motor_run_pid = function () {
        const id = F(this, 'id', '1');
        const speed = V(this, 'SPEED', 50);
        return call('motorRunSpeedPID', [id, speed]);
    };

    P.forBlock.esp32s3robot_motor_run_dist_open = function () {
        const id = F(this, 'id', '1');
        const speed = V(this, 'SPEED', 50);
        const dist = V(this, 'DISTANCE', 100);
        return call('motorRunDistance', [id, speed, dist]);
    };

    P.forBlock.esp32s3robot_motor_stop_open = function () {
        const id = F(this, 'id', '1');
        return call('motorStop', [id]);
    };

    P.forBlock.esp32s3robot_all_stop_open = function () {
        return call('allStop', []);
    };

    P.forBlock.esp32s3robot_get_encoder_count = function () {
        const id = F(this, 'id', '1');
        return value('getEncoderCount', [id]);
    };

    P.forBlock.esp32s3robot_clear_encoder_count = function () {
        const id = F(this, 'id', '1');
        return call('clearEncoderCount', [id]);
    };

    P.forBlock.esp32s3robot_init_motor = function () {
        const id = F(this, 'id', '1');
        const dir = F(this, 'DIR', '1');
        const ppr = V(this, 'PPR', 13);
        const ratio = V(this, 'RATIO', 20.4);
        const inv = B(this, 'INVERT_ENCODER');
        return initSetup('motor_' + id, 'robot.initMotor(' + id + ', ' + dir + ', ' + ppr + ', ' + ratio + ', ' + inv + ')\n');
    };

    P.forBlock.esp32s3robot_freertos_create_task = function () {
        const name = F(this, 'NAME', 'task1');
        const prio = F(this, 'PRIORITY', '1');
        const core = F(this, 'CORE', '1');
        const branch = branchOf(this, 'DO');
        imp();
        const coreArg = core === 'any' ? "'tskNO_AFFINITY'" : core;
        return 'def ' + name + '_fn():\n' +
            branch +
            'robot.taskStart(' + name + '_fn, name="' + name + '", priority=' + prio + ', core=' + coreArg + ')\n';
    };

    P.forBlock.esp32s3robot_freertos_delete_task = function () {
        return call('taskStopCurrent', []);
    };

    P.forBlock.esp32s3robot_freertos_delay = function () {
        const ms = V(this, 'Time', 100);
        impTime();
        return 'time.sleep_ms(' + ms + ')\n';
    };

    P.forBlock.esp32s3robot_freertos_get_tick = function () {
        impTime();
        return ['time.ticks_ms()', P.ORDER_ATOMIC];
    };

    P.forBlock.esp32s3robot_freertos_create_mutex = function () {
        const name = F(this, 'NAME', 'mutex1');
        return call('mutexCreate', ["'" + name + "'"]);
    };

    P.forBlock.esp32s3robot_freertos_take_mutex = function () {
        const name = F(this, 'NAME', 'mutex1');
        return value('mutexTake', ["'" + name + "'"]);
    };

    P.forBlock.esp32s3robot_freertos_give_mutex = function () {
        const name = F(this, 'NAME', 'mutex1');
        return call('mutexGive', ["'" + name + "'"]);
    };

    P.forBlock.esp32s3robot_freertos_create_timer = function () {
        const name = F(this, 'NAME', 'timer1');
        const period = F(this, 'PERIOD', '1000');
        const autoReload = B(this, 'AUTO_RELOAD');
        const branch = branchOf(this, 'DO');
        imp();
        return 'def ' + name + '_cb(tm):\n' +
            branch +
            'robot.timerCreate("' + name + '", ' + period + ', ' + autoReload + ', ' + name + '_cb)\n';
    };

    P.forBlock.esp32s3robot_freertos_timer_control = function () {
        const name = F(this, 'NAME', 'timer1');
        const action = F(this, 'ACTION', 'start');
        return call('timerControl', ["'" + name + "'", "'" + action + "'"]);
    };

    // =========================================================================
    // 📺 分类 9：OLED 交互与动态 UI 系统 (OLED & DYNAMIC UI)
    // =========================================================================

    P.forBlock.esp32s3robot_init_oled = function () {
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        const kl = V(this, 'KEY_LEFT', 35);
        const kok = V(this, 'KEY_OK', 36);
        const kr = V(this, 'KEY_RIGHT', 37);
        return initSetup('oled', 'robot.init_oled(sda=' + sda + ', scl=' + scl + ', key_pins=(' + kl + ', ' + kok + ', ' + kr + '))\n');
    };

    P.forBlock.esp32s3robot_config_oled_keys = function () {
        const kl = V(this, 'PIN_LEFT', 35);
        const kok = V(this, 'PIN_OK', 36);
        const kr = V(this, 'PIN_RIGHT', 37);
        const act = F(this, 'ACTIVE_LEVEL', '0');
        return call('config_oled_keys', ['pin_left=' + kl, 'pin_ok=' + kok, 'pin_right=' + kr, 'active_level=' + act]);
    };

    P.forBlock.esp32s3robot_oled_key = function () {
        const key = F(this, 'KEY', 'ok');
        return call('oled_key', ["'" + key + "'"]);
    };

    P.forBlock.esp32s3robot_sync_oled_auto = function () {
        return call('sync_oled', []);
    };

    P.forBlock.esp32s3robot_sync_oled_manual = function () {
        const run = F(this, 'RUNNING', 'True');
        const spd = V(this, 'SPEED', 50);
        const yaw = V(this, 'YAW', 0);
        const clr = V(this, 'COLOR', "'RED'");
        return call('sync_oled', ['running=' + run, 'speed=' + spd, 'yaw=' + yaw, 'color=' + clr]);
    };

    P.forBlock.esp32s3robot_get_oled_drive_param = function () {
        const param = F(this, 'PARAM', 'mode');
        if (param === 'mode') {
            return value('get_oled_drive_mode', []);
        } else if (param === 'speed') {
            return value('get_oled_drive_speed', []);
        } else {
            return value('get_oled_lock_yaw', []);
        }
    };

    P.forBlock.esp32s3robot_get_oled_color_target = function () {
        return value('get_oled_color_target', []);
    };

    P.forBlock.esp32s3robot_is_oled_user_action = function () {
        const act = F(this, 'ACTION', 'LINE_TRACK');
        return value('is_oled_user_action', ["'" + act + "'"]);
    };

    P.forBlock.esp32s3robot_get_oled_user_action = function () {
        return value('get_oled_user_action', []);
    };

    P.forBlock.esp32s3robot_clear_oled_user_action = function () {
        return call('clear_oled_user_action', []);
    };

    P.forBlock.esp32s3robot_oled_rezero_yaw = function () {
        return call('oled_rezero_yaw', []);
    };

    P.forBlock.esp32s3robot_set_oled_custom_line = function () {
        const line = F(this, 'LINE', '1');
        const txt = V(this, 'TEXT', "''");
        return call('set_oled_custom_line', [line, txt]);
    };

    // =========================================================================
    // 📏 分类 10：TOF050C 激光测距传感器
    // =========================================================================

    P.forBlock.esp32s3robot_tof_init = function () {
        const i2c_id = F(this, 'I2C_ID', '1');
        const sda = V(this, 'SDA', 9);
        const scl = V(this, 'SCL', 8);
        const addr = V(this, 'ADDR', "'0x29'");
        const scaling = F(this, 'SCALING', '2');
        return initSetup('tof', 'robot.init_tof(i2c_id=' + i2c_id + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', scaling=' + scaling + ')\n');
    };

    P.forBlock.esp32s3robot_tof_change_addr = function () {
        const addr = V(this, 'ADDR', "'0x30'");
        return call('tof_change_address', [addr]);
    };

    P.forBlock.esp32s3robot_tof_set_scaling = function () {
        const sc = F(this, 'SCALING', '2');
        return call('tof_set_scaling', [sc]);
    };

    P.forBlock.esp32s3robot_tof_set_offset = function () {
        const offset = V(this, 'OFFSET', 0);
        return call('tof_set_offset', [offset]);
    };

    P.forBlock.esp32s3robot_tof_read_mm = function () {
        const ig = F(this, 'IGNORE_ERR', 'False');
        return value('tof_read_mm', ['ignore_error=' + ig]);
    };

    P.forBlock.esp32s3robot_tof_read_cm = function () {
        const ig = F(this, 'IGNORE_ERR', 'False');
        return value('tof_read_cm', ['ignore_error=' + ig]);
    };

    P.forBlock.esp32s3robot_tof_start_continuous = function () {
        const period = V(this, 'PERIOD', 40);
        return call('tof_start_continuous', ['period_ms=' + period]);
    };

    P.forBlock.esp32s3robot_tof_is_ready = function () {
        return value('tof_is_ready', []);
    };

    P.forBlock.esp32s3robot_tof_read_continuous = function () {
        return value('tof_read_continuous_mm', []);
    };

    P.forBlock.esp32s3robot_tof_stop_continuous = function () {
        return call('tof_stop_continuous', []);
    };

    P.forBlock.esp32s3robot_tof_is_valid = function () {
        return value('tof_is_valid', []);
    };

    P.forBlock.esp32s3robot_tof_status_msg = function () {
        const lang = F(this, 'LANG', 'zh');
        return value('tof_status_message', ["lang='" + lang + "'"]);
    };

    P.forBlock.esp32s3robot_tof_read_lux = function () {
        const gain = F(this, 'GAIN', '2');
        return value('tof_read_lux', ['gain=' + gain]);
    };

    // =========================================================================
    // ⭕ 分类 11：圆形 WS2812B RGB 灯环
    // =========================================================================

    P.forBlock.esp32s3robot_ring_init = function () {
        const pin = V(this, 'PIN', 21);
        const num = V(this, 'NUM_LEDS', 16);
        const br = V(this, 'BRIGHTNESS', 50);
        const off = V(this, 'OFFSET', 0);
        const cw = F(this, 'CW', 'True');
        return initSetup('ring', 'robot.init_ring(pin=' + pin + ', num_leds=' + num + ', brightness=' + br + ', offset=' + off + ', clockwise=' + cw + ')\n');
    };

    P.forBlock.esp32s3robot_ring_set_brightness = function () {
        const br = V(this, 'BRIGHTNESS', 50);
        return call('ring_set_brightness', [br]);
    };

    P.forBlock.esp32s3robot_ring_clear = function () {
        return call('ring_clear', []);
    };

    P.forBlock.esp32s3robot_ring_fill_preset = function () {
        const c = F(this, 'COLOR', 'red');
        return call('ring_fill', ["'" + c + "'"]);
    };

    P.forBlock.esp32s3robot_ring_fill_rgb = function () {
        const r = V(this, 'R', 0);
        const g = V(this, 'G', 180);
        const b = V(this, 'B', 255);
        return call('ring_fill_rgb', [r, g, b]);
    };

    P.forBlock.esp32s3robot_ring_set_pixel = function () {
        const idx = V(this, 'INDEX', 0);
        const r = V(this, 'R', 255);
        const g = V(this, 'G', 0);
        const b = V(this, 'B', 0);
        const clr = F(this, 'CLEAR', 'False');
        return call('ring_set_pixel', [idx, r, g, b, 'clear_others=' + clr]);
    };

    P.forBlock.esp32s3robot_ring_set_sector = function () {
        const s = V(this, 'START', 0);
        const e = V(this, 'END', 7);
        const r = V(this, 'R', 0);
        const g = V(this, 'G', 255);
        const b = V(this, 'B', 0);
        const clr = F(this, 'CLEAR', 'False');
        return call('ring_set_sector', [s, e, r, g, b, 'clear_others=' + clr]);
    };

    P.forBlock.esp32s3robot_ring_set_angle = function () {
        const ang = V(this, 'ANGLE', 0);
        const w = V(this, 'WIDTH', 3);
        const r = V(this, 'R', 255);
        const g = V(this, 'G', 200);
        const b = V(this, 'B', 0);
        const clr = F(this, 'CLEAR', 'True');
        return call('ring_set_angle', [ang, r, g, b, 'width=' + w, 'clear_others=' + clr]);
    };

    P.forBlock.esp32s3robot_ring_set_half = function () {
        const side = F(this, 'SIDE', 'front');
        const col = F(this, 'COLOR', 'white');
        const clr = F(this, 'CLEAR', 'True');
        return call('ring_set_half', ["'" + side + "'", "'" + col + "'", 'clear_others=' + clr]);
    };

    P.forBlock.esp32s3robot_ring_bar_meter = function () {
        const val = V(this, 'VAL', 250);
        const maxv = V(this, 'MAX', 500);
        const auto_c = F(this, 'AUTO_COLOR', 'True');
        const r = V(this, 'R', 0);
        const g = V(this, 'G', 255);
        const b = V(this, 'B', 0);
        return call('ring_bar_meter', [val, maxv, 'auto_color=' + auto_c, 'r=' + r, 'g=' + g, 'b=' + b]);
    };

    P.forBlock.esp32s3robot_ring_effect = function () {
        const eff = F(this, 'EFFECT', 'rainbow_cycle');
        const r = V(this, 'R', 0);
        const g = V(this, 'G', 200);
        const b = V(this, 'B', 255);
        const w = V(this, 'WAIT_MS', 25);
        const it = V(this, 'ITERATIONS', 1);
        return call('ring_effect', ["'" + eff + "'", 'r=' + r, 'g=' + g, 'b=' + b, 'wait_ms=' + w, 'iterations=' + it]);
    };

    P.forBlock.esp32s3robot_ring_spinner_step = function () {
        const r = V(this, 'R', 0);
        const g = V(this, 'G', 180);
        const b = V(this, 'B', 255);
        const tail = V(this, 'TAIL', 4);
        return call('ring_spinner_step', ['r=' + r, 'g=' + g, 'b=' + b, 'tail_len=' + tail]);
    };

    P.forBlock.esp32s3robot_ring_rainbow_step = function () {
        const step = V(this, 'STEP', 4);
        return call('ring_rainbow_step', ['step=' + step]);
    };

    // =========================================================================
    // 🧩 分类 12：迷宫双轮 (DRV8837 原生转向)
    // =========================================================================

    P.forBlock.esp32s3robot_maze_init = function () {
        const l1 = V(this, 'L_IN1', 5);
        const l2 = V(this, 'L_IN2', 6);
        const ld = F(this, 'L_DIR', '-1');
        const r1 = V(this, 'R_IN1', 16);
        const r2 = V(this, 'R_IN2', 17);
        const rd = F(this, 'R_DIR', '1');
        const i2c_id = F(this, 'I2C_ID', '0');
        const sda = V(this, 'SDA', 2);
        const scl = V(this, 'SCL', 1);
        const decay = F(this, 'DECAY', 'True');
        return initSetup('maze_init',
            'robot.maze_init(left_in1=' + l1 + ', left_in2=' + l2 +
            ', right_in1=' + r1 + ', right_in2=' + r2 +
            ', left_dir=' + ld + ', right_dir=' + rd +
            ', slow_decay=' + decay +
            ', i2c_id=' + i2c_id + ', sda=' + sda + ', scl=' + scl + ')\n');
    };

    P.forBlock.esp32s3robot_maze_calib_gyro = function () {
        return call('maze_calibrate_gyro', []);
    };

    P.forBlock.esp32s3robot_maze_reset_yaw = function () {
        const ang = V(this, 'ANGLE', 0);
        return call('maze_reset_yaw', [ang]);
    };

    P.forBlock.esp32s3robot_maze_get_yaw = function () {
        return value('maze_get_yaw', []);
    };

    P.forBlock.esp32s3robot_maze_turn_to = function () {
        const ang = V(this, 'ANGLE', 90);
        const maxp = V(this, 'MAX_PCT', 100);
        const minp = V(this, 'MIN_PCT', 62);
        const tol = V(this, 'TOL', 0.5);
        return call('maze_turn_to', [ang, 'max_pct=' + maxp, 'min_pct=' + minp, 'tol_deg=' + tol]);
    };

    P.forBlock.esp32s3robot_maze_turn_strict = function () {
        const ang = V(this, 'ANGLE', 90);
        const tol = V(this, 'TOL', 0.5);
        return call('maze_turn_strict', [ang, 'tol_deg=' + tol]);
    };

    P.forBlock.esp32s3robot_maze_turn_by = function () {
        const dir = F(this, 'DIR', '1');
        const ang = V(this, 'ANGLE', 90);
        const maxp = V(this, 'MAX_PCT', 100);
        const minp = V(this, 'MIN_PCT', 62);
        const tol = V(this, 'TOL', 0.5);
        const delta = (dir === '-1') ? ('-abs(' + ang + ')') : ('abs(' + ang + ')');
        return call('maze_turn_by', [delta, 'max_pct=' + maxp, 'min_pct=' + minp, 'tol_deg=' + tol]);
    };

    P.forBlock.esp32s3robot_maze_snap_cardinal = function () {
        const src = F(this, 'SOURCE', 'current');
        const ang = V(this, 'ANGLE', 0);
        return value('maze_snap_cardinal', src === 'custom' ? [ang] : []);
    };

    P.forBlock.esp32s3robot_maze_drive_heading = function () {
        const spd = V(this, 'SPEED', 100);
        const mode = F(this, 'MODE', 'current');
        const tgt = V(this, 'TARGET', 0);
        const tgtArg = (mode === 'custom') ? ('target_deg=' + tgt) : 'target_deg=None';
        return call('maze_drive_heading', [spd, tgtArg]);
    };

    P.forBlock.esp32s3robot_maze_approach_wall = function () {
        const target_mm = V(this, 'TARGET_MM', 55);
        const speed = V(this, 'SPEED', 58);
        const tol_mm = V(this, 'TOL_MM', 4);
        return call('maze_approach_wall', ['target_mm=' + target_mm, 'approach_pct=' + speed, 'tol_mm=' + tol_mm]);
    };

    P.forBlock.esp32s3robot_maze_read_tof_stable = function () {
        const samples = V(this, 'SAMPLES', 3);
        return value('maze_read_tof_stable', ['samples=' + samples]);
    };

    P.forBlock.esp32s3robot_maze_move = function () {
        const act = F(this, 'ACTION', 'forward');
        const spd = V(this, 'SPEED', 40);
        return call('maze_move', ["'" + act + "'", spd]);
    };

    P.forBlock.esp32s3robot_maze_drive = function () {
        const l = V(this, 'LEFT', 50);
        const r = V(this, 'RIGHT', 50);
        return call('maze_drive', [l, r]);
    };

    P.forBlock.esp32s3robot_maze_stop = function () {
        const brk = F(this, 'BRAKE', 'True');
        return call('maze_stop', ['brake=' + brk]);
    };

    P.forBlock.esp32s3robot_maze_key_pressed = function () {
        const k = F(this, 'KEY', '1');
        return value('key_is_pressed', [k]);
    };

})();
