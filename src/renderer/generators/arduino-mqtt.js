/**
 * BlockForge - MQTT 积木代码生成
 * ---------------------------------------------------------------
 * 和 wifi 一样的扩展方式：不改主生成器，只用 useInclude / useGlobal 注入依赖。
 *
 * 关键点：所有 MQTT 全局量、回调、辅助函数打包成"一整段"注入。
 * 因为去重是按整段字符串比较的，打包还能保证内部声明顺序
 * （PubSubClient 对象必须在回调之前、回调必须在连接函数之前）。
 */
(function (global) {
  'use strict';

  var gen = global.BF && global.BF.generator;
  if (!gen) throw new Error('BlockForge: 生成器未加载，generators/arduino-mqtt.js 必须放在 generators/arduino.js 之后');

  var ATOMIC = (Blockly.Order && Blockly.Order.ATOMIC) || 0;
  var NONE = (Blockly.Order && Blockly.Order.NONE) || 99;

  function cstr(s) {
    return '"' + String(s == null ? '' : s)
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, ' ') + '"';
  }

  var MQTT_GLOBALS = [
    '// ---- MQTT 运行环境（由积木自动生成，勿手改）----',
    'static WiFiClient bf_mqttNet;',
    'static String bf_mqttHost = "";',
    'static String bf_mqttTopic = "";',
    'static String bf_mqttPayload = "";',
    'static PubSubClient bf_mqtt(bf_mqttNet);',
    '',
    'static void bf_mqttCallback(char* topic, uint8_t* payload, unsigned int len) {',
    '  bf_mqttTopic = String(topic);',
    '  String msg = "";',
    '  for (unsigned int i = 0; i < len; i++) {',
    '    msg += (char)payload[i];',
    '  }',
    '  bf_mqttPayload = msg;',
    '}',
    '',
    'static bool bf_mqttConnect(const String& host, int port, const String& clientId,',
    '                           const String& user, const String& pass) {',
    '  bf_mqttHost = host;',
    '  bf_mqtt.setServer(bf_mqttHost.c_str(), (uint16_t)port);',
    '  bf_mqtt.setCallback(bf_mqttCallback);',
    '  if (user.length() > 0) {',
    '    return bf_mqtt.connect(clientId.c_str(), user.c_str(), pass.c_str());',
    '  }',
    '  return bf_mqtt.connect(clientId.c_str());',
    '}',
    '',
    'static void bf_mqttPublish(const String& topic, const String& payload) {',
    '  bf_mqtt.publish(topic.c_str(), payload.c_str());',
    '}',
    '',
    'static void bf_mqttSubscribe(const String& topic) {',
    '  bf_mqtt.subscribe(topic.c_str());',
    '}'
  ].join('\n');

  function requireMqtt() {
    gen.useInclude('WiFi.h');
    gen.useInclude('PubSubClient.h');
    gen.useGlobal(MQTT_GLOBALS);
  }

  gen.forBlock['bf_mqtt_connect'] = function (block) {
    requireMqtt();
    return 'bf_mqttConnect(' + cstr(block.getFieldValue('HOST')) + ', ' +
      (Number(block.getFieldValue('PORT')) || 1883) + ', ' +
      cstr(block.getFieldValue('CLIENT')) + ', ' +
      cstr(block.getFieldValue('USER')) + ', ' +
      cstr(block.getFieldValue('PASS')) + ');\n';
  };

  gen.forBlock['bf_mqtt_connected'] = function () {
    requireMqtt();
    return ['bf_mqtt.connected()', ATOMIC];
  };

  gen.forBlock['bf_mqtt_publish'] = function (block) {
    requireMqtt();
    var topic = gen.valueToCode(block, 'TOPIC', NONE) || '""';
    var payload = gen.valueToCode(block, 'PAYLOAD', NONE) || '""';
    return 'bf_mqttPublish(' + topic + ', ' + payload + ');\n';
  };

  gen.forBlock['bf_mqtt_subscribe'] = function (block) {
    requireMqtt();
    var topic = gen.valueToCode(block, 'TOPIC', NONE) || '""';
    return 'bf_mqttSubscribe(' + topic + ');\n';
  };

  gen.forBlock['bf_mqtt_loop'] = function () {
    requireMqtt();
    return 'bf_mqtt.loop();\n';
  };

  gen.forBlock['bf_mqtt_topic'] = function () {
    requireMqtt();
    return ['bf_mqttTopic', ATOMIC];
  };

  gen.forBlock['bf_mqtt_payload'] = function () {
    requireMqtt();
    return ['bf_mqttPayload', ATOMIC];
  };
})(window);
