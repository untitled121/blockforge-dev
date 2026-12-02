/**
 * BlockForge - 网络积木（WiFi / HTTP）
 * ---------------------------------------------------------------
 * 只对声明了 "wifi" 能力的板卡显示（见 boards/*.json 的 categories）。
 * 与 arduino.js 同一约定：这一层只管外观，不管代码生成。
 */
(function (global) {
  'use strict';

  var NET = '#7d5ba6';

  var defs = {};

  /* 连接 WiFi：带超时等待，避免没网时程序永久卡死 */
  defs.bf_wifi_connect = {
    init: function () {
      this.appendDummyInput()
        .appendField('连接 WiFi 名称')
        .appendField(new Blockly.FieldTextInput('my-wifi'), 'SSID')
        .appendField('密码')
        .appendField(new Blockly.FieldTextInput('12345678'), 'PASS');
      this.appendDummyInput()
        .appendField('最长等待')
        .appendField(new Blockly.FieldNumber(15, 1, 120), 'TIMEOUT')
        .appendField('秒');
      this.setInputsInline(false);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(NET);
      this.setTooltip('把 ESP32 接入路由器。通常放在 setup 里，连不上会在超时后继续往下执行，不会卡死。');
    }
  };

  /* 是否已连接（布尔值） */
  defs.bf_wifi_connected = {
    init: function () {
      this.appendDummyInput().appendField('WiFi 已连接？');
      this.setOutput(true, 'Boolean');
      this.setColour(NET);
      this.setTooltip('已连上路由器返回真。可用来做断线重连判断。');
    }
  };

  /* 本机 IP（字符串值） */
  defs.bf_wifi_ip = {
    init: function () {
      this.appendDummyInput().appendField('本机 IP 地址');
      this.setOutput(true, 'String');
      this.setColour(NET);
      this.setTooltip('形如 192.168.1.23，未连接时通常是 0.0.0.0。');
    }
  };

  /* 信号强度（数值） */
  defs.bf_wifi_rssi = {
    init: function () {
      this.appendDummyInput().appendField('WiFi 信号强度 dBm');
      this.setOutput(true, 'Number');
      this.setColour(NET);
      this.setTooltip('负数，越接近 0 越强。-50 很好，-80 以下偏弱。');
    }
  };

  /* HTTP GET：读取一个网址的内容 */
  defs.bf_http_get = {
    init: function () {
      this.appendValueInput('URL').appendField('读取网页').setCheck('String');
      this.setOutput(true, 'String');
      this.setColour(NET);
      this.setTooltip('向网址发起 GET 请求，返回响应正文；失败时返回空字符串。');
    }
  };

  /* HTTP POST：把数据上报给服务器 */
  defs.bf_http_post = {
    init: function () {
      this.appendValueInput('URL').appendField('上报到网址').setCheck('String');
      this.appendValueInput('DATA').appendField('内容').setCheck('String');
      this.setInputsInline(false);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(NET);
      this.setTooltip('把数据 POST 给服务器（常用于把传感器读数上传到平台）。');
    }
  };

  /* HTTP 状态码：判断上报是否成功 */
  defs.bf_http_code = {
    init: function () {
      this.appendDummyInput().appendField('上次请求状态码');
      this.setOutput(true, 'Number');
      this.setColour(NET);
      this.setTooltip('200 表示成功，404 找不到页面，-1 表示连接失败。');
    }
  };

  Object.keys(defs).forEach(function (name) {
    Blockly.Blocks[name] = defs[name];
  });

  global.BF = global.BF || {};
  global.BF.wifiBlockDefs = defs;
})(window);
