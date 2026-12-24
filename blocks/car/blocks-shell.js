/**
 * 竞赛小车 — 程序壳积木 + 寻迹（完整 API 见 car/blocks-api.js）
 */
(function (global) {
  'use strict';

  var C = { struct: '#0f9d9d', line: '#27ae60', time: '#d9a441' };
  var LINE_PROBES = [
    ['S1 最左', '0'], ['S2 左内', '1'], ['S3 居中', '2'], ['S4 右内', '3'], ['S5 最右', '4']
  ];

  var defs = {};

  defs.bf_car_setup = {
    init: function () {
      this.appendDummyInput().appendField('启动时执行一次');
      this.appendStatementInput('DO').setCheck(null);
      this.setColour(C.struct);
      this.setTooltip('上电后、进入循环前执行一次（如初始化底盘、亮灯提示）。');
      this.hat = 'cap';
    }
  };

  defs.bf_car_forever = {
    init: function () {
      this.appendDummyInput().appendField('重复执行');
      this.appendStatementInput('DO').setCheck(null);
      this.setColour(C.struct);
      this.setTooltip('主循环：重复执行内部语句。');
      this.hat = 'cap';
    }
  };

  defs.bf_car_sleep_ms = {
    init: function () {
      this.appendDummyInput()
        .appendField('延时 毫秒')
        .appendField(new Blockly.FieldNumber(500, 0, 600000, 1), 'MS');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.time);
    }
  };

  defs.bf_car_line_init = {
    init: function () {
      this.appendDummyInput().appendField('寻迹传感器 初始化');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.line);
    }
  };

  defs.bf_car_line_on = {
    init: function () {
      this.appendDummyInput()
        .appendField('寻迹探头')
        .appendField(new Blockly.FieldDropdown(LINE_PROBES), 'PROBE')
        .appendField('压黑线?');
      this.setOutput(true, 'Boolean');
      this.setColour(C.line);
    }
  };

  defs.bf_car_line_cross = {
    init: function () {
      this.appendDummyInput().appendField('十字路口/横线?');
      this.setOutput(true, 'Boolean');
      this.setColour(C.line);
    }
  };

  defs.bf_car_line_error = {
    init: function () {
      this.appendDummyInput().appendField('巡线偏差值');
      this.setOutput(true, 'Number');
      this.setColour(C.line);
    }
  };

  defs.bf_car_line_mask = {
    init: function () {
      this.appendDummyInput().appendField('五路探头位掩码');
      this.setOutput(true, 'Number');
      this.setColour(C.line);
    }
  };

  Object.keys(defs).forEach(function (name) {
    Blockly.Blocks[name] = defs[name];
  });

  global.BF = global.BF || {};
  global.BF.carShellBlockTypes = Object.keys(defs);
})(window);