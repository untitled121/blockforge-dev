/**
 * BlockForge - 工具箱层
 * 根据板卡描述（boards/*.json 的 categories 字段）动态组装工具箱，
 * 因此给新硬件适配时不需要改这个文件。
 */
(function (global) {
  'use strict';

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
    }
  };

  /** 按板卡声明的类别顺序组装工具箱 */
  function buildToolbox(board) {
    var wanted = (board && board.categories) || ['setup', 'io', 'serial', 'control', 'logic', 'math', 'text', 'variables'];
    var cats = [];
    wanted.forEach(function (key) {
      if (CATEGORIES[key]) cats.push(CATEGORIES[key]);
    });
    return { kind: 'categoryToolbox', contents: cats };
  }

  global.BF = global.BF || {};
  global.BF.buildToolbox = buildToolbox;
  global.BF.allCategories = CATEGORIES;
})(window);
