/**
 * BlockForge — ESP32-S3 竞赛小车（MicroPython / yugege_robot）积木定义
 */
(function (global) {
  'use strict';

  var C = {
    struct: '#0f9d9d',
    led: '#e67e22',
    motor: '#2980b9',
    motion: '#16a085',
    input: '#8e44ad',
    sound: '#c0392b',
    sense: '#27ae60',
    debug: '#4a90d9',
    time: '#d9a441'
  };

  var LED_PRESETS = [
    ['绿色', 'green'], ['红色', 'red'], ['蓝色', 'blue'], ['黄色', 'yellow'],
    ['青色', 'cyan'], ['紫色', 'purple'], ['白色', 'white'], ['熄灭', 'off']
  ];

  var MOTORS = [['电机 1', '1'], ['电机 2', '2'], ['电机 3', '3'], ['电机 4', '4']];
  var KEYS = [['按键 1', '1'], ['按键 2', '2'], ['按键 3', '3']];
  var LINE_PROBES = [
    ['S1 最左', '0'], ['S2 左内', '1'], ['S3 居中', '2'], ['S4 右内', '3'], ['S5 最右', '4']
  ];
  var COLOR_NAMES = [
    ['红色', '红'], ['绿色', '绿'], ['蓝色', '蓝'], ['黄色', '黄'], ['白色', '白'], ['黑色', '黑']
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
      this.setTooltip('等价于 while True:，竞赛程序主体放这里。');
      this.hat = 'cap';
    }
  };

  defs.bf_car_robot_init = {
    init: function () {
      this.appendDummyInput().appendField('初始化底盘硬件 robot.init()');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.struct);
      this.setTooltip('连接电机、编码器等；控车/电机前建议调用一次。仅亮灯可不调用。');
    }
  };

  defs.bf_car_led_preset = {
    init: function () {
      this.appendDummyInput()
        .appendField('板载彩灯设为')
        .appendField(new Blockly.FieldDropdown(LED_PRESETS), 'COLOR');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.led);
      this.setTooltip('GPIO48 WS2812 预设颜色。');
    }
  };

  defs.bf_car_led_rgb = {
    init: function () {
      this.appendValueInput('R').setCheck('Number').appendField('彩灯 RGB');
      this.appendValueInput('G').setCheck('Number').appendField('G');
      this.appendValueInput('B').setCheck('Number').appendField('B');
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.led);
    }
  };

  defs.bf_car_led_off = {
    init: function () {
      this.appendDummyInput().appendField('板载彩灯熄灭');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.led);
    }
  };

  defs.bf_car_motor_pct = {
    init: function () {
      this.appendDummyInput()
        .appendField('电机')
        .appendField(new Blockly.FieldDropdown(MOTORS), 'IDX')
        .appendField('速度(%)')
        .appendField(new Blockly.FieldNumber(50, -100, 100, 1), 'SPEED');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motor);
      this.setTooltip('单轮开环速度，负值反转。需已 robot.init()。');
    }
  };

  defs.bf_car_motor_stop = {
    init: function () {
      this.appendDummyInput()
        .appendField('电机')
        .appendField(new Blockly.FieldDropdown(MOTORS), 'IDX')
        .appendField('停止');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motor);
    }
  };

  defs.bf_car_diff_drive = {
    init: function () {
      this.appendDummyInput().appendField('差速左右轮');
      this.appendValueInput('LEFT').setCheck('Number').appendField('左%');
      this.appendValueInput('RIGHT').setCheck('Number').appendField('右%');
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motor);
    }
  };

  defs.bf_car_all_stop = {
    init: function () {
      this.appendDummyInput()
        .appendField('整车急停')
        .appendField(new Blockly.FieldDropdown([
          ['全部滑行停止', 'coast'],
          ['紧急制动', 'emergency']
        ]), 'MODE');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motor);
    }
  };

  defs.bf_car_skid_straight = {
    init: function () {
      this.appendDummyInput().appendField('四驱直行 速度(%)')
        .appendField(new Blockly.FieldNumber(40, -100, 100, 1), 'SPEED');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motion);
    }
  };

  defs.bf_car_skid_spin = {
    init: function () {
      this.appendDummyInput()
        .appendField('四驱原地旋转')
        .appendField(new Blockly.FieldDropdown([['左转', '1'], ['右转', '-1']]), 'DIR')
        .appendField('速度(%)')
        .appendField(new Blockly.FieldNumber(35, 5, 100, 1), 'SPEED');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motion);
    }
  };

  defs.bf_car_skid_straight_dist = {
    init: function () {
      this.appendDummyInput()
        .appendField('四驱定距直行 速度(%)')
        .appendField(new Blockly.FieldNumber(40, -100, 100, 1), 'SPEED')
        .appendField('距离mm')
        .appendField(new Blockly.FieldNumber(200, -6000, 6000, 1), 'DIST');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motion);
      this.setTooltip('四驱普通轮定距；负距离为倒车。麦轮底盘请用麦轮积木。');
    }
  };

  defs.bf_car_mecanum_vector = {
    init: function () {
      this.appendDummyInput().appendField('麦轮全向移动 %');
      this.appendValueInput('VY').setCheck('Number').appendField('前后');
      this.appendValueInput('VX').setCheck('Number').appendField('左右');
      this.appendValueInput('VW').setCheck('Number').appendField('旋转');
      this.setInputsInline(true);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motion);
      this.setTooltip('vy 前进、vx 横移、vw 自旋；需麦轮底盘 (CAR_KIND=mecanum)。');
    }
  };

  defs.bf_car_mecanum_spin = {
    init: function () {
      this.appendDummyInput()
        .appendField('麦轮原地旋转')
        .appendField(new Blockly.FieldDropdown([['左转', '-1'], ['右转', '1']]), 'DIR')
        .appendField('速度(%)')
        .appendField(new Blockly.FieldNumber(35, 5, 100, 1), 'SPEED');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.motion);
    }
  };

  defs.bf_car_key_pressed = {
    init: function () {
      this.appendDummyInput()
        .appendField('按键')
        .appendField(new Blockly.FieldDropdown(KEYS), 'KEY')
        .appendField('正被按下');
      this.setOutput(true, 'Boolean');
      this.setColour(C.input);
    }
  };

  defs.bf_car_any_key = {
    init: function () {
      this.appendDummyInput().appendField('任意按键被按下');
      this.setOutput(true, 'Boolean');
      this.setColour(C.input);
    }
  };

  defs.bf_car_wait_key = {
    init: function () {
      this.appendDummyInput()
        .appendField('等待按下按键')
        .appendField(new Blockly.FieldDropdown(KEYS), 'KEY');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.input);
    }
  };

  defs.bf_car_beep = {
    init: function () {
      this.appendDummyInput()
        .appendField('蜂鸣 频率Hz')
        .appendField(new Blockly.FieldNumber(1000, 100, 8000, 50), 'FREQ')
        .appendField('时长ms')
        .appendField(new Blockly.FieldNumber(200, 20, 5000, 10), 'MS');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.sound);
    }
  };

  defs.bf_car_tone_preset = {
    init: function () {
      this.appendDummyInput()
        .appendField('播放提示音')
        .appendField(new Blockly.FieldDropdown([
          ['成功', 'success'], ['警告', 'warn'], ['错误', 'error'], ['就绪', 'ready']
        ]), 'NAME');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.sound);
    }
  };

  defs.bf_car_battery = {
    init: function () {
      this.appendDummyInput().appendField('电池电压(V)');
      this.setOutput(true, 'Number');
      this.setColour(C.sense);
    }
  };

  defs.bf_car_yaw = {
    init: function () {
      this.appendDummyInput().appendField('航向角 yaw(°) 需先 initMPU6050');
      this.setOutput(true, 'Number');
      this.setColour(C.sense);
    }
  };

  defs.bf_car_encoder = {
    init: function () {
      this.appendDummyInput()
        .appendField('编码器计数')
        .appendField(new Blockly.FieldDropdown(MOTORS), 'IDX');
      this.setOutput(true, 'Number');
      this.setColour(C.sense);
    }
  };

  defs.bf_car_encoder_clear = {
    init: function () {
      this.appendDummyInput()
        .appendField('编码器清零')
        .appendField(new Blockly.FieldDropdown(MOTORS), 'IDX');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.sense);
    }
  };

  defs.bf_car_yaw_reset = {
    init: function () {
      this.appendDummyInput().appendField('航向 yaw 归零');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.sense);
    }
  };

  defs.bf_car_line_init = {
    init: function () {
      this.appendDummyInput().appendField('初始化五路灰度寻迹');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour('#2ecc71');
      this.setTooltip('HJ-XJ5 五路探头；放在「启动时」或循环前。');
    }
  };

  defs.bf_car_line_on = {
    init: function () {
      this.appendDummyInput()
        .appendField('寻迹探头')
        .appendField(new Blockly.FieldDropdown(LINE_PROBES), 'IDX')
        .appendField('压在黑线上');
      this.setOutput(true, 'Boolean');
      this.setColour('#2ecc71');
    }
  };

  defs.bf_car_line_cross = {
    init: function () {
      this.appendDummyInput().appendField('五路全黑（路口/横线）');
      this.setOutput(true, 'Boolean');
      this.setColour('#2ecc71');
    }
  };

  defs.bf_car_line_error = {
    init: function () {
      this.appendDummyInput().appendField('寻迹位置偏差（负左正右）');
      this.setOutput(true, 'Number');
      this.setColour('#2ecc71');
    }
  };

  defs.bf_car_line_mask = {
    init: function () {
      this.appendDummyInput().appendField('寻迹五路位掩码');
      this.setOutput(true, 'Number');
      this.setColour('#2ecc71');
    }
  };

  defs.bf_car_color_init = {
    init: function () {
      this.appendDummyInput().appendField('初始化颜色传感器');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour('#9b59b6');
    }
  };

  defs.bf_car_color_is = {
    init: function () {
      this.appendDummyInput()
        .appendField('识别到颜色是')
        .appendField(new Blockly.FieldDropdown(COLOR_NAMES), 'COLOR');
      this.setOutput(true, 'Boolean');
      this.setColour('#9b59b6');
    }
  };

  defs.bf_car_color_name = {
    init: function () {
      this.appendDummyInput().appendField('当前颜色名称');
      this.setOutput(true, 'String');
      this.setColour('#9b59b6');
    }
  };

  defs.bf_car_oled_init = {
    init: function () {
      this.appendDummyInput().appendField('初始化 OLED 小屏');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour('#34495e');
    }
  };

  defs.bf_car_oled_text = {
    init: function () {
      this.appendDummyInput()
        .appendField('OLED 第')
        .appendField(new Blockly.FieldDropdown([['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']]), 'ROW')
        .appendField('行显示');
      this.appendValueInput('TEXT').setCheck('String');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour('#34495e');
    }
  };

  defs.bf_car_print = {
    init: function () {
      this.appendValueInput('TEXT').appendField('串口打印');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(C.debug);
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

  Object.keys(defs).forEach(function (name) {
    Blockly.Blocks[name] = defs[name];
  });

  global.BF = global.BF || {};
  global.BF.carBlockTypes = Object.keys(defs);
})(window);