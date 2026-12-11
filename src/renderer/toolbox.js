/**
 * BlockForge - 工具箱层
 * 根据板卡描述（boards/*.json 的 categories + features）动态组装工具箱。
 */
(function (global) {
  'use strict';

  /** 仅特定底盘形态显示的积木（profile.chassisKind） */
  var CHASSIS_BLOCK_KIND = {
    bf_car_skid_straight: 'skid',
    bf_car_skid_spin: 'skid',
    bf_car_skid_straight_dist: 'skid',
    bf_car_mecanum_vector: 'mecanum',
    bf_car_mecanum_spin: 'mecanum'
  };

  var FEATURE_FOR_CATEGORY = {
    car_line: 'line',
    car_color: 'color',
    car_oled: 'oled'
  };

  function profileForBoard(board) {
    if (!board || !board.firmwareProfile || !global.BF_PROFILES) return null;
    return global.BF_PROFILES[board.firmwareProfile] || null;
  }

  function chassisKind(board) {
    var p = profileForBoard(board);
    return (p && p.chassisKind) || 'mecanum';
  }

  function blockVisibleOnBoard(board, blockType) {
    var needKind = CHASSIS_BLOCK_KIND[blockType];
    if (needKind && needKind !== chassisKind(board)) return false;
    return true;
  }

  function categoryVisible(board, key) {
    var feat = FEATURE_FOR_CATEGORY[key];
    if (!feat) return true;
    var feats = (board && board.features) || [];
    return feats.indexOf(feat) >= 0;
  }

  function filterCategory(cat, board) {
    if (!cat || !cat.contents) return cat;
    var contents = cat.contents.filter(function (item) {
      if (!item || item.kind !== 'block' || !item.type) return true;
      return blockVisibleOnBoard(board, item.type);
    });
    if (!contents.length) return null;
    var copy = {};
    Object.keys(cat).forEach(function (k) {
      copy[k] = k === 'contents' ? contents : cat[k];
    });
    return copy;
  }

  var CATEGORIES = {
    setup: {
      kind: 'category', name: '程序结构', colour: '#0f9d9d',
      contents: [
        { kind: 'block', type: 'bf_setup' },
        { kind: 'block', type: 'bf_loop' }
      ]
    },
    io: {
      kind: 'category', name: '硬件 IO', colour: '#0f9d9d',
      contents: [
        { kind: 'block', type: 'bf_pin_mode' },
        { kind: 'block', type: 'bf_digital_write' },
        { kind: 'block', type: 'bf_digital_read' },
        { kind: 'block', type: 'bf_analog_read' },
        { kind: 'block', type: 'bf_pwm_write' },
        { kind: 'block', type: 'bf_delay' }
      ]
    },
    serial: {
      kind: 'category', name: '串口通信', colour: '#4a90d9',
      contents: [
        { kind: 'block', type: 'bf_serial_begin' },
        { kind: 'block', type: 'bf_serial_print' },
        { kind: 'block', type: 'bf_serial_plot' },
        { kind: 'block', type: 'bf_serial_available' },
        { kind: 'block', type: 'bf_serial_read' }
      ]
    },
    network: {
      kind: 'category', name: '网络 WiFi', colour: '#7d5ba6',
      contents: [
        { kind: 'block', type: 'bf_wifi_connect' },
        { kind: 'block', type: 'bf_wifi_connected' },
        { kind: 'block', type: 'bf_wifi_ip' },
        { kind: 'block', type: 'bf_wifi_rssi' },
        { kind: 'block', type: 'bf_http_get' },
        { kind: 'block', type: 'bf_http_post' },
        { kind: 'block', type: 'bf_http_code' }
      ]
    },
    mqtt: {
      kind: 'category', name: 'MQTT 物联网', colour: '#2c7a7b',
      contents: [
        { kind: 'block', type: 'bf_mqtt_connect' },
        { kind: 'block', type: 'bf_mqtt_connected' },
        { kind: 'block', type: 'bf_mqtt_publish' },
        { kind: 'block', type: 'bf_mqtt_subscribe' },
        { kind: 'block', type: 'bf_mqtt_loop' },
        { kind: 'block', type: 'bf_mqtt_topic' },
        { kind: 'block', type: 'bf_mqtt_payload' }
      ]
    },
    control: {
      kind: 'category', name: '控制', colour: '#b06ab3',
      contents: [
        { kind: 'block', type: 'controls_if' },
        { kind: 'block', type: 'controls_repeat_ext' },
        { kind: 'block', type: 'controls_whileUntil' },
        { kind: 'block', type: 'controls_for' },
        { kind: 'block', type: 'controls_flow_statements' }
      ]
    },
    logic: {
      kind: 'category', name: '逻辑', colour: '#4a90d9',
      contents: [
        { kind: 'block', type: 'logic_compare' },
        { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_negate' },
        { kind: 'block', type: 'logic_boolean' }
      ]
    },
    math: {
      kind: 'category', name: '数学', colour: '#5b8c5a',
      contents: [
        { kind: 'block', type: 'math_number' },
        { kind: 'block', type: 'math_arithmetic' },
        { kind: 'block', type: 'math_single' },
        { kind: 'block', type: 'math_round' },
        { kind: 'block', type: 'math_modulo' },
        { kind: 'block', type: 'math_random_int' },
        { kind: 'block', type: 'bf_map' },
        { kind: 'block', type: 'bf_constrain' }
      ]
    },
    text: {
      kind: 'category', name: '文本', colour: '#a5745b',
      contents: [
        { kind: 'block', type: 'text' },
        { kind: 'block', type: 'text_join' },
        { kind: 'block', type: 'text_length' }
      ]
    },
    variables: {
      kind: 'category', name: '变量', custom: 'VARIABLE', categorystyle: 'variable_category'
    },
    car_structure: {
      kind: 'category', name: 'ESP32-S3 · 程序', colour: '#0f9d9d',
      contents: [
        { kind: 'block', type: 'bf_car_setup' },
        { kind: 'block', type: 'bf_car_forever' },
        { kind: 'block', type: 'bf_car_robot_init' },
        { kind: 'block', type: 'bf_car_sleep_ms' }
      ]
    },
    car_led: {
      kind: 'category', name: 'ESP32-S3 · 彩灯', colour: '#e67e22',
      contents: [
        { kind: 'block', type: 'bf_car_led_preset' },
        { kind: 'block', type: 'bf_car_led_rgb' },
        { kind: 'block', type: 'bf_car_led_off' }
      ]
    },
    car_motor: {
      kind: 'category', name: 'ESP32-S3 · 电机', colour: '#2980b9',
      contents: [
        { kind: 'block', type: 'bf_car_motor_pct' },
        { kind: 'block', type: 'bf_car_motor_stop' },
        { kind: 'block', type: 'bf_car_diff_drive' },
        { kind: 'block', type: 'bf_car_all_stop' }
      ]
    },
    car_motion: {
      kind: 'category', name: 'ESP32-S3 · 运动', colour: '#16a085',
      contents: [
        { kind: 'block', type: 'bf_car_mecanum_vector' },
        { kind: 'block', type: 'bf_car_mecanum_spin' },
        { kind: 'block', type: 'bf_car_skid_straight' },
        { kind: 'block', type: 'bf_car_skid_spin' },
        { kind: 'block', type: 'bf_car_skid_straight_dist' }
      ]
    },
    car_line: {
      kind: 'category', name: 'ESP32-S3 · 寻迹', colour: '#27ae60',
      contents: [
        { kind: 'block', type: 'bf_car_line_init' },
        { kind: 'block', type: 'bf_car_line_on' },
        { kind: 'block', type: 'bf_car_line_cross' },
        { kind: 'block', type: 'bf_car_line_error' },
        { kind: 'block', type: 'bf_car_line_mask' }
      ]
    },
    car_input: {
      kind: 'category', name: 'ESP32-S3 · 按键', colour: '#8e44ad',
      contents: [
        { kind: 'block', type: 'bf_car_key_pressed' },
        { kind: 'block', type: 'bf_car_any_key' },
        { kind: 'block', type: 'bf_car_wait_key' }
      ]
    },
    car_sound: {
      kind: 'category', name: 'ESP32-S3 · 蜂鸣', colour: '#c0392b',
      contents: [
        { kind: 'block', type: 'bf_car_beep' },
        { kind: 'block', type: 'bf_car_tone_preset' }
      ]
    },
    car_sense: {
      kind: 'category', name: 'ESP32-S3 · 传感', colour: '#27ae60',
      contents: [
        { kind: 'block', type: 'bf_car_battery' },
        { kind: 'block', type: 'bf_car_yaw' },
        { kind: 'block', type: 'bf_car_yaw_reset' },
        { kind: 'block', type: 'bf_car_encoder' },
        { kind: 'block', type: 'bf_car_encoder_clear' }
      ]
    },
    car_color: {
      kind: 'category', name: 'ESP32-S3 · 颜色', colour: '#9b59b6',
      contents: [
        { kind: 'block', type: 'bf_car_color_init' },
        { kind: 'block', type: 'bf_car_color_is' },
        { kind: 'block', type: 'bf_car_color_name' }
      ]
    },
    car_oled: {
      kind: 'category', name: 'ESP32-S3 · 屏幕', colour: '#34495e',
      contents: [
        { kind: 'block', type: 'bf_car_oled_init' },
        { kind: 'block', type: 'bf_car_oled_text' }
      ]
    },
    car_debug: {
      kind: 'category', name: 'ESP32-S3 · 调试', colour: '#4a90d9',
      contents: [
        { kind: 'block', type: 'bf_car_print' },
        { kind: 'block', type: 'text' }
      ]
    }
  };

  /** 按板卡声明的类别顺序组装工具箱 */
  function buildToolbox(board) {
    var wanted = (board && board.categories) || ['setup', 'io', 'serial', 'control', 'logic', 'math', 'text', 'variables'];
    var cats = [];
    wanted.forEach(function (key) {
      if (!categoryVisible(board, key)) return;
      var raw = CATEGORIES[key];
      if (!raw) return;
      var filtered = filterCategory(raw, board);
      if (filtered) cats.push(filtered);
    });
    return { kind: 'categoryToolbox', contents: cats };
  }

  global.BF = global.BF || {};
  global.BF.buildToolbox = buildToolbox;
  global.BF.allCategories = CATEGORIES;
  global.BF.chassisKind = chassisKind;
})(window);