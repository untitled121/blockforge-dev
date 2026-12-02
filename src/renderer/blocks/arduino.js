/**
 * BlockForge - 积木定义层
 * ---------------------------------------------------------------
 * 这一层只负责"积木长什么样、能填什么"，
 * 不含任何代码生成逻辑（生成逻辑在 generators/ 下）。
 * 引脚下拉项从当前板卡描述动态获取，因此同一套积木可适配不同芯片。
 */
(function (global) {
  'use strict';

  var COLORS = {
    io: '#0f9d9d',      // 硬件 IO —— Arduino 青
    time: '#d9a441',    // 时序
    serial: '#4a90d9',  // 串口
    math: '#5b8c5a'     // 数学
  };

  /** 由当前板卡生成引脚下拉选项 [显示文本, 实际值] */
  function pinMenu(kind) {
    var board = (global.BF && global.BF.currentBoard) || null;
    var pins = (board && board.pins && board.pins[kind]) || [];
    var prefix = (board && board.pinLabel) || 'GPIO';
    if (!pins.length) return [['（当前板卡无此类引脚）', '0']];
    return pins.map(function (p) {
      var text = /^A\d+$/i.test(p) ? p.toUpperCase() : prefix + p;
      return [text, String(p)];
    });
  }

  /** 引脚字段：切换板卡后可原地刷新选项 */
  function makePinField(kind) {
    var field = new Blockly.FieldDropdown(pinMenu(kind));
    field.bfPinKind = kind;
    return field;
  }

  var defs = {};

  /* ============ 程序结构（帽子块） ============ */

  defs.bf_setup = {
    init: function () {
      this.appendDummyInput().appendField('初始化 setup（上电执行一次）');
      this.appendStatementInput('DO').setCheck(null);
      this.setColour(COLORS.io);
      this.setTooltip('等价于 Arduino 的 void setup()，在这里配置引脚、启动串口。');
      this.setDeletable(true);
      this.hat = 'cap';
    }
  };

  defs.bf_loop = {
    init: function () {
      this.appendDummyInput().appendField('重复执行 loop（无限循环）');
      this.appendStatementInput('DO').setCheck(null);
      this.setColour(COLORS.io);
      this.setTooltip('等价于 Arduino 的 void loop()，里面的内容会不断重复。');
      this.hat = 'cap';
    }
  };

  /* ============ 硬件 IO ============ */

  defs.bf_pin_mode = {
    init: function () {
      this.appendDummyInput()
        .appendField('设置引脚')
        .appendField(makePinField('digital'), 'PIN')
        .appendField('模式为')
        .appendField(new Blockly.FieldDropdown([
          ['输出 OUTPUT', 'OUTPUT'],
          ['输入 INPUT', 'INPUT'],
          ['输入(上拉) INPUT_PULLUP', 'INPUT_PULLUP']
        ]), 'MODE');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(COLORS.io);
      this.setTooltip('使用输出/输入功能前必须先设置模式，通常放在 setup 里。');
    }
  };

  defs.bf_digital_write = {
    init: function () {
      this.appendDummyInput()
        .appendField('数字输出')
        .appendField(makePinField('digital'), 'PIN')
        .appendField('设为')
        .appendField(new Blockly.FieldDropdown([
          ['高电平 HIGH', 'HIGH'],
          ['低电平 LOW', 'LOW']
        ]), 'STATE');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(COLORS.io);
      this.setTooltip('输出高低电平，用于点亮 LED、驱动继电器。');
    }
  };

  defs.bf_digital_read = {
    init: function () {
      this.appendDummyInput()
        .appendField('数字读取')
        .appendField(makePinField('digital'), 'PIN');
      this.setOutput(true, 'Number');
      this.setColour(COLORS.io);
      this.setTooltip('读取引脚电平，返回 1(高) 或 0(低)。');
    }
  };

  defs.bf_analog_read = {
    init: function () {
      this.appendDummyInput()
        .appendField('模拟读取')
        .appendField(makePinField('analog'), 'PIN');
      this.setOutput(true, 'Number');
      this.setColour(COLORS.io);
      this.setTooltip('读取模拟量。ESP32 为 0~4095，Uno 为 0~1023。');
    }
  };

  defs.bf_pwm_write = {
    init: function () {
      this.appendDummyInput()
        .appendField('PWM 输出')
        .appendField(makePinField('digital'), 'PIN')
        .appendField('占空比');
      this.appendValueInput('VALUE').setCheck('Number');
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(COLORS.io);
      this.setTooltip('0~255 的占空比，用于调光、调速、控制舵机。');
    }
  };

  /* ============ 时序 ============ */

  defs.bf_delay = {
    init: function () {
      this.appendDummyInput().appendField('延时（毫秒）');
      this.appendValueInput('MS').setCheck('Number');
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(COLORS.time);
      this.setTooltip('暂停指定毫秒数。1000 毫秒 = 1 秒。');
    }
  };

  /* ============ 串口 ============ */

  defs.bf_serial_begin = {
    init: function () {
      this.appendDummyInput()
        .appendField('串口初始化 波特率')
        .appendField(new Blockly.FieldDropdown([
          ['9600', '9600'], ['115200', '115200'], ['57600', '57600'], ['38400', '38400']
        ]), 'BAUD');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(COLORS.serial);
      this.setTooltip('启动串口通信，必须放在 setup 里，且与串口监视器的波特率一致。');
    }
  };

  defs.bf_serial_print = {
    init: function () {
      this.appendValueInput('VALUE').appendField('串口打印');
      this.appendDummyInput().appendField(
        new Blockly.FieldDropdown([['换行', 'ln'], ['不换行', '']]), 'NL'
      );
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(COLORS.serial);
      this.setTooltip('把内容输出到串口监视器。');
    }
  };

  defs.bf_serial_plot = {
    init: function () {
      this.appendDummyInput()
        .appendField('串口绘图 标签')
        .appendField(new Blockly.FieldTextInput('value'), 'LABEL')
        .appendField('值');
      this.appendValueInput('VALUE').setCheck('Number');
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(COLORS.serial);
      this.setTooltip('输出 "标签:数值" 格式，可被串口绘图工具直接识别成曲线。');
    }
  };

  defs.bf_serial_available = {
    init: function () {
      this.appendDummyInput().appendField('串口可读字节数');
      this.setOutput(true, 'Number');
      this.setColour(COLORS.serial);
      this.setTooltip('串口缓冲区里有多少字节待读取，用于判断是否收到数据。');
    }
  };

  defs.bf_serial_read = {
    init: function () {
      this.appendDummyInput().appendField('串口读取一个字节');
      this.setOutput(true, 'Number');
      this.setColour(COLORS.serial);
      this.setTooltip('读取一个字节，没有数据时返回 -1。');
    }
  };

  /* ============ 数学 ============ */

  defs.bf_map = {
    init: function () {
      this.appendValueInput('VALUE').appendField('映射');
      this.appendDummyInput()
        .appendField('从')
        .appendField(new Blockly.FieldNumber(0), 'FROM_LOW')
        .appendField('~')
        .appendField(new Blockly.FieldNumber(4095), 'FROM_HIGH')
        .appendField('到')
        .appendField(new Blockly.FieldNumber(0), 'TO_LOW')
        .appendField('~')
        .appendField(new Blockly.FieldNumber(255), 'TO_HIGH');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(COLORS.math);
      this.setTooltip('把一段范围的值等比映射到另一段范围，常用于把传感器读数换算成百分比。');
    }
  };

  defs.bf_constrain = {
    init: function () {
      this.appendValueInput('VALUE').appendField('限幅');
      this.appendDummyInput()
        .appendField('最小')
        .appendField(new Blockly.FieldNumber(0), 'LOW')
        .appendField('最大')
        .appendField(new Blockly.FieldNumber(255), 'HIGH');
      this.setInputsInline(true);
      this.setOutput(true, 'Number');
      this.setColour(COLORS.math);
      this.setTooltip('把数值限制在上下限之间，防止越界。');
    }
  };

  Object.keys(defs).forEach(function (name) {
    Blockly.Blocks[name] = defs[name];
  });

  global.BF = global.BF || {};
  global.BF.pinMenu = pinMenu;
  global.BF.blockDefs = defs;
})(window);
