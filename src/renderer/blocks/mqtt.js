/**
 * BlockForge - MQTT 积木
 * ---------------------------------------------------------------
 * 工业/物联网场景最常用的上报协议。依赖 PubSubClient 库
 * （arduino-cli 装库：arduino-cli lib install PubSubClient）。
 * 与 wifi.js 同一约定：这一层只管外观。
 */
(function (global) {
  'use strict';

  var MQTT = '#2c7a7b';

  var defs = {};

  /* 连接 MQTT 服务器（broker） */
  defs.bf_mqtt_connect = {
    init: function () {
      this.appendDummyInput()
        .appendField('连接 MQTT 服务器')
        .appendField(new Blockly.FieldTextInput('broker.emqx.io'), 'HOST')
        .appendField('端口')
        .appendField(new Blockly.FieldNumber(1883, 1, 65535), 'PORT');
      this.appendDummyInput()
        .appendField('客户端 ID')
        .appendField(new Blockly.FieldTextInput('bf-client-01'), 'CLIENT')
        .appendField('用户名')
        .appendField(new Blockly.FieldTextInput(''), 'USER');
      this.appendDummyInput()
        .appendField('密码')
        .appendField(new Blockly.FieldTextInput(''), 'PASS');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(MQTT);
      this.setTooltip('连接到 MQTT 服务器。用户名/密码留空表示匿名连接。必须先连上 WiFi。');
    }
  };

  /* 是否已连接 */
  defs.bf_mqtt_connected = {
    init: function () {
      this.appendDummyInput().appendField('MQTT 已连接？');
      this.setOutput(true, 'Boolean');
      this.setColour(MQTT);
      this.setTooltip('与服务器保持连接时返回真。断线时可用它触发重连。');
    }
  };

  /* 发布消息 */
  defs.bf_mqtt_publish = {
    init: function () {
      this.appendValueInput('TOPIC').appendField('发布到主题').setCheck('String');
      this.appendValueInput('PAYLOAD').appendField('内容').setCheck('String');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(MQTT);
      this.setTooltip('向指定主题发布一条消息，订阅了该主题的客户端都会收到。');
    }
  };

  /* 订阅主题 */
  defs.bf_mqtt_subscribe = {
    init: function () {
      this.appendValueInput('TOPIC').appendField('订阅主题').setCheck('String');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(MQTT);
      this.setTooltip('订阅后，该主题收到的消息会存进"最近收到的主题/内容"两个积木。');
    }
  };

  /* 维持连接 */
  defs.bf_mqtt_loop = {
    init: function () {
      this.appendDummyInput().appendField('MQTT 维持在线（处理收发）');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(MQTT);
      this.setTooltip('必须放在"重复执行 loop"里，否则收不到消息、也维持不了连接。');
    }
  };

  /* 最近收到的主题 */
  defs.bf_mqtt_topic = {
    init: function () {
      this.appendDummyInput().appendField('最近收到的主题');
      this.setOutput(true, 'String');
      this.setColour(MQTT);
      this.setTooltip('配合"订阅主题"使用，返回最新一条消息的主题名。');
    }
  };

  /* 最近收到的内容 */
  defs.bf_mqtt_payload = {
    init: function () {
      this.appendDummyInput().appendField('最近收到的内容');
      this.setOutput(true, 'String');
      this.setColour(MQTT);
      this.setTooltip('配合"订阅主题"使用，返回最新一条消息的正文。');
    }
  };

  Object.keys(defs).forEach(function (name) {
    Blockly.Blocks[name] = defs[name];
  });

  global.BF = global.BF || {};
  global.BF.mqttBlockDefs = defs;
})(window);
