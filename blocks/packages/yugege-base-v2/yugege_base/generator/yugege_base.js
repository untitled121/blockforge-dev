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
                const thirdPartyLib = pathTool.join(Env.boardDirPath, 'libraries/ThirdParty/yugege_base/lib');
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
        const c = P.valueToCode(block, name, P.ORDER_ATOMIC);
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
        P.definitions_[key] = stmt;
    };

    let _taskSeq = 0;

    // -----------------------------------------------------------------
    // 1. PCA9546 与 GPIO 守卫
    // -----------------------------------------------------------------
    P.forBlock.yg_base_mux_init = function () {
        defImport('imp_yg_pca9546', 'from yg_hal.pca9546 import PCA9546');
        const v = sanitizeId(F(this, 'NAME', 'mux0'), 'mux0');
        const bid = F(this, 'I2C_ID', '0');
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        const addr = F(this, 'ADDR', '0x70');
        return v + ' = PCA9546(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ')\n';
    };

    P.forBlock.yg_base_mux_select = function () {
        const v = sanitizeId(F(this, 'NAME', 'mux0'), 'mux0');
        const ch = F(this, 'CH', '0');
        return v + '.select_channel(' + ch + ')\n';
    };

    P.forBlock.yg_base_mux_disable = function () {
        const v = sanitizeId(F(this, 'NAME', 'mux0'), 'mux0');
        return v + '.disable_all()\n';
    };

    P.forBlock.yg_base_mux_channel = function () {
        const v = sanitizeId(F(this, 'NAME', 'mux0'), 'mux0');
        const ch = F(this, 'CH', '0');
        return [v + '.channel(' + ch + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_gpio_allocations = function () {
        defImport('imp_yg_gpio_guard', 'from yg_hal.gpio_guard import gpio_guard');
        return ['gpio_guard.list_allocations()', P.ORDER_ATOMIC];
    };

    // -----------------------------------------------------------------
    // 2. 按键 · RGB · 蜂鸣器
    // -----------------------------------------------------------------
    P.forBlock.yg_base_keys_init = function () {
        defImport('imp_yg_keys', 'from yg_base.keys import Keys');
        const v = sanitizeId(F(this, 'NAME', 'keys0'), 'keys0');
        const mapping = parseKeyMap(F(this, 'MAP', 'KEY1:35,KEY2:36,KEY3:37'));
        const active = F(this, 'ACTIVE', '0');
        return v + ' = Keys(' + pyStr(v) + ')\n' +
            v + '.init(' + mapping + ', active_level=' + active + ')\n';
    };

    P.forBlock.yg_base_keys_cfg = function () {
        const v = sanitizeId(F(this, 'NAME', 'keys0'), 'keys0');
        const deb = V(this, 'DEB', 30);
        const dbl = V(this, 'DBL', 280);
        const lng = V(this, 'LNG', 800);
        return v + '.configure(debounce_ms=' + deb + ', double_click_ms=' + dbl + ', long_press_ms=' + lng + ')\n';
    };

    P.forBlock.yg_base_keys_is_down = function () {
        const v = sanitizeId(F(this, 'NAME', 'keys0'), 'keys0');
        const kn = pyStr(F(this, 'KEY', 'KEY1'));
        return [v + '.is_down(' + kn + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_keys_is_pressed = function () {
        defImport('imp_yg_keyreg', 'from yg_base.keys import KeyRegistry');
        const kn = pyStr(F(this, 'KEY', 'KEY5'));
        return ['KeyRegistry.is_pressed(' + kn + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_keys_check_event = function () {
        const v = sanitizeId(F(this, 'NAME', 'keys0'), 'keys0');
        const kn = pyStr(F(this, 'KEY', 'KEY1'));
        const ev = pyStr(F(this, 'EVT', 'single'));
        return [v + '.check_event(' + kn + ', ' + ev + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_keys_wait_press = function () {
        const v = sanitizeId(F(this, 'NAME', 'keys0'), 'keys0');
        const raw = F(this, 'KEY', 'KEY1').trim();
        const arg = raw ? pyStr(raw) : 'None';
        return v + '.wait_press(' + arg + ')\n';
    };

    P.forBlock.yg_base_rgb_init = function () {
        defImport('imp_yg_rgb', 'from yg_base.rgb import StatusRGB');
        const v = sanitizeId(F(this, 'NAME', 'rgb0'), 'rgb0');
        const pin = V(this, 'PIN', 48);
        const cnt = V(this, 'CNT', 1);
        return v + ' = StatusRGB(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ', count=' + cnt + ')\n';
    };

    P.forBlock.yg_base_rgb_preset = function () {
        const v = sanitizeId(F(this, 'NAME', 'rgb0'), 'rgb0');
        const col = pyStr(F(this, 'COLOR', '红色'));
        const bri = V(this, 'BRI', 100);
        return v + '.set_preset(' + col + ', brightness=' + bri + ')\n';
    };

    P.forBlock.yg_base_rgb_color = function () {
        const v = sanitizeId(F(this, 'NAME', 'rgb0'), 'rgb0');
        const r = V(this, 'R', 255);
        const g = V(this, 'G', 120);
        const b = V(this, 'B', 0);
        const bri = V(this, 'BRI', 100);
        return v + '.set_color(' + r + ', ' + g + ', ' + b + ', brightness=' + bri + ')\n';
    };

    P.forBlock.yg_base_buz_init = function () {
        defImport('imp_yg_buz', 'from yg_base.buzzer import Buzzer');
        const v = sanitizeId(F(this, 'NAME', 'buz0'), 'buz0');
        const pin = V(this, 'PIN', 14);
        const freq = V(this, 'FREQ', 3000);
        return v + ' = Buzzer(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ')\n' +
            v + '.configure(default_freq=' + freq + ')\n';
    };

    P.forBlock.yg_base_buz_beep = function () {
        const v = sanitizeId(F(this, 'NAME', 'buz0'), 'buz0');
        const freq = V(this, 'FREQ', 2800);
        const ms = V(this, 'MS', 50);
        return v + '.beep(freq=' + freq + ', duration_ms=' + ms + ')\n';
    };

    P.forBlock.yg_base_buz_preset = function () {
        const v = sanitizeId(F(this, 'NAME', 'buz0'), 'buz0');
        const p = F(this, 'PRESET', 'success');
        if (p === 'click') return v + '.beep(freq=2800, duration_ms=20)\n';
        return v + '.' + p + '()\n';
    };

    // -----------------------------------------------------------------
    // 3. 电池监测
    // -----------------------------------------------------------------
    P.forBlock.yg_base_bat_init_ph = function () {
        defImport('imp_yg_bat', 'from yg_base.battery import BatteryMonitor');
        const v = sanitizeId(F(this, 'NAME', 'bat0'), 'bat0');
        return v + ' = BatteryMonitor(' + pyStr(v) + ")\n" + v + ".init(mode='placeholder')\n";
    };

    P.forBlock.yg_base_bat_init_adc = function () {
        defImport('imp_yg_bat', 'from yg_base.battery import BatteryMonitor');
        const v = sanitizeId(F(this, 'NAME', 'bat0'), 'bat0');
        const pin = V(this, 'PIN', 7);
        const div = V(this, 'DIV', 4.0);
        const lowv = V(this, 'LOW_V', 6.8);
        return v + ' = BatteryMonitor(' + pyStr(v) + ")\n" +
            v + ".init(mode='adc', pin=" + pin + ')\n' +
            v + '.configure(divider_ratio=' + div + ', low_voltage=' + lowv + ')\n';
    };

    P.forBlock.yg_base_bat_voltage = function () {
        const v = sanitizeId(F(this, 'NAME', 'bat0'), 'bat0');
        return [v + '.read_voltage()', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_bat_is_low = function () {
        const v = sanitizeId(F(this, 'NAME', 'bat0'), 'bat0');
        return [v + '.is_low()', P.ORDER_ATOMIC];
    };

    // -----------------------------------------------------------------
    // 4. 陀螺仪 MPU6050
    // -----------------------------------------------------------------
    P.forBlock.yg_base_imu_init = function () {
        defImport('imp_yg_imu', 'from yg_base.mpu6050 import MPU6050');
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const bid = F(this, 'I2C_ID', '0');
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        const addr = F(this, 'ADDR', '0x68');
        return v + ' = MPU6050(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', required=False)\n';
    };

    P.forBlock.yg_base_imu_init_mux = function () {
        defImport('imp_yg_imu', 'from yg_base.mpu6050 import MPU6050');
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const mux = sanitizeId(F(this, 'MUX', 'mux0'), 'mux0');
        const ch = F(this, 'CH', '0');
        const addr = F(this, 'ADDR', '0x68');
        return v + ' = MPU6050(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), addr=' + addr + ', required=False)\n';
    };

    P.forBlock.yg_base_imu_cfg = function () {
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const scale = V(this, 'SCALE', 1.0);
        const up = F(this, 'UPSIDE', 'False');
        const coef = V(this, 'COEF', 0.98);
        return v + '.configure(gyro_scale=' + scale + ', upside_down=' + up + ', filter_coef=' + coef + ')\n';
    };

    P.forBlock.yg_base_imu_zero = function () {
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const samples = V(this, 'SAMPLES', 500);
        return v + '.calibrate_zero(samples=' + samples + ')\n';
    };

    P.forBlock.yg_base_imu_reset_yaw = function () {
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const ang = V(this, 'ANGLE', 0);
        return v + '.reset_yaw(' + ang + ')\n';
    };

    P.forBlock.yg_base_imu_update = function () {
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        return v + '.update()\n';
    };

    P.forBlock.yg_base_imu_get = function () {
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const fld = F(this, 'FIELD', 'yaw');
        if (fld === 'yaw') return [v + '.get_yaw()', P.ORDER_ATOMIC];
        if (fld === 'yaw_raw') return [v + ".get_yaw_wrapped('raw')", P.ORDER_ATOMIC];
        if (fld === 'gz') return [v + '.get_gyro_z()', P.ORDER_ATOMIC];
        if (fld === 'roll') return [v + '.get_roll()', P.ORDER_ATOMIC];
        return [v + '.get_pitch()', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_imu_calib_manual = function () {
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const tgt = V(this, 'TARGET', 360);
        const okKey = F(this, 'OK_KEY', 'KEY1').trim();
        const escKey = F(this, 'ESC_KEY', 'KEY5').trim();
        const escArg = escKey ? (', cancel_key=' + pyStr(escKey)) : '';
        return v + '.calibrate_manual_by_keys(target_deg=' + tgt + ', confirm_key=' + pyStr(okKey || 'KEY1') + escArg + ')\n';
    };

    P.forBlock.yg_base_imu_file_io = function () {
        defImport('imp_yg_calib_store', 'from yg_hal.calib_store import load_json, save_json');
        const act = F(this, 'ACT', 'load');
        const v = sanitizeId(F(this, 'NAME', 'imu'), 'imu');
        const path = pyStr(F(this, 'PATH', 'imu_calib.json').trim() || 'imu_calib.json');
        if (act === 'save') {
            return 'save_json(' + path + ", {'gyro_scale': " + v + ".gyro_scale, 'upside_down': " + v + '.upside_down})\n';
        }
        return '_imu_cfg = load_json(' + path + ')\n' +
            v + ".configure(gyro_scale=float(_imu_cfg.get('gyro_scale', 1.0)), upside_down=bool(_imu_cfg.get('upside_down', False)))\n";
    };

    // -----------------------------------------------------------------
    // 5. 激光测距 TOF050C
    // -----------------------------------------------------------------
    P.forBlock.yg_base_tof_init = function () {
        defImport('imp_yg_tof', 'from yg_base.tof050c import TOF050C');
        const v = sanitizeId(F(this, 'NAME', 'tof_front'), 'tof_front');
        const bid = F(this, 'I2C_ID', '1');
        const sda = V(this, 'SDA', 9);
        const scl = V(this, 'SCL', 8);
        const addr = F(this, 'ADDR', '0x29').trim() || '0x29';
        return v + ' = TOF050C(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', required=False)\n';
    };

    P.forBlock.yg_base_tof_init_mux = function () {
        defImport('imp_yg_tof', 'from yg_base.tof050c import TOF050C');
        const v = sanitizeId(F(this, 'NAME', 'tof_front'), 'tof_front');
        const mux = sanitizeId(F(this, 'MUX', 'mux0'), 'mux0');
        const ch = F(this, 'CH', '0');
        const addr = F(this, 'ADDR', '0x29').trim() || '0x29';
        return v + ' = TOF050C(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), addr=' + addr + ', required=False)\n';
    };

    P.forBlock.yg_base_tof_cfg = function () {
        const v = sanitizeId(F(this, 'NAME', 'tof_front'), 'tof_front');
        const sc = F(this, 'SCALE', '2');
        const off = V(this, 'OFF', 0);
        return v + '.configure(scaling=' + sc + ', offset_mm=' + off + ')\n';
    };

    P.forBlock.yg_base_tof_read_mm = function () {
        const v = sanitizeId(F(this, 'NAME', 'tof_front'), 'tof_front');
        return [v + '.read_mm()', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_tof_read_sample = function () {
        const v = sanitizeId(F(this, 'NAME', 'tof_front'), 'tof_front');
        const idx = F(this, 'IDX', '0');
        return [v + '.read_sample()[' + idx + ']', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_tof_flag = function () {
        const v = sanitizeId(F(this, 'NAME', 'tof_front'), 'tof_front');
        const k = F(this, 'KIND', 'valid');
        if (k === 'overflow') return [v + '.is_near_overflow()', P.ORDER_ATOMIC];
        if (k === 'clear') return [v + '.is_clear()', P.ORDER_ATOMIC];
        return [v + '.is_valid()', P.ORDER_ATOMIC];
    };

    // -----------------------------------------------------------------
    // 6. 颜色识别 TCS34725
    // -----------------------------------------------------------------
    P.forBlock.yg_base_color_init = function () {
        defImport('imp_yg_color', 'from yg_base.color_tcs import ColorTCS');
        const v = sanitizeId(F(this, 'NAME', 'color0'), 'color0');
        const bid = F(this, 'I2C_ID', '0');
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        const led = V(this, 'LED', -1);
        const ledExpr = '(None if int(' + led + ') < 0 else int(' + led + '))';
        return v + ' = ColorTCS(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', led_pin=' + ledExpr + ', strict=False)\n';
    };

    P.forBlock.yg_base_color_init_mux = function () {
        defImport('imp_yg_color', 'from yg_base.color_tcs import ColorTCS');
        const v = sanitizeId(F(this, 'NAME', 'color0'), 'color0');
        const mux = sanitizeId(F(this, 'MUX', 'mux0'), 'mux0');
        const ch = F(this, 'CH', '1');
        const led = V(this, 'LED', -1);
        const ledExpr = '(None if int(' + led + ') < 0 else int(' + led + '))';
        return v + ' = ColorTCS(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), led_pin=' + ledExpr + ', strict=False)\n';
    };

    P.forBlock.yg_base_color_cfg = function () {
        const v = sanitizeId(F(this, 'NAME', 'color0'), 'color0');
        const kr = V(this, 'KR', 1.0);
        const kg = V(this, 'KG', 1.0);
        const kb = V(this, 'KB', 1.0);
        return v + '.configure(kr=' + kr + ', kg=' + kg + ', kb=' + kb + ')\n';
    };

    P.forBlock.yg_base_color_calib_white = function () {
        const v = sanitizeId(F(this, 'NAME', 'color0'), 'color0');
        const samples = V(this, 'SAMPLES', 5);
        return v + '.calibrate_white(samples=' + samples + ')\n';
    };

    P.forBlock.yg_base_color_read = function () {
        const v = sanitizeId(F(this, 'NAME', 'color0'), 'color0');
        const fld = F(this, 'FIELD', 'name');
        if (fld === 'r') return [v + '.read_rgb()[0]', P.ORDER_ATOMIC];
        if (fld === 'g') return [v + '.read_rgb()[1]', P.ORDER_ATOMIC];
        if (fld === 'b') return [v + '.read_rgb()[2]', P.ORDER_ATOMIC];
        if (fld === 'name_cn') return [v + ".detect_color()['name_cn']", P.ORDER_ATOMIC];
        return [v + '.detect_color_name()', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_color_is = function () {
        const v = sanitizeId(F(this, 'NAME', 'color0'), 'color0');
        const tgt = pyStr(F(this, 'TGT', 'RED'));
        return [v + '.is_color(' + tgt + ')', P.ORDER_ATOMIC];
    };

    // -----------------------------------------------------------------
    // 7. 圆形灯环 WS2812
    // -----------------------------------------------------------------
    P.forBlock.yg_base_ring_init = function () {
        defImport('imp_yg_ring', 'from yg_base.ring_ws2812 import RingWS2812');
        const v = sanitizeId(F(this, 'NAME', 'ring0'), 'ring0');
        const pin = V(this, 'PIN', 21);
        const cnt = V(this, 'CNT', 16);
        return v + ' = RingWS2812(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ', num_leds=' + cnt + ')\n';
    };

    P.forBlock.yg_base_ring_cfg = function () {
        const v = sanitizeId(F(this, 'NAME', 'ring0'), 'ring0');
        const bri = V(this, 'BRI', 50);
        const off = V(this, 'OFF', 0);
        const cw = F(this, 'CW', 'True');
        return v + '.configure(brightness=' + bri + ', offset=' + off + ', clockwise=' + cw + ')\n';
    };

    P.forBlock.yg_base_ring_fill = function () {
        const v = sanitizeId(F(this, 'NAME', 'ring0'), 'ring0');
        const col = pyStr(F(this, 'COLOR', '蓝色'));
        return v + '.fill(' + col + ')\n' + v + '.show()\n';
    };

    P.forBlock.yg_base_ring_angle = function () {
        const v = sanitizeId(F(this, 'NAME', 'ring0'), 'ring0');
        const ang = V(this, 'ANG', 0);
        const w = V(this, 'W', 1);
        const col = pyStr(F(this, 'COLOR', '青色'));
        return v + '.set_angle(' + ang + ', ' + col + ', width=' + w + ')\n';
    };

    P.forBlock.yg_base_ring_half = function () {
        const v = sanitizeId(F(this, 'NAME', 'ring0'), 'ring0');
        const side = pyStr(F(this, 'SIDE', 'front'));
        const col = pyStr(F(this, 'COLOR', '白色'));
        return v + '.set_half(' + side + ', ' + col + ')\n';
    };

    P.forBlock.yg_base_ring_bar = function () {
        const v = sanitizeId(F(this, 'NAME', 'ring0'), 'ring0');
        const val = V(this, 'VAL', 50);
        const mx = V(this, 'MAX', 100);
        return v + '.bar_meter(' + val + ', ' + mx + ')\n';
    };

    P.forBlock.yg_base_ring_step = function () {
        const v = sanitizeId(F(this, 'NAME', 'ring0'), 'ring0');
        const fx = F(this, 'FX', 'spinner');
        const step = V(this, 'STEP', 2);
        if (fx === 'rainbow') return v + '.rainbow_step(step=' + step + ')\n';
        return v + '.spinner_step(step=' + step + ')\n';
    };

    // -----------------------------------------------------------------
    // 8. 按需 OLED UI 屏幕
    // -----------------------------------------------------------------
    P.forBlock.yg_base_oled_init = function () {
        defImport('imp_yg_oled', 'from yg_base.oled_ui import OledUI');
        const v = sanitizeId(F(this, 'NAME', 'oled0'), 'oled0');
        const bid = F(this, 'I2C_ID', '0');
        const sda = V(this, 'SDA', 20);
        const scl = V(this, 'SCL', 19);
        const flip = F(this, 'FLIP', 'False');
        return v + ' = OledUI(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', flip=' + flip + ', strict=False)\n';
    };

    P.forBlock.yg_base_oled_init_mux = function () {
        defImport('imp_yg_oled', 'from yg_base.oled_ui import OledUI');
        const v = sanitizeId(F(this, 'NAME', 'oled0'), 'oled0');
        const mux = sanitizeId(F(this, 'MUX', 'mux0'), 'mux0');
        const ch = F(this, 'CH', '2');
        const flip = F(this, 'FLIP', 'False');
        return v + ' = OledUI(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), flip=' + flip + ', strict=False)\n';
    };

    P.forBlock.yg_base_oled_cfg = function () {
        const v = sanitizeId(F(this, 'NAME', 'oled0'), 'oled0');
        const ver = pyStr(F(this, 'VER', 'v2.0.0'));
        const bri = V(this, 'BRI', 128);
        const sp = F(this, 'SPLASH', 'True');
        return 'if ' + v + '.available:\n' +
            P.INDENT + v + '.configure(version=' + ver + ', contrast=' + bri + ', show_splash=' + sp + ')\n';
    };

    P.forBlock.yg_base_oled_ctrl = function () {
        const v = sanitizeId(F(this, 'NAME', 'oled0'), 'oled0');
        const act = F(this, 'ACT', 'start');
        return 'if ' + v + '.available:\n' + P.INDENT + v + '.' + act + '()\n';
    };

    P.forBlock.yg_base_oled_lines = function () {
        const v = sanitizeId(F(this, 'NAME', 'oled0'), 'oled0');
        const l1 = V(this, 'L1', "'READY'");
        const l2 = V(this, 'L2', "'yugege v2.0'");
        const l3 = V(this, 'L3', "''");
        return 'if ' + v + '.available:\n' + P.INDENT + v + '.set_lines(' + l1 + ', ' + l2 + ', ' + l3 + ')\n';
    };

    P.forBlock.yg_base_oled_sync = function () {
        const v = sanitizeId(F(this, 'NAME', 'oled0'), 'oled0');
        const vbat = V(this, 'VBAT', 7.4);
        const yaw = V(this, 'YAW', 0);
        const spd = V(this, 'SPD', 0);
        const col = pyStr(F(this, 'COLOR', 'READY'));
        return 'if ' + v + '.available:\n' +
            P.INDENT + v + '.sync_state(vbat=' + vbat + ', yaw=' + yaw + ', speed=' + spd + ', color=' + col + ')\n';
    };

    // -----------------------------------------------------------------
    // 9. 无线通信 (BLE 手柄 + ESP-NOW)
    // -----------------------------------------------------------------
    P.forBlock.yg_base_pad_init = function () {
        defImport('imp_yg_pad', 'from yg_base.wireless import GamepadBLE');
        const v = sanitizeId(F(this, 'NAME', 'pad0'), 'pad0');
        const tgt = pyStr(F(this, 'TARGET', 'CodexPad'));
        return v + ' = GamepadBLE(' + pyStr(v) + ')\n' +
            v + '.init()\n' +
            v + '.configure(target_name=' + tgt + ')\n';
    };

    P.forBlock.yg_base_pad_connect = function () {
        const v = sanitizeId(F(this, 'NAME', 'pad0'), 'pad0');
        const ms = V(this, 'MS', 5000);
        return v + '.connect(timeout_ms=' + ms + ')\n';
    };

    P.forBlock.yg_base_pad_connected = function () {
        const v = sanitizeId(F(this, 'NAME', 'pad0'), 'pad0');
        return [v + '.is_connected()', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_pad_btn = function () {
        const v = sanitizeId(F(this, 'NAME', 'pad0'), 'pad0');
        const btn = pyStr(F(this, 'BTN', 'CROSS'));
        const mode = F(this, 'MODE', 'state');
        const fn = (mode === 'state') ? 'button_state' : mode;
        return [v + '.' + fn + '(' + btn + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_pad_axis = function () {
        const v = sanitizeId(F(this, 'NAME', 'pad0'), 'pad0');
        const axis = pyStr(F(this, 'AXIS', 'LY'));
        return [v + '.axis_value(' + axis + ')', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_espnow_init = function () {
        defImport('imp_yg_espnow', 'from yg_base.wireless import EspNowNode');
        const v = sanitizeId(F(this, 'NAME', 'esp0'), 'esp0');
        const mode = pyStr(F(this, 'MODE', 'p2p'));
        const ch = V(this, 'CH', 1);
        const mac = pyStr(F(this, 'MAC', 'FF:FF:FF:FF:FF:FF').trim() || 'FF:FF:FF:FF:FF:FF');
        return v + ' = EspNowNode(' + pyStr(v) + ')\n' +
            v + '.init(mode=' + mode + ', channel=' + ch + ', peer_mac=' + mac + ')\n';
    };

    P.forBlock.yg_base_espnow_send = function () {
        const v = sanitizeId(F(this, 'NAME', 'esp0'), 'esp0');
        const data = V(this, 'DATA', "'GO'");
        return v + '.send(str(' + data + '))\n';
    };

    P.forBlock.yg_base_espnow_avail = function () {
        const v = sanitizeId(F(this, 'NAME', 'esp0'), 'esp0');
        return [v + '.available()', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_espnow_read = function () {
        const v = sanitizeId(F(this, 'NAME', 'esp0'), 'esp0');
        return [v + '.read()', P.ORDER_ATOMIC];
    };

    // -----------------------------------------------------------------
    // 10. 外接独立电机 MotorExt
    // -----------------------------------------------------------------
    P.forBlock.yg_base_ext_init = function () {
        defImport('imp_yg_ext_motor', 'from yg_base.motor_ext import MotorExt');
        const v = sanitizeId(F(this, 'NAME', 'arm'), 'arm');
        const chip = pyStr(F(this, 'CHIP', 'at8236'));
        const in1 = V(this, 'IN1', 10);
        const in2 = V(this, 'IN2', 11);
        const ea = V(this, 'EA', -1);
        const eb = V(this, 'EB', -1);
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return v + ' = MotorExt(' + pyStr(v) + ')\n' +
            v + '.init(driver_chip=' + chip + ', in1=' + in1 + ', in2=' + in2 + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ')\n';
    };

    P.forBlock.yg_base_ext_cfg = function () {
        const v = sanitizeId(F(this, 'NAME', 'arm'), 'arm');
        const dir = F(this, 'DIR', '1');
        const einv = F(this, 'EINV', '1');
        const tpr = V(this, 'TPR', 1060.8);
        const dz = V(this, 'DZ', 25);
        const fk = V(this, 'FK', 2.4);
        return v + '.configure(direction=' + dir + ', ticks_per_rev=' + tpr + ', enc_invert=' + einv + ', ff_deadzone=' + dz + ', ff_k=' + fk + ')\n';
    };

    P.forBlock.yg_base_ext_run_pct = function () {
        const v = sanitizeId(F(this, 'NAME', 'arm'), 'arm');
        const pct = V(this, 'PCT', 50);
        return v + '.set_pct(' + pct + ')\n';
    };

    P.forBlock.yg_base_ext_stop = function () {
        const v = sanitizeId(F(this, 'NAME', 'arm'), 'arm');
        const act = F(this, 'ACT', 'brake');
        if (act === 'clear') return v + '.clear_ticks()\n';
        if (act === 'coast') return v + '.stop(brake=False)\n';
        return v + '.stop(brake=True)\n';
    };

    P.forBlock.yg_base_ext_calib_ff = function () {
        const v = sanitizeId(F(this, 'NAME', 'arm'), 'arm');
        return v + '.calibrate_ff()\n';
    };

    P.forBlock.yg_base_ext_run_rpm = function () {
        const v = sanitizeId(F(this, 'NAME', 'arm'), 'arm');
        const rpm = V(this, 'RPM', 60);
        const ms = V(this, 'MS', 1000);
        return v + '.run_rpm(' + rpm + ', duration_ms=' + ms + ')\n';
    };

    P.forBlock.yg_base_ext_ticks = function () {
        const v = sanitizeId(F(this, 'NAME', 'arm'), 'arm');
        return [v + '.read_ticks()', P.ORDER_ATOMIC];
    };

    // -----------------------------------------------------------------
    // 11. 系统与 RTOS
    // -----------------------------------------------------------------
    P.forBlock.yg_base_set_debug = function () {
        defImport('imp_yg_debug_log', 'from yg_hal.debug_log import set_debug');
        const en = F(this, 'EN', 'True');
        return 'set_debug(' + (en === 'False' ? 'False' : 'True') + ')\n';
    };

    P.forBlock.yg_base_sleep_ms = function () {
        defImport('imp_yg_sleep_ms', 'from yg_hal.compat import sleep_ms');
        const ms = V(this, 'MS', 100);
        return 'sleep_ms(' + ms + ')\n';
    };

    P.forBlock.yg_base_ticks_ms = function () {
        defImport('imp_yg_ticks_ms', 'from yg_hal.compat import ticks_ms');
        return ['ticks_ms()', P.ORDER_ATOMIC];
    };

    P.forBlock.yg_base_rtos_init = function () {
        defImport('imp_yg_rtos', 'from yg_base.rtos import RtosManager');
        const v = sanitizeId(F(this, 'NAME', 'rt0'), 'rt0');
        return v + ' = RtosManager(' + pyStr(v) + ')\n' + v + '.init()\n';
    };

    P.forBlock.yg_base_rtos_task = function () {
        const v = sanitizeId(F(this, 'NAME', 'rt0'), 'rt0');
        const stack = V(this, 'STACK', 8192);
        const body = P.statementToCode(this, 'DO');
        const bodyCode = (body && body.trim()) ? body : (P.INDENT + 'pass\n');
        _taskSeq += 1;
        const fnName = '_yg_rtos_task_' + _taskSeq;
        return 'def ' + fnName + '():\n' + bodyCode +
            v + '.task_start(' + fnName + ', stack_size=' + stack + ')\n';
    };

    P.forBlock.yg_base_rtos_queue_create = function () {
        const v = sanitizeId(F(this, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(this, 'QNAME', 'q0'), 'q0');
        const sz = V(this, 'SZ', 16);
        return q + ' = ' + v + '.queue_create(maxsize=' + sz + ')\n';
    };

    P.forBlock.yg_base_rtos_queue_send = function () {
        const v = sanitizeId(F(this, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(this, 'QNAME', 'q0'), 'q0');
        const val = V(this, 'VAL', 1);
        const ms = V(this, 'MS', 50);
        return v + '.queue_send(' + q + ', ' + val + ', timeout_ms=' + ms + ')\n';
    };

    P.forBlock.yg_base_rtos_queue_recv = function () {
        const v = sanitizeId(F(this, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(this, 'QNAME', 'q0'), 'q0');
        const ms = V(this, 'MS', 50);
        return [v + '.queue_receive(' + q + ', timeout_ms=' + ms + ')[1]', P.ORDER_ATOMIC];
    };
})();
