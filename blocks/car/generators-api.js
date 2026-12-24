/**
 * 自动生成：block-sdk.config.json → 勿手改
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  var O = (global.Blockly && Blockly.Order) || {};
  var NONE = O.NONE != null ? O.NONE : 99;
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

  function V(block, name, def) {
    var code = gen.valueToCode(block, name, NONE);
    return code || String(def === undefined ? 0 : def);
  }
  function F(block, name, def) {
    var val = block.getFieldValue(name);
    return val != null && val !== '' ? val : String(def === undefined ? '' : def);
  }
  function B(block, name) {
    var v = String(block.getFieldValue(name));
    return (v === 'TRUE' || v === 'true' || v === '1') ? 'True' : 'False';
  }
  function call(method, args) {
    return 'robot.' + method + '(' + args.join(', ') + ')\n';
  }
  function value(method, args) {
    return ['robot.' + method + '(' + args.join(', ') + ')', ATOMIC];
  }
  function branchOf(block, name) {
    var code = gen.statementToCode(block, name);
    return code && code.trim() ? code : gen.INDENT + 'pass\n';
  }

    gen.forBlock['bf_car_all_stop_open'] = function (block) {
        return call('allStop', []);
    };

    gen.forBlock['bf_car_any_key_pressed'] = function (block) {
        return value('any_key_pressed', []);
    };

    gen.forBlock['bf_car_ble_stick_analog'] = function (block) {
        const axis = F(block, 'AXIS', 'LX');
                return ['ble.axis_value("' + axis + '")', ATOMIC];
    };

    gen.forBlock['bf_car_ble_stick_button'] = function (block) {
        const btn = F(block, 'BUTTON', 'A');
                return ['ble.button_state("' + btn + '")', ATOMIC];
    };

    gen.forBlock['bf_car_ble_stick_connect_by_buttons'] = function (block) {
        return 'print("[BLE] init...")\n' +
                    'ble.init()\n' +
                    'print("[BLE] scanning by button mask...")\n' +
                    "ble.scan_and_connect(['START', 'A'])\n" +
                    'print("[BLE] connected:", ble.wait_connect(12000))\n';
    };

    gen.forBlock['bf_car_ble_stick_init'] = function (block) {
        const mac = V(block, 'MAC', '"16:00:00:00:03:86"');
                return 'print("[BLE] init...")\n' +
                    'ble.init()\n' +
                    'print("[BLE] connecting:", ' + mac + ')\n' +
                    'ble.connect(' + mac + ', 5000)\n' +
                    'print("[BLE] connected:", ble.wait_connect(12000))\n';
    };

    gen.forBlock['bf_car_ble_stick_is_connected'] = function (block) {
        return ['ble.is_connected()', ATOMIC];
    };

    gen.forBlock['bf_car_calib_color_json'] = function (block) {
        const kr = V(block, 'KR', 1.65);
                const kg = V(block, 'KG', 1.0);
                const kb = V(block, 'KB', 1.35);
                const save = F(block, 'SAVE', 'True');
                return call('setColorWhiteBalance', [kr, kg, kb, 'save=' + save]);
    };

    gen.forBlock['bf_car_calib_diff_json'] = function (block) {
        const circ = V(block, 'CIRC', 300);
                const track = V(block, 'TRACK', 160);
                const tpr = V(block, 'TPR', 680);
                const min_run = V(block, 'MIN_RUN', 90);
                const gs = V(block, 'GYRO_SCALE', 1.0091);
                const ud = F(block, 'UPSIDE_DOWN', 'True');
                const save = F(block, 'SAVE', 'True');
                return call('configure_diff_calib', [
                    'wheel_circ=' + circ, 'wheel_track=' + track, 'ticks_per_rev=' + tpr,
                    'min_run=' + min_run, 'gyro_scale=' + gs, 'mpu_upside_down=' + ud, 'save=' + save
                ]);
    };

    gen.forBlock['bf_car_calib_gyro_calc'] = function (block) {
        const tgt = V(block, 'TARGET', 360);
                const meas = V(block, 'MEASURED', 356.8);
                const target = F(block, 'SAVE_TARGET', 'current');
                if (target === 'none') {
                    return call('calibrateGyroScaleFromAngle', [tgt, meas, 'save=False']);
                }
                if (target === 'current') {
                    return call('calibrateGyroScaleFromAngle', [tgt, meas, 'save=True']);
                }
                return call('calibrateGyroScaleFromAngle', [tgt, meas, 'save=True', "calib_file='" + target + "'"]);
    };

    gen.forBlock['bf_car_calib_gyro_interactive'] = function (block) {
        const chassis = F(block, 'CHASSIS', 'current');
                const mode = F(block, 'MODE', 'full');
                const rounds = V(block, 'ROUNDS', 1);
                const i2c_id = F(block, 'I2C_ID', 'auto');
                const sda = V(block, 'SDA', 20);
                const scl = V(block, 'SCL', 19);
                const key_mode = F(block, 'KEY_MODE', 'auto');
                const ok_pin = V(block, 'OK_PIN', 35);
                const cancel_pin = V(block, 'CANCEL_PIN', 37);
                const target = F(block, 'TARGET_FILE', 'current');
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

    gen.forBlock['bf_car_calib_maze_json'] = function (block) {
        const circ = V(block, 'CIRC', 200);
                const track = V(block, 'TRACK', 120);
                const ld = F(block, 'L_DIR', '-1');
                const rd = F(block, 'R_DIR', '1');
                const gs = V(block, 'GYRO_SCALE', 1.0);
                const ud = F(block, 'UPSIDE_DOWN', 'False');
                const save = F(block, 'SAVE', 'True');
                return call('configure_maze_calib', [
                    'wheel_circ=' + circ, 'wheel_track=' + track, 'left_dir=' + ld,
                    'right_dir=' + rd, 'gyro_scale=' + gs, 'mpu_upside_down=' + ud, 'save=' + save
                ]);
    };

    gen.forBlock['bf_car_calib_mecanum_json'] = function (block) {
        const circ = V(block, 'CIRC', 154);
                const track = V(block, 'TRACK', 174);
                const base = V(block, 'BASE', 144.5);
                const tpr = V(block, 'TPR', 1060.8);
                const sm = V(block, 'STRAFE_M', 1.156);
                const min_run = V(block, 'MIN_RUN', 90);
                const gs = V(block, 'GYRO_SCALE', 0.998);
                const save = F(block, 'SAVE', 'True');
                return call('configure_mecanum_calib', [
                    'wheel_circ=' + circ, 'wheel_track=' + track, 'wheel_base=' + base,
                    'ticks_per_rev=' + tpr, 'strafe_scale_m=' + sm, 'min_run=' + min_run,
                    'gyro_scale=' + gs, 'save=' + save
                ]);
    };

    gen.forBlock['bf_car_calib_skid_json'] = function (block) {
        const circ = V(block, 'CIRC', 154);
                const track = V(block, 'TRACK', 174);
                const base = V(block, 'BASE', 144.5);
                const tpr = V(block, 'TPR', 1060.8);
                const min_run = V(block, 'MIN_RUN', 160);
                const gs = V(block, 'GYRO_SCALE', 1.0);
                const ud = F(block, 'UPSIDE_DOWN', 'False');
                const save = F(block, 'SAVE', 'True');
                return call('configure_skid_calib', [
                    'wheel_circ=' + circ, 'wheel_track=' + track, 'wheel_base=' + base,
                    'ticks_per_rev=' + tpr, 'min_run=' + min_run, 'gyro_scale=' + gs,
                    'mpu_upside_down=' + ud, 'save=' + save
                ]);
    };

    gen.forBlock['bf_car_calibrate_color_white'] = function (block) {
        return call('calibrate_color_white', []);
    };

    gen.forBlock['bf_car_calibrate_mpu6050'] = function (block) {
        return call('calibrateMPU6050', []);
    };

    gen.forBlock['bf_car_clear_encoder_count'] = function (block) {
        const id = F(block, 'id', '1');
                return call('clearEncoderCount', [id]);
    };

    gen.forBlock['bf_car_clear_oled_user_action'] = function (block) {
        return call('clear_oled_user_action', []);
    };

    gen.forBlock['bf_car_config_2wd_dirs'] = function (block) {
        const ld = F(block, 'L_DIR', '-1');
                const le = F(block, 'L_ENC', '-1');
                const rd = F(block, 'R_DIR', '1');
                const re = F(block, 'R_ENC', '-1');
                return call('configDiffMotorDirs', [
                    'left_dir=' + ld, 'right_dir=' + rd,
                    'left_enc_inv=' + le, 'right_enc_inv=' + re
                ]);
    };

    gen.forBlock['bf_car_config_4wd_dirs'] = function (block) {
        const m1d = F(block, 'M1_DIR', '1');
                const m1e = F(block, 'M1_ENC', '1');
                const m2d = F(block, 'M2_DIR', '-1');
                const m2e = F(block, 'M2_ENC', '1');
                const m3d = F(block, 'M3_DIR', '-1');
                const m3e = F(block, 'M3_ENC', '1');
                const m4d = F(block, 'M4_DIR', '1');
                const m4e = F(block, 'M4_ENC', '1');
                return call('configAllMotorDirs', [
                    m1d, m2d, m3d, m4d,
                    'e1_inv=' + m1e, 'e2_inv=' + m2e, 'e3_inv=' + m3e, 'e4_inv=' + m4e
                ]);
    };

    gen.forBlock['bf_car_config_4wd_wiring'] = function (block) {
        const lf = F(block, 'LF', '3');
                const rf = F(block, 'RF', '4');
                const lr = F(block, 'LR', '2');
                const rr = F(block, 'RR', '1');
                return call('config4wdWiring', ['lf=' + lf, 'rf=' + rf, 'lr=' + lr, 'rr=' + rr]);
    };

    gen.forBlock['bf_car_config_chassis_geometry'] = function (block) {
        const chassis_type = F(block, 'CHASSIS_TYPE', 'current');
                const circ = V(block, 'CIRC', 300);
                const track = V(block, 'TRACK', 160);
                const base = V(block, 'BASE', 144.5);
                const tpr = V(block, 'TPR', 680);
                return call('configChassisGeometry', [
                    'wheel_circumference=' + circ,
                    'wheel_track=' + track,
                    'wheel_base=' + base,
                    'ticks_per_rev=' + tpr,
                    "chassis_type='" + chassis_type + "'"
                ]);
    };

    gen.forBlock['bf_car_config_diff_wiring'] = function (block) {
        const lm = F(block, 'LEFT_MOTOR', '2');
                const rm = F(block, 'RIGHT_MOTOR', '1');
                return call('configDiffWiring', ['left_motor=' + lm, 'right_motor=' + rm]);
    };

    gen.forBlock['bf_car_config_drv8837_pins'] = function (block) {
        const l1 = V(block, 'L_IN1', 5);
                const l2 = V(block, 'L_IN2', 6);
                const r1 = V(block, 'R_IN1', 16);
                const r2 = V(block, 'R_IN2', 17);
                const ld = F(block, 'L_DIR', '-1');
                const rd = F(block, 'R_DIR', '1');
                const decay = F(block, 'DECAY', 'True');
                return call('configDrv8837Pins', [
                    'left_in1=' + l1, 'left_in2=' + l2,
                    'right_in1=' + r1, 'right_in2=' + r2,
                    'left_dir=' + ld, 'right_dir=' + rd,
                    'slow_decay=' + decay
                ]);
    };

    gen.forBlock['bf_car_config_keys'] = function (block) {
        const preset = F(block, 'PRESET', 'maze');
                return call('configKeys', ["preset='" + preset + "'"]);
    };

    gen.forBlock['bf_car_config_motor_pins'] = function (block) {
        const m = F(block, 'MOTOR', '1');
                const in1 = V(block, 'IN1', 10);
                const in2 = V(block, 'IN2', 11);
                const enc_a = V(block, 'ENC_A', 12);
                const enc_b = V(block, 'ENC_B', 13);
                const inv = F(block, 'INVERT', 'False');
                const enc_inv = F(block, 'ENC_INVERT', 'False');
                return call('config_motor_pins', [
                    m, in1, in2, enc_a, enc_b,
                    'invert=' + inv,
                    'enc_invert=' + (enc_inv === 'True' ? '-1' : '1')
                ]);
    };

    gen.forBlock['bf_car_config_oled_keys'] = function (block) {
        const kl = V(block, 'PIN_LEFT', 35);
                const kok = V(block, 'PIN_OK', 36);
                const kr = V(block, 'PIN_RIGHT', 37);
                const act = F(block, 'ACTIVE_LEVEL', '0');
                return call('config_oled_keys', ['pin_left=' + kl, 'pin_ok=' + kok, 'pin_right=' + kr, 'active_level=' + act]);
    };

    gen.forBlock['bf_car_diff_drive'] = function (block) {
        const left = V(block, 'LEFT', 50);
                const right = V(block, 'RIGHT', 50);
                const lock = F(block, 'LOCK', 'False');
                return call('diffDrive', [left, right, lock]);
    };

    gen.forBlock['bf_car_diff_drive_heading'] = function (block) {
        const spd = V(block, 'SPEED', 50);
                const angle = V(block, 'ANGLE', 0);
                return call('drive_heading', [spd, 'target_deg=' + angle]);
    };

    gen.forBlock['bf_car_diff_spin'] = function (block) {
        const speed = V(block, 'SPEED', 30);
                const angle = V(block, 'ANGLE', 90);
                const closed = F(block, 'CLOSED', 'True');
                return call('diffSpin', [angle, speed, closed]);
    };

    gen.forBlock['bf_car_diff_spin_continuous'] = function (block) {
        const speed = V(block, 'SPEED', 40);
                const dir = F(block, 'DIR', '1');
                return call('diffSpinContinuous', [speed, dir]);
    };

    gen.forBlock['bf_car_diff_stop'] = function (block) {
        return call('diffStop', []);
    };

    gen.forBlock['bf_car_diff_stop_mode'] = function (block) {
        const mode = F(block, 'MODE', 'brake');
                return call('setStopMode', ["'" + mode + "'"]);
    };

    gen.forBlock['bf_car_diff_straight'] = function (block) {
        const speed = V(block, 'SPEED', 50);
                return call('diffStraight', [speed]);
    };

    gen.forBlock['bf_car_diff_straight_dist'] = function (block) {
        const speed = V(block, 'SPEED', 50);
                const dist = V(block, 'DISTANCE', 100);
                const closed = F(block, 'CLOSED', 'True');
                return call('diffStraightDistance', [speed, dist, closed]);
    };

    gen.forBlock['bf_car_diff_turn_to'] = function (block) {
        const angle = V(block, 'ANGLE', 90);
                const spd = V(block, 'SPEED', 35);
                const tol = V(block, 'TOL', 1.5);
                return call('turn_to', [angle, 'speed_pct=' + spd, 'tol_deg=' + tol]);
    };

    gen.forBlock['bf_car_drive_straight_heading'] = function (block) {
        const spd = V(block, 'SPEED', 40);
                return call('drive_straight_heading', [spd]);
    };

    gen.forBlock['bf_car_emergency_stop'] = function (block) {
        return call('emergency_stop', []);
    };

    gen.forBlock['bf_car_enable_battery_guard'] = function (block) {
        const v = V(block, 'VOLTAGE', 6.8);
                return call('enable_battery_guard', ['threshold_v=' + v]);
    };

    gen.forBlock['bf_car_espnow_available'] = function (block) {
        return value('espnowAvailable', []);
    };

    gen.forBlock['bf_car_espnow_broadcast_master_init'] = function (block) {
        const ch = V(block, 'CHANNEL', 6);
                return call('espnowInitBroadcastMaster', [ch]);
    };

    gen.forBlock['bf_car_espnow_broadcast_send'] = function (block) {
        const data = V(block, 'DATA', '""');
                return call('espnowSendBroadcast', [data]);
    };

    gen.forBlock['bf_car_espnow_broadcast_slave_init'] = function (block) {
        const ch = V(block, 'CHANNEL', 6);
                return call('espnowInitBroadcastSlave', [ch]);
    };

    gen.forBlock['bf_car_espnow_init'] = function (block) {
        const mac = V(block, 'MAC', '"FF:FF:FF:FF:FF:FF"');
                const ch = V(block, 'CHANNEL', 1);
                return call('espnowInit', [mac, ch]);
    };

    gen.forBlock['bf_car_espnow_read'] = function (block) {
        return value('espnowGetReceivedData', []);
    };

    gen.forBlock['bf_car_espnow_send_string'] = function (block) {
        const data = V(block, 'DATA', '""');
                return call('espnowSend', [data]);
    };

    gen.forBlock['bf_car_freertos_create_mutex'] = function (block) {
        const name = F(block, 'NAME', 'mutex1');
                return call('mutexCreate', ["'" + name + "'"]);
    };

    gen.forBlock['bf_car_freertos_create_task'] = function (block) {
        const name = F(block, 'NAME', 'task1');
                const prio = F(block, 'PRIORITY', '1');
                const core = F(block, 'CORE', '1');
                const branch = branchOf(this, 'DO');
                const coreArg = core === 'any' ? "'tskNO_AFFINITY'" : core;
                return 'def ' + name + '_fn():\n' +
                    branch +
                    'robot.taskStart(' + name + '_fn, name="' + name + '", priority=' + prio + ', core=' + coreArg + ')\n';
    };

    gen.forBlock['bf_car_freertos_create_timer'] = function (block) {
        const name = F(block, 'NAME', 'timer1');
                const period = F(block, 'PERIOD', '1000');
                const autoReload = B(block, 'AUTO_RELOAD');
                const branch = branchOf(this, 'DO');
                return 'def ' + name + '_cb(tm):\n' +
                    branch +
                    'robot.timerCreate("' + name + '", ' + period + ', ' + autoReload + ', ' + name + '_cb)\n';
    };

    gen.forBlock['bf_car_freertos_delay'] = function (block) {
        const ms = V(block, 'Time', 100);
                return 'time.sleep_ms(' + ms + ')\n';
    };

    gen.forBlock['bf_car_freertos_delete_task'] = function (block) {
        return call('taskStopCurrent', []);
    };

    gen.forBlock['bf_car_freertos_get_tick'] = function (block) {
        return ['time.ticks_ms()', ATOMIC];
    };

    gen.forBlock['bf_car_freertos_give_mutex'] = function (block) {
        const name = F(block, 'NAME', 'mutex1');
                return call('mutexGive', ["'" + name + "'"]);
    };

    gen.forBlock['bf_car_freertos_take_mutex'] = function (block) {
        const name = F(block, 'NAME', 'mutex1');
                return value('mutexTake', ["'" + name + "'"]);
    };

    gen.forBlock['bf_car_freertos_timer_control'] = function (block) {
        const name = F(block, 'NAME', 'timer1');
                const action = F(block, 'ACTION', 'start');
                return call('timerControl', ["'" + name + "'", "'" + action + "'"]);
    };

    gen.forBlock['bf_car_get_battery_voltage'] = function (block) {
        return value('getBatteryVoltage', []);
    };

    gen.forBlock['bf_car_get_color_name'] = function (block) {
        const lang = F(block, 'LANG', 'cn');
                return value('get_color_name', ["lang='" + lang + "'"]);
    };

    gen.forBlock['bf_car_get_color_param'] = function (block) {
        const p = F(block, 'PARAM', 'h');
                return value('get_color_param', ["'" + p + "'"]);
    };

    gen.forBlock['bf_car_get_encoder_count'] = function (block) {
        const id = F(block, 'id', '1');
                return value('getEncoderCount', [id]);
    };

    gen.forBlock['bf_car_get_gyro_scale'] = function (block) {
        return value('getGyroScaleFactor', []);
    };

    gen.forBlock['bf_car_get_mpu6050_data'] = function (block) {
        const t = F(block, 'TYPE', 'getAngleZ');
                return value(t, []);
    };

    gen.forBlock['bf_car_get_mpu6050_yaw'] = function (block) {
        const fmt = F(block, 'FORMAT', 'raw');
                return value('get_mpu6050_yaw', ["'" + fmt + "'"]);
    };

    gen.forBlock['bf_car_get_oled_color_target'] = function (block) {
        return value('get_oled_color_target', []);
    };

    gen.forBlock['bf_car_get_oled_drive_param'] = function (block) {
        const param = F(block, 'PARAM', 'mode');
                if (param === 'mode') {
                    return value('get_oled_drive_mode', []);
                } else if (param === 'speed') {
                    return value('get_oled_drive_speed', []);
                } else {
                    return value('get_oled_lock_yaw', []);
                }
    };

    gen.forBlock['bf_car_get_oled_user_action'] = function (block) {
        return value('get_oled_user_action', []);
    };

    gen.forBlock['bf_car_init'] = function (block) {
        const chassis_type = F(block, 'CHASSIS_TYPE', 'mecanum');
                const driver_chip = F(block, 'DRIVER_CHIP', 'at8236');
                const i2c_id = F(block, 'I2C_ID', '0');
                const sda = V(block, 'SDA', 20);
                const scl = V(block, 'SCL', 19);
                return "robot.init(chassis_type='" + chassis_type + "', driver_chip='" + driver_chip +
                    "', i2c_id=" + i2c_id + ", sda=" + sda + ", scl=" + scl + ")\n";
    };

    gen.forBlock['bf_car_init_chassis'] = function (block) {
        const track = V(block, 'TRACK', 160);
                const circ = V(block, 'CIRC', 300);
                return call('configChassisGeometry', ['wheel_circumference=' + circ, 'wheel_track=' + track, "chassis_type='diff'"]);
    };

    gen.forBlock['bf_car_init_color_sensor'] = function (block) {
        const sda = V(block, 'SDA', 20);
                const scl = V(block, 'SCL', 19);
                return call('initColorSensor', ['sda=' + sda, 'scl=' + scl]);
    };

    gen.forBlock['bf_car_init_motor'] = function (block) {
        const id = F(block, 'id', '1');
                const dir = F(block, 'DIR', '1');
                const ppr = V(block, 'PPR', 13);
                const ratio = V(block, 'RATIO', 20.4);
                const inv = B(block, 'INVERT_ENCODER');
                return 'robot.initMotor(' + id + ', ' + dir + ', ' + ppr + ', ' + ratio + ', ' + inv + ')\n';
    };

    gen.forBlock['bf_car_init_mpu6050'] = function (block) {
        const i2c_id = F(block, 'I2C_ID', '0');
                const sda = V(block, 'SDA', 20);
                const scl = V(block, 'SCL', 19);
                return call('initMPU6050', ['sda=' + sda, 'scl=' + scl, 'i2c_id=' + i2c_id]);
    };

    gen.forBlock['bf_car_init_oled'] = function (block) {
        const sda = V(block, 'SDA', 20);
                const scl = V(block, 'SCL', 19);
                const kl = V(block, 'KEY_LEFT', 35);
                const kok = V(block, 'KEY_OK', 36);
                const kr = V(block, 'KEY_RIGHT', 37);
                return 'robot.init_oled(sda=' + sda + ', scl=' + scl + ', key_pins=(' + kl + ', ' + kok + ', ' + kr + '))\n';
    };

    gen.forBlock['bf_car_install_drivers'] = function (block) {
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

    gen.forBlock['bf_car_is_car_tilted'] = function (block) {
        return value('is_car_tilted', []);
    };

    gen.forBlock['bf_car_is_color'] = function (block) {
        const c = F(block, 'COLOR', '红色');
                return value('is_color', ["'" + c + "'"]);
    };

    gen.forBlock['bf_car_is_oled_user_action'] = function (block) {
        const act = F(block, 'ACTION', 'LINE_TRACK');
                return value('is_oled_user_action', ["'" + act + "'"]);
    };

    gen.forBlock['bf_car_key_is_event'] = function (block) {
        const key = F(block, 'KEY', '1');
                const evt = F(block, 'EVENT', 'single');
                return value('key_poll_event', [key, "'" + evt + "'"]);
    };

    gen.forBlock['bf_car_key_pressed'] = function (block) {
        const key = F(block, 'KEY', '1');
                return value('key_is_pressed', [key]);
    };

    gen.forBlock['bf_car_load_calib_file'] = function (block) {
        const file = F(block, 'FILE', 'current');
                if (file === 'current') {
                    return call('load_calibration', []);
                }
                return call('load_calibration', ["'" + file + "'"]);
    };

    gen.forBlock['bf_car_maze_approach_wall'] = function (block) {
        const target_mm = V(block, 'TARGET_MM', 55);
                const speed = V(block, 'SPEED', 58);
                const tol_mm = V(block, 'TOL_MM', 4);
                return call('maze_approach_wall', ['target_mm=' + target_mm, 'approach_pct=' + speed, 'tol_mm=' + tol_mm]);
    };

    gen.forBlock['bf_car_maze_calib_gyro'] = function (block) {
        return call('maze_calibrate_gyro', []);
    };

    gen.forBlock['bf_car_maze_drive'] = function (block) {
        const l = V(block, 'LEFT', 50);
                const r = V(block, 'RIGHT', 50);
                return call('maze_drive', [l, r]);
    };

    gen.forBlock['bf_car_maze_drive_heading'] = function (block) {
        const spd = V(block, 'SPEED', 100);
                const mode = F(block, 'MODE', 'current');
                const tgt = V(block, 'TARGET', 0);
                const tgtArg = (mode === 'custom') ? ('target_deg=' + tgt) : 'target_deg=None';
                return call('maze_drive_heading', [spd, tgtArg]);
    };

    gen.forBlock['bf_car_maze_get_yaw'] = function (block) {
        return value('maze_get_yaw', []);
    };

    gen.forBlock['bf_car_maze_init'] = function (block) {
        const l1 = V(block, 'L_IN1', 5);
                const l2 = V(block, 'L_IN2', 6);
                const ld = F(block, 'L_DIR', '-1');
                const r1 = V(block, 'R_IN1', 16);
                const r2 = V(block, 'R_IN2', 17);
                const rd = F(block, 'R_DIR', '1');
                const i2c_id = F(block, 'I2C_ID', '0');
                const sda = V(block, 'SDA', 2);
                const scl = V(block, 'SCL', 1);
                const decay = F(block, 'DECAY', 'True');
                return 'robot.maze_init(left_in1=' + l1 + ', left_in2=' + l2 +
                    ', right_in1=' + r1 + ', right_in2=' + r2 +
                    ', left_dir=' + ld + ', right_dir=' + rd +
                    ', slow_decay=' + decay +
                    ', i2c_id=' + i2c_id + ', sda=' + sda + ', scl=' + scl + ')\n';
    };

    gen.forBlock['bf_car_maze_key_pressed'] = function (block) {
        const k = F(block, 'KEY', '1');
                return value('key_is_pressed', [k]);
    };

    gen.forBlock['bf_car_maze_move'] = function (block) {
        const act = F(block, 'ACTION', 'forward');
                const spd = V(block, 'SPEED', 40);
                return call('maze_move', ["'" + act + "'", spd]);
    };

    gen.forBlock['bf_car_maze_read_tof_stable'] = function (block) {
        const samples = V(block, 'SAMPLES', 3);
                return value('maze_read_tof_stable', ['samples=' + samples]);
    };

    gen.forBlock['bf_car_maze_reset_yaw'] = function (block) {
        const ang = V(block, 'ANGLE', 0);
                return call('maze_reset_yaw', [ang]);
    };

    gen.forBlock['bf_car_maze_snap_cardinal'] = function (block) {
        const src = F(block, 'SOURCE', 'current');
                const ang = V(block, 'ANGLE', 0);
                return value('maze_snap_cardinal', src === 'custom' ? [ang] : []);
    };

    gen.forBlock['bf_car_maze_stop'] = function (block) {
        const brk = F(block, 'BRAKE', 'True');
                return call('maze_stop', ['brake=' + brk]);
    };

    gen.forBlock['bf_car_maze_turn_by'] = function (block) {
        const dir = F(block, 'DIR', '1');
                const ang = V(block, 'ANGLE', 90);
                const maxp = V(block, 'MAX_PCT', 100);
                const minp = V(block, 'MIN_PCT', 62);
                const tol = V(block, 'TOL', 0.5);
                const delta = (dir === '-1') ? ('-abs(' + ang + ')') : ('abs(' + ang + ')');
                return call('maze_turn_by', [delta, 'max_pct=' + maxp, 'min_pct=' + minp, 'tol_deg=' + tol]);
    };

    gen.forBlock['bf_car_maze_turn_strict'] = function (block) {
        const ang = V(block, 'ANGLE', 90);
                const tol = V(block, 'TOL', 0.5);
                return call('maze_turn_strict', [ang, 'tol_deg=' + tol]);
    };

    gen.forBlock['bf_car_maze_turn_to'] = function (block) {
        const ang = V(block, 'ANGLE', 90);
                const maxp = V(block, 'MAX_PCT', 100);
                const minp = V(block, 'MIN_PCT', 62);
                const tol = V(block, 'TOL', 0.5);
                return call('maze_turn_to', [ang, 'max_pct=' + maxp, 'min_pct=' + minp, 'tol_deg=' + tol]);
    };

    gen.forBlock['bf_car_mecanum_all_stop'] = function (block) {
        return call('mecanumAllStop', []);
    };

    gen.forBlock['bf_car_mecanum_move'] = function (block) {
        const dir = F(block, 'DIR', '前进');
                const speed = V(block, 'SPEED', 50);
                const closed = F(block, 'CLOSED', 'True');
                return call('mecanumMove', ["'" + dir + "'", speed, closed]);
    };

    gen.forBlock['bf_car_mecanum_move_dist'] = function (block) {
        const dir = F(block, 'DIR', '前进');
                const speed = V(block, 'SPEED', 50);
                const dist = V(block, 'DISTANCE', 100);
                const closed = F(block, 'CLOSED', 'True');
                return call('mecanumMoveDistance', ["'" + dir + "'", speed, dist, closed]);
    };

    gen.forBlock['bf_car_mecanum_set_accel'] = function (block) {
        const accel = V(block, 'ACCEL', 8);
                return call('setMecanumAccel', [accel]);
    };

    gen.forBlock['bf_car_mecanum_spin'] = function (block) {
        const speed = V(block, 'SPEED', 30);
                const angle = V(block, 'ANGLE', 90);
                const closed = F(block, 'CLOSED', 'True');
                return call('mecanumSpin', [angle, speed, closed]);
    };

    gen.forBlock['bf_car_mecanum_spin_continuous'] = function (block) {
        const speed = V(block, 'SPEED', 40);
                const dir = F(block, 'DIR', '1');
                return call('mecanumSpinContinuous', [speed, dir]);
    };

    gen.forBlock['bf_car_mecanum_vector'] = function (block) {
        const vy = V(block, 'VY', 0);
                const vx = V(block, 'VX', 0);
                const vw = V(block, 'VW', 0);
                return call('mecanumVectorMove', [vy, vx, vw]);
    };

    gen.forBlock['bf_car_motor_run_dist_open'] = function (block) {
        const id = F(block, 'id', '1');
                const speed = V(block, 'SPEED', 50);
                const dist = V(block, 'DISTANCE', 100);
                return call('motorRunDistance', [id, speed, dist]);
    };

    gen.forBlock['bf_car_motor_run_open'] = function (block) {
        const id = F(block, 'id', '1');
                const speed = V(block, 'SPEED', 50);
                return call('motorRunPct', [id, speed]);
    };

    gen.forBlock['bf_car_motor_run_pid'] = function (block) {
        const id = F(block, 'id', '1');
                const speed = V(block, 'SPEED', 50);
                return call('motorRunSpeedPID', [id, speed]);
    };

    gen.forBlock['bf_car_motor_stop_open'] = function (block) {
        const id = F(block, 'id', '1');
                return call('motorStop', [id]);
    };

    gen.forBlock['bf_car_oled_key'] = function (block) {
        const key = F(block, 'KEY', 'ok');
                return call('oled_key', ["'" + key + "'"]);
    };

    gen.forBlock['bf_car_oled_rezero_yaw'] = function (block) {
        return call('oled_rezero_yaw', []);
    };

    gen.forBlock['bf_car_play_preset_tone'] = function (block) {
        const tone = F(block, 'TONE', 'success');
                return call('play_preset_tone', ["'" + tone + "'"]);
    };

    gen.forBlock['bf_car_play_tone'] = function (block) {
        const freq = V(block, 'FREQ', 1000);
                const duration = V(block, 'DURATION', 100);
                const count = V(block, 'COUNT', 1);
                const interval = V(block, 'INTERVAL', 50);
                return call('playTone', [freq, duration, count, interval]);
    };

    gen.forBlock['bf_car_reset_yaw'] = function (block) {
        const angle = V(block, 'ANGLE', 0);
                return call('resetYaw', [angle]);
    };

    gen.forBlock['bf_car_rgb_celebrate'] = function (block) {
        return call('rgb_celebrate', []);
    };

    gen.forBlock['bf_car_rgb_preset'] = function (block) {
        const color = F(block, 'COLOR', 'red');
                return call('set_preset', ["'" + color + "'"]);
    };

    gen.forBlock['bf_car_ring_bar_meter'] = function (block) {
        const val = V(block, 'VAL', 250);
                const maxv = V(block, 'MAX', 500);
                const auto_c = F(block, 'AUTO_COLOR', 'True');
                const r = V(block, 'R', 0);
                const g = V(block, 'G', 255);
                const b = V(block, 'B', 0);
                return call('ring_bar_meter', [val, maxv, 'auto_color=' + auto_c, 'r=' + r, 'g=' + g, 'b=' + b]);
    };

    gen.forBlock['bf_car_ring_clear'] = function (block) {
        return call('ring_clear', []);
    };

    gen.forBlock['bf_car_ring_effect'] = function (block) {
        const eff = F(block, 'EFFECT', 'rainbow_cycle');
                const r = V(block, 'R', 0);
                const g = V(block, 'G', 200);
                const b = V(block, 'B', 255);
                const w = V(block, 'WAIT_MS', 25);
                const it = V(block, 'ITERATIONS', 1);
                return call('ring_effect', ["'" + eff + "'", 'r=' + r, 'g=' + g, 'b=' + b, 'wait_ms=' + w, 'iterations=' + it]);
    };

    gen.forBlock['bf_car_ring_fill_preset'] = function (block) {
        const c = F(block, 'COLOR', 'red');
                return call('ring_fill', ["'" + c + "'"]);
    };

    gen.forBlock['bf_car_ring_fill_rgb'] = function (block) {
        const r = V(block, 'R', 0);
                const g = V(block, 'G', 180);
                const b = V(block, 'B', 255);
                return call('ring_fill_rgb', [r, g, b]);
    };

    gen.forBlock['bf_car_ring_init'] = function (block) {
        const pin = V(block, 'PIN', 21);
                const num = V(block, 'NUM_LEDS', 16);
                const br = V(block, 'BRIGHTNESS', 50);
                const off = V(block, 'OFFSET', 0);
                const cw = F(block, 'CW', 'True');
                return 'robot.init_ring(pin=' + pin + ', num_leds=' + num + ', brightness=' + br + ', offset=' + off + ', clockwise=' + cw + ')\n';
    };

    gen.forBlock['bf_car_ring_rainbow_step'] = function (block) {
        const step = V(block, 'STEP', 4);
                return call('ring_rainbow_step', ['step=' + step]);
    };

    gen.forBlock['bf_car_ring_set_angle'] = function (block) {
        const ang = V(block, 'ANGLE', 0);
                const w = V(block, 'WIDTH', 3);
                const r = V(block, 'R', 255);
                const g = V(block, 'G', 200);
                const b = V(block, 'B', 0);
                const clr = F(block, 'CLEAR', 'True');
                return call('ring_set_angle', [ang, r, g, b, 'width=' + w, 'clear_others=' + clr]);
    };

    gen.forBlock['bf_car_ring_set_brightness'] = function (block) {
        const br = V(block, 'BRIGHTNESS', 50);
                return call('ring_set_brightness', [br]);
    };

    gen.forBlock['bf_car_ring_set_half'] = function (block) {
        const side = F(block, 'SIDE', 'front');
                const col = F(block, 'COLOR', 'white');
                const clr = F(block, 'CLEAR', 'True');
                return call('ring_set_half', ["'" + side + "'", "'" + col + "'", 'clear_others=' + clr]);
    };

    gen.forBlock['bf_car_ring_set_pixel'] = function (block) {
        const idx = V(block, 'INDEX', 0);
                const r = V(block, 'R', 255);
                const g = V(block, 'G', 0);
                const b = V(block, 'B', 0);
                const clr = F(block, 'CLEAR', 'False');
                return call('ring_set_pixel', [idx, r, g, b, 'clear_others=' + clr]);
    };

    gen.forBlock['bf_car_ring_set_sector'] = function (block) {
        const s = V(block, 'START', 0);
                const e = V(block, 'END', 7);
                const r = V(block, 'R', 0);
                const g = V(block, 'G', 255);
                const b = V(block, 'B', 0);
                const clr = F(block, 'CLEAR', 'False');
                return call('ring_set_sector', [s, e, r, g, b, 'clear_others=' + clr]);
    };

    gen.forBlock['bf_car_ring_spinner_step'] = function (block) {
        const r = V(block, 'R', 0);
                const g = V(block, 'G', 180);
                const b = V(block, 'B', 255);
                const tail = V(block, 'TAIL', 4);
                return call('ring_spinner_step', ['r=' + r, 'g=' + g, 'b=' + b, 'tail_len=' + tail]);
    };

    gen.forBlock['bf_car_save_calib_file'] = function (block) {
        const file = F(block, 'FILE', 'current');
                if (file === 'current') {
                    return call('save_calibration', []);
                }
                return call('save_calibration', ["'" + file + "'"]);
    };

    gen.forBlock['bf_car_set_deadzone_comp'] = function (block) {
        const left = V(block, 'LEFT', 0);
                const right = V(block, 'RIGHT', 0);
                return call('setDeadzoneComp', [left, right]);
    };

    gen.forBlock['bf_car_set_gyro_scale'] = function (block) {
        const factor = V(block, 'FACTOR', 1.0091);
                const target = F(block, 'SAVE_TARGET', 'none');
                if (target === 'none') {
                    return call('setGyroScaleFactor', [factor, 'save=False']);
                }
                if (target === 'current') {
                    return call('setGyroScaleFactor', [factor, 'save=True']);
                }
                return call('setGyroScaleFactor', [factor, 'save=True', "calib_file='" + target + "'"]);
    };

    gen.forBlock['bf_car_set_mpu6050_upside_down'] = function (block) {
        const mode = F(block, 'MODE', 'False');
                return call('setMPU6050UpsideDown', [mode]);
    };

    gen.forBlock['bf_car_set_oled_custom_line'] = function (block) {
        const line = F(block, 'LINE', '1');
                const txt = V(block, 'TEXT', "''");
                return call('set_oled_custom_line', [line, txt]);
    };

    gen.forBlock['bf_car_set_rgb_color'] = function (block) {
        const r = V(block, 'R', 255);
                const g = V(block, 'G', 0);
                const b = V(block, 'B', 0);
                const br = V(block, 'BRIGHTNESS', 20);
                return call('set_rgb_color', [r, g, b, br]);
    };

    gen.forBlock['bf_car_set_smooth_drive'] = function (block) {
        const en = F(block, 'ENABLE', 'True');
                const accel = V(block, 'ACCEL', 25);
                return call('set_smooth_drive', [en, 'accel=' + accel]);
    };

    gen.forBlock['bf_car_skid_drive'] = function (block) {
        const left = V(block, 'LEFT', 50);
                const right = V(block, 'RIGHT', 50);
                const lock = F(block, 'LOCK', 'False');
                return call('skidDrive', [left, right, lock]);
    };

    gen.forBlock['bf_car_skid_spin'] = function (block) {
        const speed = V(block, 'SPEED', 30);
                const angle = V(block, 'ANGLE', 90);
                const closed = F(block, 'CLOSED', 'True');
                return call('skidSpin', [angle, speed, closed]);
    };

    gen.forBlock['bf_car_skid_spin_continuous'] = function (block) {
        const speed = V(block, 'SPEED', 40);
                const dir = F(block, 'DIR', '1');
                return call('skidSpinContinuous', [speed, dir]);
    };

    gen.forBlock['bf_car_skid_stop'] = function (block) {
        return call('skidStop', []);
    };

    gen.forBlock['bf_car_skid_straight'] = function (block) {
        const speed = V(block, 'SPEED', 50);
                return call('skidStraight', [speed]);
    };

    gen.forBlock['bf_car_skid_straight_dist'] = function (block) {
        const speed = V(block, 'SPEED', 50);
                const dist = V(block, 'DISTANCE', 100);
                const closed = F(block, 'CLOSED', 'True');
                return call('skidStraightDistance', [speed, dist, closed]);
    };

    gen.forBlock['bf_car_spin_to_angle'] = function (block) {
        const angle = V(block, 'ANGLE', 90);
                const spd = V(block, 'SPEED', 40);
                return call('spin_to_angle', [angle, 'speed_pwm=' + spd + ' * 10']);
    };

    gen.forBlock['bf_car_sync_color_to_rgb'] = function (block) {
        const br = V(block, 'BRIGHTNESS', 20);
                return call('sync_color_to_rgb', ['brightness=' + br + ' / 100.0']);
    };

    gen.forBlock['bf_car_sync_oled_auto'] = function (block) {
        return call('sync_oled', []);
    };

    gen.forBlock['bf_car_sync_oled_manual'] = function (block) {
        const run = F(block, 'RUNNING', 'True');
                const spd = V(block, 'SPEED', 50);
                const yaw = V(block, 'YAW', 0);
                const clr = V(block, 'COLOR', "'RED'");
                return call('sync_oled', ['running=' + run, 'speed=' + spd, 'yaw=' + yaw, 'color=' + clr]);
    };

    gen.forBlock['bf_car_teleop_pad_update'] = function (block) {
        const chassis = F(block, 'CHASSIS_TYPE', 'mecanum');
                const max_spd = V(block, 'MAX_SPEED', 60);
                return 'robot.teleop_pad_update(ble, "' + chassis + '", ' + max_spd + ')\n';
    };

    gen.forBlock['bf_car_tof_change_addr'] = function (block) {
        const addr = V(block, 'ADDR', "'0x30'");
                return call('tof_change_address', [addr]);
    };

    gen.forBlock['bf_car_tof_init'] = function (block) {
        const i2c_id = F(block, 'I2C_ID', '1');
                const sda = V(block, 'SDA', 9);
                const scl = V(block, 'SCL', 8);
                const addr = V(block, 'ADDR', "'0x29'");
                const scaling = F(block, 'SCALING', '2');
                return 'robot.init_tof(i2c_id=' + i2c_id + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', scaling=' + scaling + ')\n';
    };

    gen.forBlock['bf_car_tof_is_ready'] = function (block) {
        return value('tof_is_ready', []);
    };

    gen.forBlock['bf_car_tof_is_valid'] = function (block) {
        return value('tof_is_valid', []);
    };

    gen.forBlock['bf_car_tof_read_cm'] = function (block) {
        const ig = F(block, 'IGNORE_ERR', 'False');
                return value('tof_read_cm', ['ignore_error=' + ig]);
    };

    gen.forBlock['bf_car_tof_read_continuous'] = function (block) {
        return value('tof_read_continuous_mm', []);
    };

    gen.forBlock['bf_car_tof_read_lux'] = function (block) {
        const gain = F(block, 'GAIN', '2');
                return value('tof_read_lux', ['gain=' + gain]);
    };

    gen.forBlock['bf_car_tof_read_mm'] = function (block) {
        const ig = F(block, 'IGNORE_ERR', 'False');
                return value('tof_read_mm', ['ignore_error=' + ig]);
    };

    gen.forBlock['bf_car_tof_set_offset'] = function (block) {
        const offset = V(block, 'OFFSET', 0);
                return call('tof_set_offset', [offset]);
    };

    gen.forBlock['bf_car_tof_set_scaling'] = function (block) {
        const sc = F(block, 'SCALING', '2');
                return call('tof_set_scaling', [sc]);
    };

    gen.forBlock['bf_car_tof_start_continuous'] = function (block) {
        const period = V(block, 'PERIOD', 40);
                return call('tof_start_continuous', ['period_ms=' + period]);
    };

    gen.forBlock['bf_car_tof_status_msg'] = function (block) {
        const lang = F(block, 'LANG', 'zh');
                return value('tof_status_message', ["lang='" + lang + "'"]);
    };

    gen.forBlock['bf_car_tof_stop_continuous'] = function (block) {
        return call('tof_stop_continuous', []);
    };

    gen.forBlock['bf_car_update_mpu6050'] = function (block) {
        return call('updateMPU6050', []);
    };

    gen.forBlock['bf_car_wait_key_press'] = function (block) {
        const key = F(block, 'KEY', '1');
                return call('wait_press', [key]);
    };


})(window);
