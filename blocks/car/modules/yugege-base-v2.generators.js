/**
 * 自动生成 Mixly 模块代码生成：yugege-base-v2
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
        let s = String(raw === undefined || raw === null ? '' : raw).trim();
        s = s.replace(/[^A-Za-z0-9_]/g, '_');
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

    const V = function (block, name, def) {
        const c = gen.valueToCode(block, name, ATOMIC);
        return c ? c : String(def === undefined ? 0 : def);
    };

    const F = function (block, name, def) {
        const val = block.getFieldValue(name);
        return (val === null || val === undefined) ? String(def === undefined ? '' : def) : val;
    };

    const parseKeyMap = function (rawStr) {
        const pairs = String(rawStr || '').split(',');
        const out = [];
        for (let i = 0; i < pairs.length; i++) {
            const p = pairs[i].trim();
            if (!p) continue;
            const sep = p.indexOf(':');
            if (sep <= 0) continue;
            const kn = p.slice(0, sep).trim();
            const io = parseInt(p.slice(sep + 1).trim(), 10);
            if (kn && !isNaN(io)) out.push(pyStr(kn) + ': ' + io);
        }
        if (out.length === 0) return "{'KEY1': 35}";
        return '{' + out.join(', ') + '}';
    };

    const defImport = function (key, stmt) {
        gen.definitions_[key] = stmt;
    };

    let _taskSeq = 0;

    // -----------------------------------------------------------------
    // 1. PCA9546 与 GPIO 守卫
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_mux_init'] = function (block) {
        defImport('imp_yg_pca9546', 'from yg_hal.pca9546 import PCA9546');
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const addr = F(block, 'ADDR', '0x70');
        return v + ' = PCA9546(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ')\n';
    };

    gen.forBlock['yg_base_mux_select'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        return v + '.select_channel(' + ch + ')\n';
    };

    gen.forBlock['yg_base_mux_disable'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        return v + '.disable_all()\n';
    };

    gen.forBlock['yg_base_mux_channel'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        return [v + '.channel(' + ch + ')', ATOMIC];
    };

    gen.forBlock['yg_base_gpio_allocations'] = function (block) {
        defImport('imp_yg_gpio_guard', 'from yg_hal.gpio_guard import gpio_guard');
        return ['gpio_guard.list_allocations()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 2. 按键 · RGB · 蜂鸣器
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_keys_init'] = function (block) {
        defImport('imp_yg_keys', 'from yg_base.keys import Keys');
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const mapping = parseKeyMap(F(block, 'MAP', 'KEY1:35,KEY2:36,KEY3:37'));
        const active = F(block, 'ACTIVE', '0');
        return v + ' = Keys(' + pyStr(v) + ')\n' +
            v + '.init(' + mapping + ', active_level=' + active + ')\n';
    };

    gen.forBlock['yg_base_keys_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const deb = V(block, 'DEB', 30);
        const dbl = V(block, 'DBL', 280);
        const lng = V(block, 'LNG', 800);
        return v + '.configure(debounce_ms=' + deb + ', double_click_ms=' + dbl + ', long_press_ms=' + lng + ')\n';
    };

    gen.forBlock['yg_base_keys_is_down'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const kn = pyStr(F(block, 'KEY', 'KEY1'));
        return [v + '.is_down(' + kn + ')', ATOMIC];
    };

    gen.forBlock['yg_base_keys_is_pressed'] = function (block) {
        defImport('imp_yg_keyreg', 'from yg_base.keys import KeyRegistry');
        const kn = pyStr(F(block, 'KEY', 'KEY5'));
        return ['KeyRegistry.is_pressed(' + kn + ')', ATOMIC];
    };

    gen.forBlock['yg_base_keys_check_event'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const kn = pyStr(F(block, 'KEY', 'KEY1'));
        const ev = pyStr(F(block, 'EVT', 'single'));
        return [v + '.check_event(' + kn + ', ' + ev + ')', ATOMIC];
    };

    gen.forBlock['yg_base_keys_wait_press'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const raw = F(block, 'KEY', 'KEY1').trim();
        const arg = raw ? pyStr(raw) : 'None';
        return v + '.wait_press(' + arg + ')\n';
    };

    gen.forBlock['yg_base_rgb_init'] = function (block) {
        defImport('imp_yg_rgb', 'from yg_base.rgb import StatusRGB');
        const v = sanitizeId(F(block, 'NAME', 'rgb0'), 'rgb0');
        const pin = V(block, 'PIN', 48);
        const cnt = V(block, 'CNT', 1);
        return v + ' = StatusRGB(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ', count=' + cnt + ')\n';
    };

    gen.forBlock['yg_base_rgb_preset'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rgb0'), 'rgb0');
        const col = pyStr(F(block, 'COLOR', '红色'));
        const bri = V(block, 'BRI', 100);
        return v + '.set_preset(' + col + ', brightness=' + bri + ')\n';
    };

    gen.forBlock['yg_base_rgb_color'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rgb0'), 'rgb0');
        const r = V(block, 'R', 255);
        const g = V(block, 'G', 120);
        const b = V(block, 'B', 0);
        const bri = V(block, 'BRI', 100);
        return v + '.set_color(' + r + ', ' + g + ', ' + b + ', brightness=' + bri + ')\n';
    };

    gen.forBlock['yg_base_buz_init'] = function (block) {
        defImport('imp_yg_buz', 'from yg_base.buzzer import Buzzer');
        const v = sanitizeId(F(block, 'NAME', 'buz0'), 'buz0');
        const pin = V(block, 'PIN', 14);
        const freq = V(block, 'FREQ', 3000);
        return v + ' = Buzzer(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ')\n' +
            v + '.configure(default_freq=' + freq + ')\n';
    };

    gen.forBlock['yg_base_buz_beep'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'buz0'), 'buz0');
        const freq = V(block, 'FREQ', 2800);
        const ms = V(block, 'MS', 50);
        return v + '.beep(freq=' + freq + ', duration_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_buz_preset'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'buz0'), 'buz0');
        const p = F(block, 'PRESET', 'success');
        if (p === 'click') return v + '.beep(freq=2800, duration_ms=20)\n';
        return v + '.' + p + '()\n';
    };

    // -----------------------------------------------------------------
    // 3. 电池监测
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_bat_init_ph'] = function (block) {
        defImport('imp_yg_bat', 'from yg_base.battery import BatteryMonitor');
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        return v + ' = BatteryMonitor(' + pyStr(v) + ")\n" + v + ".init(mode='placeholder')\n";
    };

    gen.forBlock['yg_base_bat_init_adc'] = function (block) {
        defImport('imp_yg_bat', 'from yg_base.battery import BatteryMonitor');
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        const pin = V(block, 'PIN', 7);
        const div = V(block, 'DIV', 4.0);
        const lowv = V(block, 'LOW_V', 6.8);
        return v + ' = BatteryMonitor(' + pyStr(v) + ")\n" +
            v + ".init(mode='adc', pin=" + pin + ')\n' +
            v + '.configure(divider_ratio=' + div + ', low_voltage=' + lowv + ')\n';
    };

    gen.forBlock['yg_base_bat_voltage'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        return [v + '.read_voltage()', ATOMIC];
    };

    gen.forBlock['yg_base_bat_is_low'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        return [v + '.is_low()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 4. 陀螺仪 MPU6050
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_imu_init'] = function (block) {
        defImport('imp_yg_imu', 'from yg_base.mpu6050 import MPU6050');
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const addr = F(block, 'ADDR', '0x68');
        return v + ' = MPU6050(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_imu_init_mux'] = function (block) {
        defImport('imp_yg_imu', 'from yg_base.mpu6050 import MPU6050');
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        const addr = F(block, 'ADDR', '0x68');
        return v + ' = MPU6050(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_imu_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const scale = V(block, 'SCALE', 1.0);
        const up = F(block, 'UPSIDE', 'False');
        const coef = V(block, 'COEF', 0.98);
        return v + '.configure(gyro_scale=' + scale + ', upside_down=' + up + ', filter_coef=' + coef + ')\n';
    };

    gen.forBlock['yg_base_imu_zero'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const samples = V(block, 'SAMPLES', 500);
        return v + '.calibrate_zero(samples=' + samples + ')\n';
    };

    gen.forBlock['yg_base_imu_reset_yaw'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const ang = V(block, 'ANGLE', 0);
        return v + '.reset_yaw(' + ang + ')\n';
    };

    gen.forBlock['yg_base_imu_update'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        return v + '.update()\n';
    };

    gen.forBlock['yg_base_imu_get'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const fld = F(block, 'FIELD', 'yaw');
        if (fld === 'yaw') return [v + '.get_yaw()', ATOMIC];
        if (fld === 'yaw_raw') return [v + ".get_yaw_wrapped('raw')", ATOMIC];
        if (fld === 'gz') return [v + '.get_gyro_z()', ATOMIC];
        if (fld === 'roll') return [v + '.get_roll()', ATOMIC];
        return [v + '.get_pitch()', ATOMIC];
    };

    gen.forBlock['yg_base_imu_calib_manual'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const tgt = V(block, 'TARGET', 360);
        const okKey = F(block, 'OK_KEY', 'KEY1').trim();
        const escKey = F(block, 'ESC_KEY', 'KEY5').trim();
        const escArg = escKey ? (', cancel_key=' + pyStr(escKey)) : '';
        return v + '.calibrate_manual_by_keys(target_deg=' + tgt + ', confirm_key=' + pyStr(okKey || 'KEY1') + escArg + ')\n';
    };

    gen.forBlock['yg_base_imu_file_io'] = function (block) {
        defImport('imp_yg_calib_store', 'from yg_hal.calib_store import load_json, save_json');
        const act = F(block, 'ACT', 'load');
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const path = pyStr(F(block, 'PATH', 'imu_calib.json').trim() || 'imu_calib.json');
        if (act === 'save') {
            return 'save_json(' + path + ", {'gyro_scale': " + v + ".gyro_scale, 'upside_down': " + v + '.upside_down})\n';
        }
        return '_imu_cfg = load_json(' + path + ')\n' +
            v + ".configure(gyro_scale=float(_imu_cfg.get('gyro_scale', 1.0)), upside_down=bool(_imu_cfg.get('upside_down', False)))\n";
    };

    // -----------------------------------------------------------------
    // 5. 激光测距 TOF050C
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_tof_init'] = function (block) {
        defImport('imp_yg_tof', 'from yg_base.tof050c import TOF050C');
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const bid = F(block, 'I2C_ID', '1');
        const sda = V(block, 'SDA', 9);
        const scl = V(block, 'SCL', 8);
        const addr = F(block, 'ADDR', '0x29').trim() || '0x29';
        return v + ' = TOF050C(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_tof_init_mux'] = function (block) {
        defImport('imp_yg_tof', 'from yg_base.tof050c import TOF050C');
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        const addr = F(block, 'ADDR', '0x29').trim() || '0x29';
        return v + ' = TOF050C(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_tof_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const sc = F(block, 'SCALE', '2');
        const off = V(block, 'OFF', 0);
        return v + '.configure(scaling=' + sc + ', offset_mm=' + off + ')\n';
    };

    gen.forBlock['yg_base_tof_read_mm'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        return [v + '.read_mm()', ATOMIC];
    };

    gen.forBlock['yg_base_tof_read_sample'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const idx = F(block, 'IDX', '0');
        return [v + '.read_sample()[' + idx + ']', ATOMIC];
    };

    gen.forBlock['yg_base_tof_flag'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const k = F(block, 'KIND', 'valid');
        if (k === 'overflow') return [v + '.is_near_overflow()', ATOMIC];
        if (k === 'clear') return [v + '.is_clear()', ATOMIC];
        return [v + '.is_valid()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 6. 颜色识别 TCS34725
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_color_init'] = function (block) {
        defImport('imp_yg_color', 'from yg_base.color_tcs import ColorTCS');
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const led = V(block, 'LED', -1);
        const ledExpr = '(None if int(' + led + ') < 0 else int(' + led + '))';
        return v + ' = ColorTCS(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', led_pin=' + ledExpr + ', strict=False)\n';
    };

    gen.forBlock['yg_base_color_init_mux'] = function (block) {
        defImport('imp_yg_color', 'from yg_base.color_tcs import ColorTCS');
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '1');
        const led = V(block, 'LED', -1);
        const ledExpr = '(None if int(' + led + ') < 0 else int(' + led + '))';
        return v + ' = ColorTCS(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), led_pin=' + ledExpr + ', strict=False)\n';
    };

    gen.forBlock['yg_base_color_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const kr = V(block, 'KR', 1.0);
        const kg = V(block, 'KG', 1.0);
        const kb = V(block, 'KB', 1.0);
        return v + '.configure(kr=' + kr + ', kg=' + kg + ', kb=' + kb + ')\n';
    };

    gen.forBlock['yg_base_color_calib_white'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const samples = V(block, 'SAMPLES', 5);
        return v + '.calibrate_white(samples=' + samples + ')\n';
    };

    gen.forBlock['yg_base_color_read'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const fld = F(block, 'FIELD', 'name');
        if (fld === 'r') return [v + '.read_rgb()[0]', ATOMIC];
        if (fld === 'g') return [v + '.read_rgb()[1]', ATOMIC];
        if (fld === 'b') return [v + '.read_rgb()[2]', ATOMIC];
        if (fld === 'name_cn') return [v + ".detect_color()['name_cn']", ATOMIC];
        return [v + '.detect_color_name()', ATOMIC];
    };

    gen.forBlock['yg_base_color_is'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const tgt = pyStr(F(block, 'TGT', 'RED'));
        return [v + '.is_color(' + tgt + ')', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 7. 圆形灯环 WS2812
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_ring_init'] = function (block) {
        defImport('imp_yg_ring', 'from yg_base.ring_ws2812 import RingWS2812');
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const pin = V(block, 'PIN', 21);
        const cnt = V(block, 'CNT', 16);
        return v + ' = RingWS2812(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ', num_leds=' + cnt + ')\n';
    };

    gen.forBlock['yg_base_ring_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const bri = V(block, 'BRI', 50);
        const off = V(block, 'OFF', 0);
        const cw = F(block, 'CW', 'True');
        return v + '.configure(brightness=' + bri + ', offset=' + off + ', clockwise=' + cw + ')\n';
    };

    gen.forBlock['yg_base_ring_fill'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const col = pyStr(F(block, 'COLOR', '蓝色'));
        return v + '.fill(' + col + ')\n' + v + '.show()\n';
    };

    gen.forBlock['yg_base_ring_angle'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const ang = V(block, 'ANG', 0);
        const w = V(block, 'W', 1);
        const col = pyStr(F(block, 'COLOR', '青色'));
        return v + '.set_angle(' + ang + ', ' + col + ', width=' + w + ')\n';
    };

    gen.forBlock['yg_base_ring_half'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const side = pyStr(F(block, 'SIDE', 'front'));
        const col = pyStr(F(block, 'COLOR', '白色'));
        return v + '.set_half(' + side + ', ' + col + ')\n';
    };

    gen.forBlock['yg_base_ring_bar'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const val = V(block, 'VAL', 50);
        const mx = V(block, 'MAX', 100);
        return v + '.bar_meter(' + val + ', ' + mx + ')\n';
    };

    gen.forBlock['yg_base_ring_step'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const fx = F(block, 'FX', 'spinner');
        const step = V(block, 'STEP', 2);
        if (fx === 'rainbow') return v + '.rainbow_step(step=' + step + ')\n';
        return v + '.spinner_step(step=' + step + ')\n';
    };

    // -----------------------------------------------------------------
    // 8. 按需 OLED UI 屏幕
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_oled_init'] = function (block) {
        defImport('imp_yg_oled', 'from yg_base.oled_ui import OledUI');
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const flip = F(block, 'FLIP', 'False');
        return v + ' = OledUI(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', flip=' + flip + ', strict=False)\n';
    };

    gen.forBlock['yg_base_oled_init_mux'] = function (block) {
        defImport('imp_yg_oled', 'from yg_base.oled_ui import OledUI');
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '2');
        const flip = F(block, 'FLIP', 'False');
        return v + ' = OledUI(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), flip=' + flip + ', strict=False)\n';
    };

    gen.forBlock['yg_base_oled_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const ver = pyStr(F(block, 'VER', 'v2.0.0'));
        const bri = V(block, 'BRI', 128);
        const sp = F(block, 'SPLASH', 'True');
        return 'if ' + v + '.available:\n' +
            gen.INDENT + v + '.configure(version=' + ver + ', contrast=' + bri + ', show_splash=' + sp + ')\n';
    };

    gen.forBlock['yg_base_oled_ctrl'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const act = F(block, 'ACT', 'start');
        return 'if ' + v + '.available:\n' + gen.INDENT + v + '.' + act + '()\n';
    };

    gen.forBlock['yg_base_oled_lines'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const l1 = V(block, 'L1', "'READY'");
        const l2 = V(block, 'L2', "'yugege v2.0'");
        const l3 = V(block, 'L3', "''");
        return 'if ' + v + '.available:\n' + gen.INDENT + v + '.set_lines(' + l1 + ', ' + l2 + ', ' + l3 + ')\n';
    };

    gen.forBlock['yg_base_oled_sync'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const vbat = V(block, 'VBAT', 7.4);
        const yaw = V(block, 'YAW', 0);
        const spd = V(block, 'SPD', 0);
        const col = pyStr(F(block, 'COLOR', 'READY'));
        return 'if ' + v + '.available:\n' +
            gen.INDENT + v + '.sync_state(vbat=' + vbat + ', yaw=' + yaw + ', speed=' + spd + ', color=' + col + ')\n';
    };

    // -----------------------------------------------------------------
    // 9. 无线通信 (BLE 手柄 + ESP-NOW)
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_pad_init'] = function (block) {
        defImport('imp_yg_pad', 'from yg_base.wireless import GamepadBLE');
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const tgt = pyStr(F(block, 'TARGET', 'CodexPad'));
        return v + ' = GamepadBLE(' + pyStr(v) + ')\n' +
            v + '.init()\n' +
            v + '.configure(target_name=' + tgt + ')\n';
    };

    gen.forBlock['yg_base_pad_connect'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const ms = V(block, 'MS', 5000);
        return v + '.connect(timeout_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_pad_connected'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        return [v + '.is_connected()', ATOMIC];
    };

    gen.forBlock['yg_base_pad_btn'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const btn = pyStr(F(block, 'BTN', 'CROSS'));
        const mode = F(block, 'MODE', 'state');
        const fn = (mode === 'state') ? 'button_state' : mode;
        return [v + '.' + fn + '(' + btn + ')', ATOMIC];
    };

    gen.forBlock['yg_base_pad_axis'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const axis = pyStr(F(block, 'AXIS', 'LY'));
        return [v + '.axis_value(' + axis + ')', ATOMIC];
    };

    gen.forBlock['yg_base_espnow_init'] = function (block) {
        defImport('imp_yg_espnow', 'from yg_base.wireless import EspNowNode');
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        const mode = pyStr(F(block, 'MODE', 'p2p'));
        const ch = V(block, 'CH', 1);
        const mac = pyStr(F(block, 'MAC', 'FF:FF:FF:FF:FF:FF').trim() || 'FF:FF:FF:FF:FF:FF');
        return v + ' = EspNowNode(' + pyStr(v) + ')\n' +
            v + '.init(mode=' + mode + ', channel=' + ch + ', peer_mac=' + mac + ')\n';
    };

    gen.forBlock['yg_base_espnow_send'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        const data = V(block, 'DATA', "'GO'");
        return v + '.send(str(' + data + '))\n';
    };

    gen.forBlock['yg_base_espnow_avail'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        return [v + '.available()', ATOMIC];
    };

    gen.forBlock['yg_base_espnow_read'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        return [v + '.read()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 10. 外接独立电机 MotorExt
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_ext_init'] = function (block) {
        defImport('imp_yg_ext_motor', 'from yg_base.motor_ext import MotorExt');
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const chip = pyStr(F(block, 'CHIP', 'at8236'));
        const in1 = V(block, 'IN1', 10);
        const in2 = V(block, 'IN2', 11);
        const ea = V(block, 'EA', -1);
        const eb = V(block, 'EB', -1);
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return v + ' = MotorExt(' + pyStr(v) + ')\n' +
            v + '.init(driver_chip=' + chip + ', in1=' + in1 + ', in2=' + in2 + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ')\n';
    };

    gen.forBlock['yg_base_ext_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const dir = F(block, 'DIR', '1');
        const einv = F(block, 'EINV', '1');
        const tpr = V(block, 'TPR', 1060.8);
        const dz = V(block, 'DZ', 25);
        const fk = V(block, 'FK', 2.4);
        return v + '.configure(direction=' + dir + ', ticks_per_rev=' + tpr + ', enc_invert=' + einv + ', ff_deadzone=' + dz + ', ff_k=' + fk + ')\n';
    };

    gen.forBlock['yg_base_ext_run_pct'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const pct = V(block, 'PCT', 50);
        return v + '.set_pct(' + pct + ')\n';
    };

    gen.forBlock['yg_base_ext_stop'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const act = F(block, 'ACT', 'brake');
        if (act === 'clear') return v + '.clear_ticks()\n';
        if (act === 'coast') return v + '.stop(brake=False)\n';
        return v + '.stop(brake=True)\n';
    };

    gen.forBlock['yg_base_ext_calib_ff'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        return v + '.calibrate_ff()\n';
    };

    gen.forBlock['yg_base_ext_run_rpm'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const rpm = V(block, 'RPM', 60);
        const ms = V(block, 'MS', 1000);
        return v + '.run_rpm(' + rpm + ', duration_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_ext_ticks'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        return [v + '.read_ticks()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 11. 系统与 RTOS
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_set_debug'] = function (block) {
        defImport('imp_yg_debug_log', 'from yg_hal.debug_log import set_debug');
        const en = F(block, 'EN', 'True');
        return 'set_debug(' + (en === 'False' ? 'False' : 'True') + ')\n';
    };

    gen.forBlock['yg_base_sleep_ms'] = function (block) {
        defImport('imp_yg_sleep_ms', 'from yg_hal.compat import sleep_ms');
        const ms = V(block, 'MS', 100);
        return 'sleep_ms(' + ms + ')\n';
    };

    gen.forBlock['yg_base_ticks_ms'] = function (block) {
        defImport('imp_yg_ticks_ms', 'from yg_hal.compat import ticks_ms');
        return ['ticks_ms()', ATOMIC];
    };

    gen.forBlock['yg_base_rtos_init'] = function (block) {
        defImport('imp_yg_rtos', 'from yg_base.rtos import RtosManager');
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        return v + ' = RtosManager(' + pyStr(v) + ')\n' + v + '.init()\n';
    };

    gen.forBlock['yg_base_rtos_task'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const stack = V(block, 'STACK', 8192);
        const body = gen.statementToCode(block, 'DO');
        const bodyCode = (body && body.trim()) ? body : (gen.INDENT + 'pass\n');
        _taskSeq += 1;
        const fnName = '_yg_rtos_task_' + _taskSeq;
        return 'def ' + fnName + '():\n' + bodyCode +
            v + '.task_start(' + fnName + ', stack_size=' + stack + ')\n';
    };

    gen.forBlock['yg_base_rtos_queue_create'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(block, 'QNAME', 'q0'), 'q0');
        const sz = V(block, 'SZ', 16);
        return q + ' = ' + v + '.queue_create(maxsize=' + sz + ')\n';
    };

    gen.forBlock['yg_base_rtos_queue_send'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(block, 'QNAME', 'q0'), 'q0');
        const val = V(block, 'VAL', 1);
        const ms = V(block, 'MS', 50);
        return v + '.queue_send(' + q + ', ' + val + ', timeout_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_rtos_queue_recv'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(block, 'QNAME', 'q0'), 'q0');
        const ms = V(block, 'MS', 50);
        return [v + '.queue_receive(' + q + ', timeout_ms=' + ms + ')[1]', ATOMIC];
    };
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens["yugege-base-v2"] = 79;
})(window);
