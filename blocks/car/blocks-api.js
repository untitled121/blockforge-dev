/**
 * 自动生成：block-sdk.config.json → 勿手改。npm run gen:sdk-blocks
 * SDK 2.2.0 — 用户仅见积木与 robot 调用，无 .py 源码
 */
(function (global) {
  'use strict';
    Blockly.Blocks.bf_car_all_stop_open = {

        init: function () {
            this.appendDummyInput().appendField("停止全部电机动力");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_any_key_pressed = {

        init: function () {
            this.appendDummyInput().appendField("任意板载按键被按下?");
            this.setOutput(true, 'Boolean');
            this.setColour("#4a90e2");
            this.setTooltip("检测是否有任意板载按键被按下 (常用于急停保护)");
        }
    };

    Blockly.Blocks.bf_car_ble_stick_analog = {

        init: function () {
            this.appendDummyInput()
                .appendField("读取手柄摇杆")
                .appendField(new Blockly.FieldDropdown([
                    ["左摇杆X (左右)", "LX"],
                    ["左摇杆Y (前后)", "LY"],
                    ["右摇杆X (自转)", "RX"],
                    ["右摇杆Y", "RY"]
                ]), "AXIS");
            this.setOutput(true, 'Number');
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_ble_stick_button = {

        init: function () {
            this.appendDummyInput()
                .appendField("手柄按键")
                .appendField(new Blockly.FieldDropdown([
                    ["A", "A"], ["B", "B"], ["X", "X"], ["Y", "Y"],
                    ["L1", "L1"], ["R1", "R1"], ["L2", "L2"], ["R2", "R2"],
                    ["SELECT", "SELECT"], ["START", "START"]
                ]), "BUTTON")
                .appendField("被按下?");
            this.setOutput(true, 'Boolean');
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_ble_stick_connect_by_buttons = {

        init: function () {
            this.appendDummyInput().appendField("蓝牙手柄 按键组合广播配对连接");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_ble_stick_init = {

        init: function () {
            this.appendDummyInput().appendField("初始化连接蓝牙手柄 MAC");
            this.appendValueInput("MAC").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\">16:00:00:00:03:86</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_ble_stick_is_connected = {

        init: function () {
            this.appendDummyInput().appendField("蓝牙手柄是否已连接?");
            this.setOutput(true, 'Boolean');
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_calib_color_json = {

        init: function () {
            this.appendDummyInput().appendField("JSON配置 颜色白平衡 (color_calib.json)");
            this.appendValueInput("KR").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.65</field></shadow>")).appendField("kr");
            this.appendValueInput("KG").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.0</field></shadow>")).appendField("kg");
            this.appendValueInput("KB").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.35</field></shadow>")).appendField("kb");
            this.appendDummyInput()
                .appendField("保存文件")
                .appendField(new Blockly.FieldDropdown([["是", "True"], ["否(仅本次生效)", "False"]]), "SAVE");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#5c6bc0");
            this.setTooltip("手动设置并可选保存 TCS34725 白平衡增益文件 color_calib.json");
        }
    };

    Blockly.Blocks.bf_car_calib_diff_json = {

        init: function () {
            this.appendDummyInput().appendField("JSON配置 双轮标定 (calib_diff.json)");
            this.appendValueInput("CIRC").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">300</field></shadow>")).appendField("轮周长");
            this.appendValueInput("TRACK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">160</field></shadow>")).appendField("轮距");
            this.appendValueInput("TPR").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">680</field></shadow>")).appendField("脉冲/圈");
            this.appendValueInput("MIN_RUN").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>")).appendField("起步PWM");
            this.appendValueInput("GYRO_SCALE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.0091</field></shadow>")).appendField("陀螺仪系数");
            this.appendDummyInput()
                .appendField("MPU倒置")
                .appendField(new Blockly.FieldDropdown([["倒置(True)", "True"], ["正放(False)", "False"]]), "UPSIDE_DOWN")
                .appendField("保存文件")
                .appendField(new Blockly.FieldDropdown([["是", "True"], ["否(仅本次生效)", "False"]]), "SAVE");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#5c6bc0");
            this.setTooltip("填写并可选保存双轮差速标定文件 calib_diff.json 的核心参数");
        }
    };

    Blockly.Blocks.bf_car_calib_gyro_calc = {

        init: function () {
            this.appendDummyInput().appendField("调试校准 按实测角度换算陀螺仪系数 目标角(°)");
            this.appendValueInput("TARGET").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">360</field></shadow>"));
            this.appendValueInput("MEASURED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">356.8</field></shadow>")).appendField("实测角(°)");
            this.appendDummyInput()
                .appendField("保存到")
                .appendField(new Blockly.FieldDropdown([
                    ["当前底盘默认JSON", "current"],
                    ["calib_diff.json (AT8236双轮)", "calib_diff.json"],
                    ["calib.json (AT8236麦轮)", "calib.json"],
                    ["calib_skid.json (AT8236四轮)", "calib_skid.json"],
                    ["maze_calib.json (DRV8837迷宫)", "maze_calib.json"],
                    ["仅本次生效不保存", "none"]
                ]), "SAVE_TARGET");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#7b1fa2");
            this.setTooltip("根据实际物理转角与陀螺仪实测角计算 6 位标度系数并直接保存到所选车型的 JSON 标定文件");
        }
    };

    Blockly.Blocks.bf_car_calib_gyro_interactive = {

        init: function () {
            this.appendDummyInput()
                .appendField("调试校准 交互式陀螺仪校准 · 绑定小车/驱动轮")
                .appendField(new Blockly.FieldDropdown([
                    ["跟随前置初始化 (前方已Init)", "current"],
                    ["双轮差速 AT8236 (左M2右M1)", "diff"],
                    ["迷宫双轮 DRV8837 (IO5-6/16-17)", "maze"],
                    ["四轮麦轮 AT8236 (M1~M4)", "mecanum"],
                    ["四轮普通 AT8236 (M1~M4)", "skid"]
                ]), "CHASSIS")
                .appendField("模式")
                .appendField(new Blockly.FieldDropdown([
                    ["全矩阵 (±90/±180/±360°)", "full"],
                    ["快速整圈 (±360°)", "quick"]
                ]), "MODE");
            this.appendValueInput("ROUNDS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1</field></shadow>")).appendField("轮数(0=多轮)");
            this.appendDummyInput()
                .appendField("I2C")
                .appendField(new Blockly.FieldDropdown([
                    ["自动匹配车型(AT:20/19·迷宫:2/1)", "auto"],
                    ["自定义 I2C0", "0"],
                    ["自定义 I2C1", "1"]
                ]), "I2C_ID");
            this.appendValueInput("SDA").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20</field></shadow>")).appendField("SDA");
            this.appendValueInput("SCL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">19</field></shadow>")).appendField("SCL");
            this.appendDummyInput()
                .appendField("按键")
                .appendField(new Blockly.FieldDropdown([
                    ["自动匹配车型(AT:35/37·迷宫:38/39)", "auto"],
                    ["自定义确认/取消IO", "custom"]
                ]), "KEY_MODE");
            this.appendValueInput("OK_PIN").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">35</field></shadow>")).appendField("确认IO");
            this.appendValueInput("CANCEL_PIN").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">37</field></shadow>")).appendField("取消IO");
            this.appendDummyInput()
                .appendField("保存至")
                .appendField(new Blockly.FieldDropdown([
                    ["自动匹配当前车型JSON", "current"],
                    ["calib_diff.json", "calib_diff.json"],
                    ["calib.json", "calib.json"],
                    ["calib_skid.json", "calib_skid.json"],
                    ["maze_calib.json", "maze_calib.json"]
                ]), "TARGET_FILE");
            this.setInputsInline(false);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#7b1fa2");
            this.setTooltip("可单独拖出直接转轮校准：绑定车型/驱动轮后自动匹配轮位、I2C 与确认取消按键，按迷宫 OLS 6位小数拟合并累计存档到 *_gyro_runs.json");
        }
    };

    Blockly.Blocks.bf_car_calib_maze_json = {

        init: function () {
            this.appendDummyInput().appendField("JSON配置 DRV8837迷宫板 (maze_calib.json)");
            this.appendValueInput("CIRC").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">200</field></shadow>")).appendField("轮周长");
            this.appendValueInput("TRACK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">120</field></shadow>")).appendField("轮距");
            this.appendDummyInput()
                .appendField("左轮方向")
                .appendField(new Blockly.FieldDropdown([["-1", "-1"], ["1", "1"]]), "L_DIR")
                .appendField("右轮方向")
                .appendField(new Blockly.FieldDropdown([["1", "1"], ["-1", "-1"]]), "R_DIR");
            this.appendValueInput("GYRO_SCALE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.0</field></shadow>")).appendField("陀螺仪系数");
            this.appendDummyInput()
                .appendField("MPU倒置")
                .appendField(new Blockly.FieldDropdown([["正放(False)", "False"], ["倒置(True)", "True"]]), "UPSIDE_DOWN")
                .appendField("保存文件")
                .appendField(new Blockly.FieldDropdown([["是", "True"], ["否(仅本次生效)", "False"]]), "SAVE");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#5c6bc0");
            this.setTooltip("填写并可选保存迷宫小车扩展板标定文件 maze_calib.json");
        }
    };

    Blockly.Blocks.bf_car_calib_mecanum_json = {

        init: function () {
            this.appendDummyInput().appendField("JSON配置 麦轮标定 (calib.json)");
            this.appendValueInput("CIRC").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">154</field></shadow>")).appendField("轮周长");
            this.appendValueInput("TRACK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">174</field></shadow>")).appendField("轮距");
            this.appendValueInput("BASE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">144.5</field></shadow>")).appendField("轴距");
            this.appendValueInput("TPR").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1060.8</field></shadow>")).appendField("脉冲/圈");
            this.appendValueInput("STRAFE_M").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.156</field></shadow>")).appendField("横移系数");
            this.appendValueInput("MIN_RUN").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>")).appendField("起步PWM");
            this.appendValueInput("GYRO_SCALE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0.998</field></shadow>")).appendField("陀螺仪系数");
            this.appendDummyInput()
                .appendField("保存文件")
                .appendField(new Blockly.FieldDropdown([["是", "True"], ["否(仅本次生效)", "False"]]), "SAVE");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#5c6bc0");
            this.setTooltip("填写并可选保存四轮麦轮标定文件 calib.json 的核心物理参数");
        }
    };

    Blockly.Blocks.bf_car_calib_skid_json = {

        init: function () {
            this.appendDummyInput().appendField("JSON配置 四驱普通标定 (calib_skid.json)");
            this.appendValueInput("CIRC").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">154</field></shadow>")).appendField("轮周长");
            this.appendValueInput("TRACK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">174</field></shadow>")).appendField("轮距");
            this.appendValueInput("BASE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">144.5</field></shadow>")).appendField("轴距");
            this.appendValueInput("TPR").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1060.8</field></shadow>")).appendField("脉冲/圈");
            this.appendValueInput("MIN_RUN").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">160</field></shadow>")).appendField("起步PWM");
            this.appendValueInput("GYRO_SCALE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.0</field></shadow>")).appendField("陀螺仪系数");
            this.appendDummyInput()
                .appendField("MPU倒置")
                .appendField(new Blockly.FieldDropdown([["正放(False)", "False"], ["倒置(True)", "True"]]), "UPSIDE_DOWN")
                .appendField("保存文件")
                .appendField(new Blockly.FieldDropdown([["是", "True"], ["否(仅本次生效)", "False"]]), "SAVE");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#5c6bc0");
            this.setTooltip("填写并可选保存四轮普通驱动独立标定文件 calib_skid.json");
        }
    };

    Blockly.Blocks.bf_car_calibrate_color_white = {

        init: function () {
            this.appendDummyInput().appendField("启动白平衡校准 (请将探头正对白纸)");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#e91e63");
            this.setTooltip("对白纸进行采样校正，自动计算增益并保存到配置文件");
        }
    };

    Blockly.Blocks.bf_car_calibrate_mpu6050 = {

        init: function () {
            this.appendDummyInput().appendField("校准 MPU6050 陀螺仪零偏 (请保持小车静止)");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
        }
    };

    Blockly.Blocks.bf_car_clear_encoder_count = {

        init: function () {
            this.appendDummyInput()
                .appendField("清零电机")
                .appendField(new Blockly.FieldDropdown([["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"]]), "id")
                .appendField("编码器计数");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_clear_oled_user_action = {

        init: function () {
            this.appendDummyInput().appendField("清除 OLED 界面任务触发标志");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("执行完任务后清除触发标志，等待下一次点击");
        }
    };

    Blockly.Blocks.bf_car_config_2wd_dirs = {

        init: function () {
            this.appendDummyInput()
                .appendField("双轮正反 左轮电机")
                .appendField(new Blockly.FieldDropdown([["反转(-1)", "-1"], ["正转(1)", "1"]]), "L_DIR")
                .appendField("左编码器")
                .appendField(new Blockly.FieldDropdown([["反向(-1)", "-1"], ["正向(1)", "1"]]), "L_ENC")
                .appendField("右轮电机")
                .appendField(new Blockly.FieldDropdown([["正转(1)", "1"], ["反转(-1)", "-1"]]), "R_DIR")
                .appendField("右编码器")
                .appendField(new Blockly.FieldDropdown([["反向(-1)", "-1"], ["正向(1)", "1"]]), "R_ENC");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("一键配置双轮左右电机的旋转方向与编码器计数正反方向");
        }
    };

    Blockly.Blocks.bf_car_config_4wd_dirs = {

        init: function () {
            this.appendDummyInput()
                .appendField("四轮正反 M1轮")
                .appendField(new Blockly.FieldDropdown([["正(1)", "1"], ["反(-1)", "-1"]]), "M1_DIR")
                .appendField("编")
                .appendField(new Blockly.FieldDropdown([["正(1)", "1"], ["反(-1)", "-1"]]), "M1_ENC")
                .appendField("| M2轮")
                .appendField(new Blockly.FieldDropdown([["反(-1)", "-1"], ["正(1)", "1"]]), "M2_DIR")
                .appendField("编")
                .appendField(new Blockly.FieldDropdown([["正(1)", "1"], ["反(-1)", "-1"]]), "M2_ENC");
            this.appendDummyInput()
                .appendField("M3轮")
                .appendField(new Blockly.FieldDropdown([["反(-1)", "-1"], ["正(1)", "1"]]), "M3_DIR")
                .appendField("编")
                .appendField(new Blockly.FieldDropdown([["正(1)", "1"], ["反(-1)", "-1"]]), "M3_ENC")
                .appendField("| M4轮")
                .appendField(new Blockly.FieldDropdown([["正(1)", "1"], ["反(-1)", "-1"]]), "M4_DIR")
                .appendField("编")
                .appendField(new Blockly.FieldDropdown([["正(1)", "1"], ["反(-1)", "-1"]]), "M4_ENC");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("批量设置四路电机 M1~M4 的轮子正反转与各路编码器计数正反");
        }
    };

    Blockly.Blocks.bf_car_config_4wd_wiring = {

        init: function () {
            this.appendDummyInput()
                .appendField("四轮轮位 左前LF")
                .appendField(new Blockly.FieldDropdown([["M3", "3"], ["M1", "1"], ["M2", "2"], ["M4", "4"]]), "LF")
                .appendField("右前RF")
                .appendField(new Blockly.FieldDropdown([["M4", "4"], ["M1", "1"], ["M2", "2"], ["M3", "3"]]), "RF")
                .appendField("左后LR")
                .appendField(new Blockly.FieldDropdown([["M2", "2"], ["M1", "1"], ["M3", "3"], ["M4", "4"]]), "LR")
                .appendField("右后RR")
                .appendField(new Blockly.FieldDropdown([["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"]]), "RR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("自定义四轮麦轮/四驱普通底盘四个轮位实际连接的电机口 M1~M4");
        }
    };

    Blockly.Blocks.bf_car_config_chassis_geometry = {

        init: function () {
            this.appendDummyInput()
                .appendField("底盘几何 匹配车型")
                .appendField(new Blockly.FieldDropdown([
                    ["当前初始化车型", "current"],
                    ["双轮差速 (2WD)", "diff"],
                    ["四轮普通 (4WD)", "skid"],
                    ["四轮麦轮 (4WD)", "mecanum"]
                ]), "CHASSIS_TYPE");
            this.appendValueInput("CIRC").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">300</field></shadow>")).appendField("轮周长(mm)");
            this.appendValueInput("TRACK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">160</field></shadow>")).appendField("轮间距(mm)");
            this.appendValueInput("BASE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">144.5</field></shadow>")).appendField("前后轴距(mm)");
            this.appendValueInput("TPR").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">680</field></shadow>")).appendField("每圈脉冲");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("为双轮/四轮/麦轮底盘统一设置轮子周长、左右轮间距、前后轴距及编码器每圈脉冲数");
        }
    };

    Blockly.Blocks.bf_car_config_diff_wiring = {

        init: function () {
            this.appendDummyInput()
                .appendField("双轮轮位 左轮接")
                .appendField(new Blockly.FieldDropdown([
                    ["M2 (默认)", "2"], ["M1", "1"], ["M3", "3"], ["M4", "4"]
                ]), "LEFT_MOTOR")
                .appendField("右轮接")
                .appendField(new Blockly.FieldDropdown([
                    ["M1 (默认)", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"]
                ]), "RIGHT_MOTOR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("设置 AT8236 双轮差速底盘左右轮对应的电机端口 (最新实车默认左=M2, 右=M1)");
        }
    };

    Blockly.Blocks.bf_car_config_drv8837_pins = {

        init: function () {
            this.appendDummyInput().appendField("DRV8837 接线");
            this.appendValueInput("L_IN1").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">5</field></shadow>")).appendField("左IN1");
            this.appendValueInput("L_IN2").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">6</field></shadow>")).appendField("左IN2");
            this.appendDummyInput()
                .appendField("左方向")
                .appendField(new Blockly.FieldDropdown([["反转(-1)", "-1"], ["正转(1)", "1"]]), "L_DIR");
            this.appendValueInput("R_IN1").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">16</field></shadow>")).appendField("右IN1");
            this.appendValueInput("R_IN2").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">17</field></shadow>")).appendField("右IN2");
            this.appendDummyInput()
                .appendField("右方向")
                .appendField(new Blockly.FieldDropdown([["正转(1)", "1"], ["反转(-1)", "-1"]]), "R_DIR")
                .appendField("衰减")
                .appendField(new Blockly.FieldDropdown([["慢衰减(推荐)", "True"], ["快衰减", "False"]]), "DECAY");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("设置迷宫扩展板 DRV8837 左右轮 PWM 引脚、正反转及慢/快衰减模式");
        }
    };

    Blockly.Blocks.bf_car_config_keys = {

        init: function () {
            this.appendDummyInput()
                .appendField("⌨ 配置按键方案")
                .appendField(new Blockly.FieldDropdown([
                    ["迷宫 5 键 (KEY1~KEY5 = IO35~39)", "maze"],
                    ["标准 3 键 (KEY1~KEY3 = IO35~37)", "at8236"]
                ]), "PRESET");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("迷宫车切换为 5 按键 (IO35/36/37/38/39)，四驱寻迹底盘保持 3 按键 (不占用 IO38/39)");
        }
    };

    Blockly.Blocks.bf_car_config_motor_pins = {

        init: function () {
            this.appendDummyInput()
                .appendField("配置单路接线")
                .appendField(new Blockly.FieldDropdown([["M1(右后)", "1"], ["M2(左后)", "2"], ["M3(左前)", "3"], ["M4(右前)", "4"]]), "MOTOR");
            this.appendValueInput("IN1").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">10</field></shadow>")).appendField("IN1");
            this.appendValueInput("IN2").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">11</field></shadow>")).appendField("IN2");
            this.appendValueInput("ENC_A").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">12</field></shadow>")).appendField("编码器A");
            this.appendValueInput("ENC_B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">13</field></shadow>")).appendField("编码器B");
            this.appendDummyInput()
                .appendField("电机反转")
                .appendField(new Blockly.FieldDropdown([["否", "False"], ["是", "True"]]), "INVERT")
                .appendField("编码器反向")
                .appendField(new Blockly.FieldDropdown([["否", "False"], ["是", "True"]]), "ENC_INVERT");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("自定义指定电机的 PWM 引脚、PCNT 编码器引脚以及电机/编码器正反方向");
        }
    };

    Blockly.Blocks.bf_car_config_oled_keys = {

        init: function () {
            this.appendDummyInput().appendField("配置 OLED 外部按键引脚");
            this.appendValueInput("PIN_LEFT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">35</field></shadow>")).appendField("左键(35)");
            this.appendValueInput("PIN_OK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">36</field></shadow>")).appendField("确认键(36)");
            this.appendValueInput("PIN_RIGHT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">37</field></shadow>")).appendField("右键(37)");
            this.appendDummyInput()
                .appendField("触发电平")
                .appendField(new Blockly.FieldDropdown([["低电平有效 (默认)", "0"], ["高电平有效", "1"]]), "ACTIVE_LEVEL");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("自定义连接到 ESP32-S3 的三个实体按键 GPIO 及其按下有效电平");
        }
    };

    Blockly.Blocks.bf_car_diff_drive = {

        init: function () {
            this.appendDummyInput().appendField("双轮差速转弯 左轮速度(%)");
            this.appendValueInput("LEFT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("RIGHT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>")).appendField("右轮速度(%)");
            this.appendDummyInput()
                .appendField("航向锁")
                .appendField(new Blockly.FieldDropdown([["关闭", "False"], ["开启", "True"]]), "LOCK");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_diff_drive_heading = {

        init: function () {
            this.appendDummyInput().appendField("双轮锁定航向直行 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("目标航向角(°)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
            this.setTooltip("单步航向闭环纠偏直行（适合主循环迷宫/巡航调用，同时适配 AT8236 与 DRV8837）");
        }
    };

    Blockly.Blocks.bf_car_diff_spin = {

        init: function () {
            this.appendDummyInput().appendField("双轮原地自转 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">30</field></shadow>"));
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>")).appendField("旋转角度(°)");
            this.appendDummyInput()
                .appendField("闭环")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "CLOSED");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_diff_spin_continuous = {

        init: function () {
            this.appendDummyInput().appendField("双轮持续自转 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">40</field></shadow>"));
            this.appendDummyInput()
                .appendField("方向")
                .appendField(new Blockly.FieldDropdown([["顺时针(右转)", "1"], ["逆时针(左转)", "-1"]]), "DIR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_diff_stop = {

        init: function () {
            this.appendDummyInput().appendField("双轮停止行驶");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_diff_stop_mode = {

        init: function () {
            this.appendDummyInput()
                .appendField("设置双轮停止模式为")
                .appendField(new Blockly.FieldDropdown([
                    ["刹车制动 (Brake)", "brake"],
                    ["自由滑行 (Coast)", "coast"]
                ]), "MODE");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
            this.setTooltip("同时适配 AT8236 与 DRV8837：设置停止时是抱闸刹车还是高阻滑行");
        }
    };

    Blockly.Blocks.bf_car_diff_straight = {

        init: function () {
            this.appendDummyInput().appendField("双轮直行 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendDummyInput().appendField("(正前负后)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_diff_straight_dist = {

        init: function () {
            this.appendDummyInput().appendField("双轮定距行驶 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("DISTANCE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>")).appendField("距离(mm)");
            this.appendDummyInput()
                .appendField("高精闭环")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "CLOSED");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_diff_turn_to = {

        init: function () {
            this.appendDummyInput().appendField("双轮闭环转向到绝对角度(°)");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>"));
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">35</field></shadow>")).appendField("速度(%)");
            this.appendValueInput("TOL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.5</field></shadow>")).appendField("容差(°)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
            this.setTooltip("通过 MPU6050 闭环旋转到指定绝对航向角度并刹车定位");
        }
    };

    Blockly.Blocks.bf_car_drive_straight_heading = {

        init: function () {
            this.appendDummyInput().appendField("锁定当前航向直线巡航");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">40</field></shadow>")).appendField("速度(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
            this.setTooltip("陀螺仪航向死锁抗偏直线巡航");
        }
    };

    Blockly.Blocks.bf_car_emergency_stop = {

        init: function () {
            this.appendDummyInput().appendField("底盘紧急制动 (立即断电抱闸)");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#e91e63");
            this.setTooltip("立即切断所有电机动力并强行刹车，不经过平滑缓停");
        }
    };

    Blockly.Blocks.bf_car_enable_battery_guard = {

        init: function () {
            this.appendDummyInput().appendField("启动低电量自动报警守护");
            this.appendValueInput("VOLTAGE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">6.8</field></shadow>")).appendField("阈值电压(V)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("当电池电压低于设定阈值时自动声光报警并切断动力，防止锂电池过放损坏");
        }
    };

    Blockly.Blocks.bf_car_espnow_available = {

        init: function () {
            this.appendDummyInput().appendField("ESP-NOW 是否收到新数据?");
            this.setOutput(true, 'Boolean');
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_espnow_broadcast_master_init = {

        init: function () {
            this.appendDummyInput().appendField("ESP-NOW 广播主机初始化 通道");
            this.appendValueInput("CHANNEL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">6</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_espnow_broadcast_send = {

        init: function () {
            this.appendDummyInput().appendField("ESP-NOW 广播发送数据");
            this.appendValueInput("DATA").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\"></field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_espnow_broadcast_slave_init = {

        init: function () {
            this.appendDummyInput().appendField("ESP-NOW 广播从机初始化 通道");
            this.appendValueInput("CHANNEL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">6</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_espnow_init = {

        init: function () {
            this.appendDummyInput().appendField("ESP-NOW 点对点初始化 配对MAC");
            this.appendValueInput("MAC").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\">FF:FF:FF:FF:FF:FF</field></shadow>"));
            this.appendValueInput("CHANNEL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1</field></shadow>")).appendField("通道");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_espnow_read = {

        init: function () {
            this.appendDummyInput().appendField("ESP-NOW 读取收到的字符串数据");
            this.setOutput(true, 'String');
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_espnow_send_string = {

        init: function () {
            this.appendDummyInput().appendField("ESP-NOW 发送数据");
            this.appendValueInput("DATA").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\"></field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
        }
    };

    Blockly.Blocks.bf_car_freertos_create_mutex = {

        init: function () {
            this.appendDummyInput()
                .appendField("FreeRTOS 创建互斥锁")
                .appendField(new Blockly.FieldTextInput("mutex1"), "NAME");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_create_task = {

        init: function () {
            this.appendDummyInput()
                .appendField("FreeRTOS 创建任务")
                .appendField(new Blockly.FieldTextInput("task1"), "NAME")
                .appendField("优先级")
                .appendField(new Blockly.FieldDropdown([["1 (普通)", "1"], ["2 (较高)", "2"], ["3 (紧急)", "3"]]), "PRIORITY")
                .appendField("核心")
                .appendField(new Blockly.FieldDropdown([["核心1", "1"], ["核心0", "0"], ["任意核心", "any"]]), "CORE");
            this.appendStatementInput("DO").appendField("执行");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_create_timer = {

        init: function () {
            this.appendDummyInput()
                .appendField("FreeRTOS 创建定时器")
                .appendField(new Blockly.FieldTextInput("timer1"), "NAME")
                .appendField("周期(ms)")
                .appendField(new Blockly.FieldTextInput("1000"), "PERIOD")
                .appendField("自动重载")
                .appendField(new Blockly.FieldCheckbox("TRUE"), "AUTO_RELOAD");
            this.appendStatementInput("DO").appendField("执行回调");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_delay = {

        init: function () {
            this.appendDummyInput().appendField("FreeRTOS 任务延时(ms)");
            this.appendValueInput("Time").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_delete_task = {

        init: function () {
            this.appendDummyInput().appendField("FreeRTOS 删除当前任务");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_get_tick = {

        init: function () {
            this.appendDummyInput().appendField("FreeRTOS 获取系统滴嗒 (ms)");
            this.setOutput(true, 'Number');
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_give_mutex = {

        init: function () {
            this.appendDummyInput()
                .appendField("FreeRTOS 释放互斥锁")
                .appendField(new Blockly.FieldTextInput("mutex1"), "NAME");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_take_mutex = {

        init: function () {
            this.appendDummyInput()
                .appendField("FreeRTOS 获取互斥锁")
                .appendField(new Blockly.FieldTextInput("mutex1"), "NAME");
            this.setOutput(true, 'Boolean');
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_freertos_timer_control = {

        init: function () {
            this.appendDummyInput()
                .appendField("FreeRTOS 定时器")
                .appendField(new Blockly.FieldTextInput("timer1"), "NAME")
                .appendField(new Blockly.FieldDropdown([["启动", "start"], ["停止", "stop"]]), "ACTION");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_get_battery_voltage = {

        init: function () {
            this.appendDummyInput().appendField("读取电源动力电池电压 (V)");
            this.setOutput(true, 'Number');
            this.setColour("#4a90e2");
        }
    };

    Blockly.Blocks.bf_car_get_color_name = {

        init: function () {
            this.appendDummyInput()
                .appendField("获取当前识别颜色名称 (语言:")
                .appendField(new Blockly.FieldDropdown([["中文", "cn"], ["英文", "en"]]), "LANG")
                .appendField(")");
            this.setOutput(true, 'String');
            this.setColour("#e91e63");
            this.setTooltip("返回当前识别到的色彩名称字符串 (例如 '红色' 或 'Red')");
        }
    };

    Blockly.Blocks.bf_car_get_color_param = {

        init: function () {
            this.appendDummyInput()
                .appendField("获取颜色参数")
                .appendField(new Blockly.FieldDropdown([
                    ["色相 (H: 0~360°)", "h"],
                    ["饱和度 (S: 0~1.0)", "s"],
                    ["明度 (V: 0~1.0)", "v"],
                    ["红色分量 (R: 0~255)", "r"],
                    ["绿色分量 (G: 0~255)", "g"],
                    ["蓝色分量 (B: 0~255)", "b"],
                    ["环境光强度 (Clear)", "c"]
                ]), "PARAM");
            this.setOutput(true, 'Number');
            this.setColour("#e91e63");
            this.setTooltip("读取色彩空间的各物理分量数值");
        }
    };

    Blockly.Blocks.bf_car_get_encoder_count = {

        init: function () {
            this.appendDummyInput()
                .appendField("获取电机")
                .appendField(new Blockly.FieldDropdown([["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"]]), "id")
                .appendField("编码器计数值");
            this.setOutput(true, 'Number');
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_get_gyro_scale = {

        init: function () {
            this.appendDummyInput().appendField("获取当前陀螺仪比例系数");
            this.setOutput(true, 'Number');
            this.setColour("#9c27b0");
        }
    };

    Blockly.Blocks.bf_car_get_mpu6050_data = {

        init: function () {
            this.appendDummyInput()
                .appendField("读取姿态数据")
                .appendField(new Blockly.FieldDropdown([
                    ["X轴横滚角 (Roll)", "getAngleX"],
                    ["Y轴俯仰角 (Pitch)", "getAngleY"],
                    ["Z轴航向角 (Yaw)", "getAngleZ"],
                    ["X轴角速度 (GyroX)", "getGyroX"],
                    ["Y轴角速度 (GyroY)", "getGyroY"],
                    ["Z轴角速度 (GyroZ)", "getGyroZ"]
                ]), "TYPE");
            this.setOutput(true, 'Number');
            this.setColour("#9c27b0");
        }
    };

    Blockly.Blocks.bf_car_get_mpu6050_yaw = {

        init: function () {
            this.appendDummyInput()
                .appendField("读取航向偏航角 (Yaw Z)")
                .appendField(new Blockly.FieldDropdown([["-180° ~ 180°", "raw"], ["0° ~ 360°", "360"]]), "FORMAT");
            this.setOutput(true, 'Number');
            this.setColour("#9c27b0");
        }
    };

    Blockly.Blocks.bf_car_get_oled_color_target = {

        init: function () {
            this.appendDummyInput().appendField("读取 OLED 界面设定的目标识别颜色");
            this.setOutput(true, 'String');
            this.setColour("#009688");
            this.setTooltip("获取用户在 OLED 屏幕 COLOR 菜单中设定的目标颜色 (RED/GREEN/BLUE...)");
        }
    };

    Blockly.Blocks.bf_car_get_oled_drive_param = {

        init: function () {
            this.appendDummyInput()
                .appendField("读取 OLED 行驶设置")
                .appendField(new Blockly.FieldDropdown([
                    ["行驶模式 (OPEN / CLOSED)", "mode"],
                    ["设定速度 (10 ~ 100%)", "speed"],
                    ["航向锁定 (True / False)", "lock_yaw"]
                ]), "PARAM");
            this.setOutput(true, null);
            this.setColour("#009688");
            this.setTooltip("获取用户在 OLED 屏幕 DRIVE 菜单中选定的行驶参数");
        }
    };

    Blockly.Blocks.bf_car_get_oled_user_action = {

        init: function () {
            this.appendDummyInput().appendField("获取 OLED 界面当前触发的任务名称");
            this.setOutput(true, 'String');
            this.setColour("#009688");
            this.setTooltip("返回当前被点击的任务名称，若未触发则为空字符串");
        }
    };

    Blockly.Blocks.bf_car_init = {

        init: function () {
            this.appendDummyInput()
                .appendField("主初始化 车型")
                .appendField(new Blockly.FieldDropdown([
                    ["四轮麦克纳姆轮 (4WD)", "mecanum"],
                    ["四轮普通驱动 (4WD)", "skid"],
                    ["双轮差速驱动 (2WD)", "diff"]
                ]), "CHASSIS_TYPE")
                .appendField("驱动芯片")
                .appendField(new Blockly.FieldDropdown([
                    ["AT8236 编码器板", "at8236"],
                    ["DRV8837 迷宫扩展板", "drv8837"]
                ]), "DRIVER_CHIP")
                .appendField("I2C")
                .appendField(new Blockly.FieldDropdown([
                    ["I2C0", "0"],
                    ["I2C1", "1"]
                ]), "I2C_ID");
            this.appendValueInput("SDA").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20</field></shadow>")).appendField("SDA");
            this.appendValueInput("SCL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">19</field></shadow>")).appendField("SCL");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("主初始化：选择车型、电机驱动芯片 (AT8236/DRV8837) 与 I2C 引脚，自动匹配并载入对应标定参数");
        }
    };

    Blockly.Blocks.bf_car_init_chassis = {

        init: function () {
            this.appendDummyInput().appendField("双轮底盘几何配置");
            this.appendValueInput("TRACK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">160</field></shadow>")).appendField("轮距(mm)");
            this.appendValueInput("CIRC").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">300</field></shadow>")).appendField("轮面周长(mm)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_init_color_sensor = {

        init: function () {
            this.appendDummyInput().appendField("初始化颜色传感器 (TCS34725)");
            this.appendValueInput("SDA").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20</field></shadow>")).appendField("SDA");
            this.appendValueInput("SCL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">19</field></shadow>")).appendField("SCL");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#e91e63");
            this.setTooltip("初始化 TCS34725 颜色传感器，自动载入白平衡校准文件");
        }
    };

    Blockly.Blocks.bf_car_init_motor = {

        init: function () {
            this.appendDummyInput()
                .appendField("配置电机参数")
                .appendField(new Blockly.FieldDropdown([["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"]]), "id")
                .appendField("方向")
                .appendField(new Blockly.FieldDropdown([["正转", "1"], ["反转", "-1"]]), "DIR");
            this.appendValueInput("PPR").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">13</field></shadow>")).appendField("对极(PPR)");
            this.appendValueInput("RATIO").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20.4</field></shadow>")).appendField("减速比");
            this.appendDummyInput()
                .appendField("倒置编码")
                .appendField(new Blockly.FieldCheckbox("FALSE"), "INVERT_ENCODER");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_init_mpu6050 = {

        init: function () {
            this.appendDummyInput()
                .appendField("初始化 MPU6050 陀螺仪")
                .appendField(new Blockly.FieldDropdown([["I2C0", "0"], ["I2C1", "1"]]), "I2C_ID");
            this.appendValueInput("SDA").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20</field></shadow>")).appendField("SDA");
            this.appendValueInput("SCL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">19</field></shadow>")).appendField("SCL");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
            this.setTooltip("初始化六轴姿态传感器 MPU6050 并指定 I2C 总线与引脚");
        }
    };

    Blockly.Blocks.bf_car_init_oled = {

        init: function () {
            this.appendDummyInput().appendField("初始化 启动 OLED 动态 UI 系统");
            this.appendValueInput("SDA").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20</field></shadow>")).appendField("SDA");
            this.appendValueInput("SCL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">19</field></shadow>")).appendField("SCL");
            this.appendValueInput("KEY_LEFT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">35</field></shadow>")).appendField("左按键");
            this.appendValueInput("KEY_OK").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">36</field></shadow>")).appendField("确认键");
            this.appendValueInput("KEY_RIGHT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">37</field></shadow>")).appendField("右按键");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("启动 SSD1306 (128x64) 动态 UI 引擎（后台多线程运行），支持 6 大核心功能卡片与外部三按键");
        }
    };

    Blockly.Blocks.bf_car_install_drivers = {

        init: function () {
            this.appendDummyInput().appendField("首次使用一键固化全部底层驱动到开发板");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("新板子或重刷固件后使用：自动将全部 15 个驱动库写入板载 Flash，终身免重复传输");
        }
    };

    Blockly.Blocks.bf_car_is_car_tilted = {

        init: function () {
            this.appendDummyInput().appendField("车身是否发生倾倒翻车? (倾角>45°)");
            this.setOutput(true, 'Boolean');
            this.setColour("#9c27b0");
        }
    };

    Blockly.Blocks.bf_car_is_color = {

        init: function () {
            this.appendDummyInput()
                .appendField("识别到颜色是")
                .appendField(new Blockly.FieldDropdown([
                    ["红色", "红色"],
                    ["绿色", "绿色"],
                    ["蓝色", "蓝色"],
                    ["黄色", "黄色"],
                    ["白色", "白色"],
                    ["黑色/暗态", "黑色"],
                    ["橙色", "橙色"],
                    ["紫色", "紫色"],
                    ["青色", "青色"]
                ]), "COLOR")
                .appendField("?");
            this.setOutput(true, 'Boolean');
            this.setColour("#e91e63");
            this.setTooltip("检测当前传感器探测到的颜色是否匹配指定色彩");
        }
    };

    Blockly.Blocks.bf_car_is_oled_user_action = {

        init: function () {
            this.appendDummyInput()
                .appendField("OLED 界面是否触发用户任务")
                .appendField(new Blockly.FieldDropdown([
                    ["寻迹任务 (LINE TRACK)", "LINE_TRACK"],
                    ["颜色追踪任务 (COLOR TRACK)", "COLOR_TRACK"],
                    ["迷宫地图任务 (MAZE MAP)", "MAZE_MAP"],
                    ["全部停止 (STOP ALL)", "STOP_ALL"]
                ]), "ACTION");
            this.setOutput(true, 'Boolean');
            this.setColour("#009688");
            this.setTooltip("判断学生是否在 OLED 的 USER 菜单中点击执行了该项任务");
        }
    };

    Blockly.Blocks.bf_car_key_is_event = {

        init: function () {
            this.appendDummyInput()
                .appendField("板载按键")
                .appendField(new Blockly.FieldDropdown([
                    ["KEY1(IO35)", "1"], ["KEY2(IO36)", "2"], ["KEY3(IO37)", "3"],
                    ["KEY4(IO38)", "4"], ["KEY5(IO39)", "5"]
                ]), "KEY")
                .appendField("发生")
                .appendField(new Blockly.FieldDropdown([["单击", "single"], ["双击", "double"], ["长按", "long"]]), "EVENT");
            this.setOutput(true, 'Boolean');
            this.setColour("#4a90e2");
            this.setTooltip("检测指定按键 (KEY1~KEY5) 是否发生了单击、双击或长按状态机事件");
        }
    };

    Blockly.Blocks.bf_car_key_pressed = {

        init: function () {
            this.appendDummyInput()
                .appendField("板载按键")
                .appendField(new Blockly.FieldDropdown([
                    ["KEY1(IO35)", "1"], ["KEY2(IO36)", "2"], ["KEY3(IO37)", "3"],
                    ["KEY4(IO38)", "4"], ["KEY5(IO39)", "5"]
                ]), "KEY")
                .appendField("被按下?");
            this.setOutput(true, 'Boolean');
            this.setColour("#4a90e2");
            this.setTooltip("检测指定按键 (KEY1~KEY5 = IO35~39) 当前是否处于按下电平");
        }
    };

    Blockly.Blocks.bf_car_load_calib_file = {

        init: function () {
            this.appendDummyInput()
                .appendField("加载标定 JSON 文件")
                .appendField(new Blockly.FieldDropdown([
                    ["当前底盘默认文件", "current"],
                    ["calib.json (麦轮)", "calib.json"],
                    ["calib_diff.json (双轮AT8236)", "calib_diff.json"],
                    ["calib_skid.json (四驱普通)", "calib_skid.json"],
                    ["maze_calib.json (DRV8837迷宫)", "maze_calib.json"]
                ]), "FILE");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#5c6bc0");
            this.setTooltip("从板载 Flash 读取指定 JSON 标定文件并立即应用到当前底盘");
        }
    };

    Blockly.Blocks.bf_car_maze_approach_wall = {

        init: function () {
            this.appendDummyInput().appendField("迷宫 TOF 闭环对中停靠 距前墙");
            this.appendValueInput("TARGET_MM").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">55</field></shadow>"));
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">58</field></shadow>")).appendField("mm 速度%");
            this.appendValueInput("TOL_MM").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">4</field></shadow>")).appendField("容差mm");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
            this.setTooltip("两段式 TOF 慢速前后微调，稳稳停在格子正中 (如 180mm 格配 TOF=55mm)，按 KEY5 可急停");
        }
    };

    Blockly.Blocks.bf_car_maze_calib_gyro = {

        init: function () {
            this.appendDummyInput().appendField("迷宫双轮 静止校准陀螺仪并归零");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
            this.setTooltip("保持迷宫小车静止约 0.5 秒校准陀螺仪零偏，并将航向重置为 0°");
        }
    };

    Blockly.Blocks.bf_car_maze_drive = {

        init: function () {
            this.appendDummyInput().appendField("迷宫双轮 差速 左轮(%)");
            this.appendValueInput("LEFT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("RIGHT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>")).appendField("右轮(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
        }
    };

    Blockly.Blocks.bf_car_maze_drive_heading = {

        init: function () {
            this.appendDummyInput().appendField("迷宫双轮 单步航向锁直行 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>"));
            this.appendDummyInput()
                .appendField("目标角")
                .appendField(new Blockly.FieldDropdown([
                    ["沿用当前锁定目标", "current"],
                    ["使用指定角度", "custom"]
                ]), "MODE");
            this.appendValueInput("TARGET").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendDummyInput().appendField("°");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
            this.setTooltip("放进循环里高频调用的单步航向锁直行纠偏 (默认 Kp=1.5, 最大纠偏=25%)");
        }
    };

    Blockly.Blocks.bf_car_maze_get_yaw = {

        init: function () {
            this.appendDummyInput().appendField("迷宫双轮 读取航向角 (度, 逆时针+)");
            this.setOutput(true, 'Number');
            this.setColour("#00897b");
        }
    };

    Blockly.Blocks.bf_car_maze_init = {

        init: function () {
            this.appendDummyInput()
                .appendField("初始化迷宫双轮 (DRV8837)");
            this.appendValueInput("L_IN1").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">5</field></shadow>")).appendField("左IN1");
            this.appendValueInput("L_IN2").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">6</field></shadow>")).appendField("左IN2");
            this.appendDummyInput()
                .appendField("左向")
                .appendField(new Blockly.FieldDropdown([["反(-1)", "-1"], ["正(1)", "1"]]), "L_DIR");
            this.appendValueInput("R_IN1").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">16</field></shadow>")).appendField("右IN1");
            this.appendValueInput("R_IN2").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">17</field></shadow>")).appendField("右IN2");
            this.appendDummyInput()
                .appendField("右向")
                .appendField(new Blockly.FieldDropdown([["正(1)", "1"], ["反(-1)", "-1"]]), "R_DIR")
                .appendField("I2C")
                .appendField(new Blockly.FieldDropdown([["I2C0", "0"], ["I2C1", "1"]]), "I2C_ID");
            this.appendValueInput("SDA").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">2</field></shadow>")).appendField("SDA");
            this.appendValueInput("SCL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1</field></shadow>")).appendField("SCL");
            this.appendDummyInput()
                .appendField("衰减")
                .appendField(new Blockly.FieldDropdown([["慢衰减(推荐)", "True"], ["快衰减", "False"]]), "DECAY");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
            this.setTooltip("专用初始化 DRV8837 迷宫双轮底盘 + MPU6050 (默认 SCL=1, SDA=2) + KEY1~5 (IO35~39)");
        }
    };

    Blockly.Blocks.bf_car_maze_key_pressed = {

        init: function () {
            this.appendDummyInput()
                .appendField("迷宫按键")
                .appendField(new Blockly.FieldDropdown([
                    ["KEY1 (IO35)", "1"],
                    ["KEY2 (IO36)", "2"],
                    ["KEY3 (IO37)", "3"],
                    ["KEY4 (IO38)", "4"],
                    ["KEY5 (IO39)", "5"]
                ]), "KEY")
                .appendField("被按下?");
            this.setOutput(true, 'Boolean');
            this.setColour("#00897b");
        }
    };

    Blockly.Blocks.bf_car_maze_move = {

        init: function () {
            this.appendDummyInput()
                .appendField("迷宫双轮")
                .appendField(new Blockly.FieldDropdown([
                    ["前进", "forward"],
                    ["后退", "backward"],
                    ["原地左转", "left"],
                    ["原地右转", "right"]
                ]), "ACTION");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">40</field></shadow>")).appendField("速度(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
        }
    };

    Blockly.Blocks.bf_car_maze_read_tof_stable = {

        init: function () {
            this.appendDummyInput().appendField("迷宫 TOF 静止多帧中值测距(mm) 采样");
            this.appendValueInput("SAMPLES").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">3</field></shadow>"));
            this.appendDummyInput().appendField("次");
            this.setInputsInline(true);
            this.setOutput(true, 'Number');
            this.setColour("#00897b");
            this.setTooltip("连续采样取中值滤波，超出量程/无遮挡时安全返回 999 (表示通道畅通)");
        }
    };

    Blockly.Blocks.bf_car_maze_reset_yaw = {

        init: function () {
            this.appendDummyInput().appendField("迷宫双轮 重置航向角为");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendDummyInput().appendField("°");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
        }
    };

    Blockly.Blocks.bf_car_maze_snap_cardinal = {

        init: function () {
            this.appendDummyInput()
                .appendField("对齐正交主方向(0/90/180/-90°)")
                .appendField(new Blockly.FieldDropdown([
                    ["基于当前偏航角", "current"],
                    ["基于输入角度", "custom"]
                ]), "SOURCE");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendDummyInput().appendField("°");
            this.setInputsInline(true);
            this.setOutput(true, 'Number');
            this.setColour("#00897b");
            this.setTooltip("将偏航角吸附到最接近的迷宫正交方向 (0° / 90° / 180° / -90°)，抑制累计跑偏");
        }
    };

    Blockly.Blocks.bf_car_maze_stop = {

        init: function () {
            this.appendDummyInput()
                .appendField("迷宫双轮 停止方式")
                .appendField(new Blockly.FieldDropdown([
                    ["立即刹车 (11 Brake)", "True"],
                    ["自由滑行 (00 Coast)", "False"]
                ]), "BRAKE");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
        }
    };

    Blockly.Blocks.bf_car_maze_turn_by = {

        init: function () {
            this.appendDummyInput()
                .appendField("迷宫双轮 相对转向")
                .appendField(new Blockly.FieldDropdown([
                    ["逆时针左转 (+)", "1"],
                    ["顺时针右转 (-)", "-1"]
                ]), "DIR");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>")).appendField("角度");
            this.appendDummyInput().appendField("°");
            this.appendValueInput("MAX_PCT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>")).appendField("最大速度%");
            this.appendValueInput("MIN_PCT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">62</field></shadow>")).appendField("最小启动%");
            this.appendValueInput("TOL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0.5</field></shadow>")).appendField("容差°");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
            this.setTooltip("在当前航向基础上相对转向指定角度，带静摩擦踢出与 11 H桥刹车");
        }
    };

    Blockly.Blocks.bf_car_maze_turn_strict = {

        init: function () {
            this.appendDummyInput().appendField("迷宫双轮 严格转向到");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>"));
            this.appendDummyInput().appendField("°");
            this.appendValueInput("TOL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0.5</field></shadow>")).appendField("容差°");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
            this.setTooltip("先按设定容差转向，若偶发未完全收敛则自动放宽至 >=1.0° 补调一次");
        }
    };

    Blockly.Blocks.bf_car_maze_turn_to = {

        init: function () {
            this.appendDummyInput().appendField("迷宫双轮 转至绝对角度");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>"));
            this.appendDummyInput().appendField("°");
            this.appendValueInput("MAX_PCT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>")).appendField("最大速度%");
            this.appendValueInput("MIN_PCT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">62</field></shadow>")).appendField("最小启动%");
            this.appendValueInput("TOL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0.5</field></shadow>")).appendField("容差°");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00897b");
            this.setTooltip("迷宫 PD 减速 + 防静摩擦卡死踢出 + 动态大角度超时 + 11 H桥刹车转至绝对角 (逆时针+, 顺时针-)");
        }
    };

    Blockly.Blocks.bf_car_mecanum_all_stop = {

        init: function () {
            this.appendDummyInput().appendField("麦轮全部停止");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00bcd4");
        }
    };

    Blockly.Blocks.bf_car_mecanum_move = {

        init: function () {
            this.appendDummyInput()
                .appendField("麦轮平移 方向")
                .appendField(new Blockly.FieldDropdown([
                    ["前进", "前进"], ["后退", "后退"],
                    ["左平移", "左平移"], ["右平移", "右平移"],
                    ["左前", "左前"], ["右前", "右前"],
                    ["左后", "左后"], ["右后", "右后"]
                ]), "DIR")
                .appendField("速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendDummyInput()
                .appendField("航向死锁")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "CLOSED");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00bcd4");
        }
    };

    Blockly.Blocks.bf_car_mecanum_move_dist = {

        init: function () {
            this.appendDummyInput()
                .appendField("麦轮全向定距 方向")
                .appendField(new Blockly.FieldDropdown([
                    ["前进", "前进"], ["后退", "后退"],
                    ["左平移", "左平移"], ["右平移", "右平移"],
                    ["左前", "左前"], ["右前", "右前"],
                    ["左后", "左后"], ["右后", "右后"]
                ]), "DIR")
                .appendField("速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("DISTANCE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>")).appendField("距离(mm)");
            this.appendDummyInput()
                .appendField("高精闭环")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "CLOSED");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00bcd4");
        }
    };

    Blockly.Blocks.bf_car_mecanum_set_accel = {

        init: function () {
            this.appendDummyInput().appendField("设置麦轮平稳加速度");
            this.appendValueInput("ACCEL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">8</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00bcd4");
        }
    };

    Blockly.Blocks.bf_car_mecanum_spin = {

        init: function () {
            this.appendDummyInput().appendField("麦轮原地自转 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">30</field></shadow>"));
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>")).appendField("旋转角度(°)");
            this.appendDummyInput()
                .appendField("闭环")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "CLOSED");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00bcd4");
        }
    };

    Blockly.Blocks.bf_car_mecanum_spin_continuous = {

        init: function () {
            this.appendDummyInput().appendField("麦轮持续自转 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">40</field></shadow>"));
            this.appendDummyInput()
                .appendField("方向")
                .appendField(new Blockly.FieldDropdown([["顺时针(右转)", "1"], ["逆时针(左转)", "-1"]]), "DIR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00bcd4");
        }
    };

    Blockly.Blocks.bf_car_mecanum_vector = {

        init: function () {
            this.appendDummyInput().appendField("麦轮全向矢量运动 前后(%)");
            this.appendValueInput("VY").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendValueInput("VX").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("左右(%)");
            this.appendValueInput("VW").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("自转角速度(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#00bcd4");
        }
    };

    Blockly.Blocks.bf_car_motor_run_dist_open = {

        init: function () {
            this.appendDummyInput()
                .appendField("电机")
                .appendField(new Blockly.FieldDropdown([["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"]]), "id")
                .appendField("速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("DISTANCE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>")).appendField("运行距离(mm)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_motor_run_open = {

        init: function () {
            this.appendDummyInput()
                .appendField("电机")
                .appendField(new Blockly.FieldDropdown([
                    ["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"],
                    ["MD1(直流1)", "5"], ["MD2(直流2)", "6"]
                ]), "id")
                .appendField("速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendDummyInput().appendField("(正前负后)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
            this.setTooltip("控制单个电机按百分比动力运转 (-100% ~ 100%)，支持外接机械臂或风扇");
        }
    };

    Blockly.Blocks.bf_car_motor_run_pid = {

        init: function () {
            this.appendDummyInput()
                .appendField("电机")
                .appendField(new Blockly.FieldDropdown([["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"]]), "id")
                .appendField("闭环恒速(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
            this.setTooltip("后台 100Hz 编码器 PID 闭环恒速运转");
        }
    };

    Blockly.Blocks.bf_car_motor_stop_open = {

        init: function () {
            this.appendDummyInput()
                .appendField("停止电机")
                .appendField(new Blockly.FieldDropdown([
                    ["M1", "1"], ["M2", "2"], ["M3", "3"], ["M4", "4"],
                    ["MD1", "5"], ["MD2", "6"]
                ]), "id");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#607d8b");
        }
    };

    Blockly.Blocks.bf_car_oled_key = {

        init: function () {
            this.appendDummyInput()
                .appendField("OLED 软件注入按键")
                .appendField(new Blockly.FieldDropdown([
                    ["确认 / 进入详情 (OK)", "ok"],
                    ["向左翻页 / 减值 (LEFT)", "left"],
                    ["向右翻页 / 加值 (RIGHT)", "right"],
                    ["长按确认 (OK_LONG)", "ok_long"],
                    ["返回主菜单 / 急停 (LEFT_LONG)", "left_long"],
                    ["退出详情 / 返回 (ESC)", "esc"]
                ]), "KEY");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("通过代码、摇杆、蓝牙或无线消息模拟 OLED 屏幕按键输入");
        }
    };

    Blockly.Blocks.bf_car_oled_rezero_yaw = {

        init: function () {
            this.appendDummyInput().appendField("OLED 偏航角零点重置 (以当前航向为0°)");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("将当前 MPU6050 角度记录为起点零点，屏幕 YAW 显示为 +0.0°");
        }
    };

    Blockly.Blocks.bf_car_play_preset_tone = {

        init: function () {
            this.appendDummyInput()
                .appendField("蜂鸣器 播放提示音")
                .appendField(new Blockly.FieldDropdown([
                    ["开机成功音", "success"],
                    ["按键确认音", "confirm"],
                    ["紧急警报音", "alarm"],
                    ["欢呼旋律", "celebrate"]
                ]), "TONE");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
        }
    };

    Blockly.Blocks.bf_car_play_tone = {

        init: function () {
            this.appendDummyInput().appendField("蜂鸣器 自定义发声");
            this.appendValueInput("FREQ").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1000</field></shadow>")).appendField("频率(Hz)");
            this.appendValueInput("DURATION").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>")).appendField("时长(ms)");
            this.appendValueInput("COUNT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1</field></shadow>")).appendField("次数");
            this.appendValueInput("INTERVAL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>")).appendField("间隔(ms)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
        }
    };

    Blockly.Blocks.bf_car_reset_yaw = {

        init: function () {
            this.appendDummyInput().appendField("重置航向偏航角 (Yaw) 为");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendDummyInput().appendField("°");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
            this.setTooltip("将当前车头朝向设为指定基准偏航角 (默认 0°)");
        }
    };

    Blockly.Blocks.bf_car_rgb_celebrate = {

        init: function () {
            this.appendDummyInput().appendField("板载RGB 播放欢呼庆祝灯效");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
        }
    };

    Blockly.Blocks.bf_car_rgb_preset = {

        init: function () {
            this.appendDummyInput()
                .appendField("板载RGB 设为颜色")
                .appendField(new Blockly.FieldDropdown([
                    ["红色", "red"], ["绿色", "green"], ["蓝色", "blue"],
                    ["黄色", "yellow"], ["青色", "cyan"], ["紫色", "purple"],
                    ["白色", "white"], ["关闭(灭)", "off"]
                ]), "COLOR");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
        }
    };

    Blockly.Blocks.bf_car_ring_bar_meter = {

        init: function () {
            this.appendDummyInput().appendField("灯环进度光柱 当前值");
            this.appendValueInput("VAL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">250</field></shadow>"));
            this.appendValueInput("MAX").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">500</field></shadow>")).appendField("最大值");
            this.appendDummyInput()
                .appendField("配色")
                .appendField(new Blockly.FieldDropdown([["绿→黄→红自动渐变", "True"], ["自定义RGB单色", "False"]]), "AUTO_COLOR");
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("蓝");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
            this.setTooltip("将数值比例映射为环形进度条（可直接接入 TOF050C 测距值）");
        }
    };

    Blockly.Blocks.bf_car_ring_clear = {

        init: function () {
            this.appendDummyInput().appendField("熄灭圆形灯环全部灯珠");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
        }
    };

    Blockly.Blocks.bf_car_ring_effect = {

        init: function () {
            this.appendDummyInput()
                .appendField("播放灯环特效")
                .appendField(new Blockly.FieldDropdown([
                    ["环形彩虹流动", "rainbow_cycle"],
                    ["全环同步彩虹", "rainbow"],
                    ["单色流水填充", "color_wipe"],
                    ["柔和呼吸灯", "breathe"],
                    ["剧场跑马追逐", "theater_chase"]
                ]), "EFFECT");
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">200</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("蓝");
            this.appendValueInput("WAIT_MS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">25</field></shadow>")).appendField("步进间隔(ms)");
            this.appendValueInput("ITERATIONS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1</field></shadow>")).appendField("循环次数");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
        }
    };

    Blockly.Blocks.bf_car_ring_fill_preset = {

        init: function () {
            this.appendDummyInput()
                .appendField("圆形灯环全亮预设颜色")
                .appendField(new Blockly.FieldDropdown([
                    ["红色", "red"], ["绿色", "green"], ["蓝色", "blue"],
                    ["黄色", "yellow"], ["青色", "cyan"], ["紫色", "purple"],
                    ["橙色", "orange"], ["粉色", "pink"], ["白色", "white"], ["关闭", "off"]
                ]), "COLOR");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
        }
    };

    Blockly.Blocks.bf_car_ring_fill_rgb = {

        init: function () {
            this.appendDummyInput().appendField("圆形灯环全亮 RGB");
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">180</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("蓝");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
        }
    };

    Blockly.Blocks.bf_car_ring_init = {

        init: function () {
            this.appendDummyInput().appendField("初始化圆形 RGB 灯环");
            this.appendValueInput("PIN").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">21</field></shadow>")).appendField("引脚");
            this.appendValueInput("NUM_LEDS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">16</field></shadow>")).appendField("灯珠数");
            this.appendValueInput("BRIGHTNESS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>")).appendField("亮度(%)");
            this.appendValueInput("OFFSET").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("零点偏移");
            this.appendDummyInput()
                .appendField("方向")
                .appendField(new Blockly.FieldDropdown([["顺时针", "True"], ["逆时针", "False"]]), "CW");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
            this.setTooltip("初始化 WS2812B 圆形排列 RGB 灯环（默认 16 颗灯珠，引脚 21 或 5）");
        }
    };

    Blockly.Blocks.bf_car_ring_rainbow_step = {

        init: function () {
            this.appendDummyInput().appendField("环形彩虹流光单步刷新 步进");
            this.appendValueInput("STEP").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">4</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
            this.setTooltip("非阻塞单步推进一帧彩虹环动画，放进主循环不卡顿");
        }
    };

    Blockly.Blocks.bf_car_ring_set_angle = {

        init: function () {
            this.appendDummyInput().appendField("按圆周角度点亮 角度(0~360°)");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendValueInput("WIDTH").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">3</field></shadow>")).appendField("宽度(颗)");
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">200</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("蓝");
            this.appendDummyInput()
                .appendField(new Blockly.FieldDropdown([["熄灭其余灯", "True"], ["保持其余灯", "False"]]), "CLEAR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
            this.setTooltip("根据圆周角度点亮对应方向扇区，适合指示障碍物或转向方位");
        }
    };

    Blockly.Blocks.bf_car_ring_set_brightness = {

        init: function () {
            this.appendDummyInput().appendField("设置圆形灯环亮度(%)");
            this.appendValueInput("BRIGHTNESS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
        }
    };

    Blockly.Blocks.bf_car_ring_set_half = {

        init: function () {
            this.appendDummyInput()
                .appendField("点亮方向半环")
                .appendField(new Blockly.FieldDropdown([
                    ["前半环 (车头)", "front"],
                    ["后半环 (车尾/刹车)", "back"],
                    ["左半环 (左转)", "left"],
                    ["右半环 (右转)", "right"],
                    ["全环", "all"]
                ]), "SIDE")
                .appendField("颜色")
                .appendField(new Blockly.FieldDropdown([
                    ["红色", "red"], ["绿色", "green"], ["蓝色", "blue"],
                    ["黄色", "yellow"], ["青色", "cyan"], ["紫色", "purple"],
                    ["橙色", "orange"], ["白色", "white"], ["关闭", "off"]
                ]), "COLOR")
                .appendField(new Blockly.FieldDropdown([["熄灭其余灯", "True"], ["保持其余灯", "False"]]), "CLEAR");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
        }
    };

    Blockly.Blocks.bf_car_ring_set_pixel = {

        init: function () {
            this.appendDummyInput().appendField("点亮灯环第");
            this.appendValueInput("INDEX").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("颗 红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("蓝");
            this.appendDummyInput()
                .appendField(new Blockly.FieldDropdown([["保持其余灯", "False"], ["熄灭其余灯", "True"]]), "CLEAR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
        }
    };

    Blockly.Blocks.bf_car_ring_set_sector = {

        init: function () {
            this.appendDummyInput().appendField("点亮灯环扇区 从第");
            this.appendValueInput("START").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.appendValueInput("END").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">7</field></shadow>")).appendField("颗到第");
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("颗 红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("蓝");
            this.appendDummyInput()
                .appendField(new Blockly.FieldDropdown([["保持其余灯", "False"], ["熄灭其余灯", "True"]]), "CLEAR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
            this.setTooltip("支持跨 0 号灯珠首尾环绕的圆形扇区点亮");
        }
    };

    Blockly.Blocks.bf_car_ring_spinner_step = {

        init: function () {
            this.appendDummyInput().appendField("旋转雷达彗星灯单步刷新");
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">180</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("蓝");
            this.appendValueInput("TAIL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">4</field></shadow>")).appendField("拖尾灯数");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ec407a");
            this.setTooltip("非阻塞单步推进一帧旋转光环动画，放进主循环不卡顿底盘控制");
        }
    };

    Blockly.Blocks.bf_car_save_calib_file = {

        init: function () {
            this.appendDummyInput()
                .appendField("保存当前参数到 JSON 文件")
                .appendField(new Blockly.FieldDropdown([
                    ["当前底盘默认文件", "current"],
                    ["calib.json (麦轮)", "calib.json"],
                    ["calib_diff.json (双轮AT8236)", "calib_diff.json"],
                    ["calib_skid.json (四驱普通)", "calib_skid.json"],
                    ["maze_calib.json (DRV8837迷宫)", "maze_calib.json"]
                ]), "FILE");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#5c6bc0");
            this.setTooltip("将当前运行中的轮周长、轮距、正反方向、陀螺仪系数等参数写入指定 JSON 持久化保存");
        }
    };

    Blockly.Blocks.bf_car_set_deadzone_comp = {

        init: function () {
            this.appendDummyInput().appendField("双轮死区动力补偿");
            this.appendValueInput("LEFT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("左轮");
            this.appendValueInput("RIGHT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("右轮");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4caf50");
        }
    };

    Blockly.Blocks.bf_car_set_gyro_scale = {

        init: function () {
            this.appendDummyInput().appendField("设置陀螺仪比例系数 (Scale Factor)");
            this.appendValueInput("FACTOR").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">1.0091</field></shadow>"));
            this.appendDummyInput()
                .appendField("保存")
                .appendField(new Blockly.FieldDropdown([
                    ["仅本次生效", "none"],
                    ["保存到当前底盘JSON", "current"],
                    ["calib_diff.json", "calib_diff.json"],
                    ["calib.json", "calib.json"],
                    ["calib_skid.json", "calib_skid.json"],
                    ["maze_calib.json", "maze_calib.json"]
                ]), "SAVE_TARGET");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
            this.setTooltip("设置不同车子/不同陀螺仪对应的物理标度系数，可选持久化保存到 JSON");
        }
    };

    Blockly.Blocks.bf_car_set_mpu6050_upside_down = {

        init: function () {
            this.appendDummyInput()
                .appendField("设置 MPU6050 倒置安装")
                .appendField(new Blockly.FieldDropdown([["正常朝上", "False"], ["倒置安装", "True"]]), "MODE");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
        }
    };

    Blockly.Blocks.bf_car_set_oled_custom_line = {

        init: function () {
            this.appendDummyInput()
                .appendField("设置 OLED 自定义展示文本 第")
                .appendField(new Blockly.FieldDropdown([["1", "1"], ["2", "2"], ["3", "3"]]), "LINE")
                .appendField("行 内容");
            this.appendValueInput("TEXT").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\"></field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("设置 OLED 屏幕 USER 页面预留的自定义文本行（比赛展示/计分使用）");
        }
    };

    Blockly.Blocks.bf_car_set_rgb_color = {

        init: function () {
            this.appendDummyInput().appendField("板载RGB 自定义");
            this.appendValueInput("R").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">255</field></shadow>")).appendField("红");
            this.appendValueInput("G").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("绿");
            this.appendValueInput("B").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("蓝");
            this.appendValueInput("BRIGHTNESS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20</field></shadow>")).appendField("亮度(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
        }
    };

    Blockly.Blocks.bf_car_set_smooth_drive = {

        init: function () {
            this.appendDummyInput()
                .appendField("设置底盘平滑加减速")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "ENABLE");
            this.appendValueInput("ACCEL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">25</field></shadow>")).appendField("加速度斜率");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("开启后底盘启动与停止均平滑过渡，杜绝车轮打滑与冲击");
        }
    };

    Blockly.Blocks.bf_car_skid_drive = {

        init: function () {
            this.appendDummyInput().appendField("四驱差速转弯 左侧速度(%)");
            this.appendValueInput("LEFT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("RIGHT").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>")).appendField("右侧速度(%)");
            this.appendDummyInput()
                .appendField("航向锁")
                .appendField(new Blockly.FieldDropdown([["关闭", "False"], ["开启", "True"]]), "LOCK");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff9800");
        }
    };

    Blockly.Blocks.bf_car_skid_spin = {

        init: function () {
            this.appendDummyInput().appendField("四驱原地自转 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">30</field></shadow>"));
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>")).appendField("旋转角度(°)");
            this.appendDummyInput()
                .appendField("闭环")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "CLOSED");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff9800");
        }
    };

    Blockly.Blocks.bf_car_skid_spin_continuous = {

        init: function () {
            this.appendDummyInput().appendField("四驱持续自转 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">40</field></shadow>"));
            this.appendDummyInput()
                .appendField("方向")
                .appendField(new Blockly.FieldDropdown([["顺时针(右转)", "1"], ["逆时针(左转)", "-1"]]), "DIR");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff9800");
        }
    };

    Blockly.Blocks.bf_car_skid_stop = {

        init: function () {
            this.appendDummyInput().appendField("四驱全部停止");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff9800");
        }
    };

    Blockly.Blocks.bf_car_skid_straight = {

        init: function () {
            this.appendDummyInput().appendField("四驱直行 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendDummyInput().appendField("(正前负后)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff9800");
        }
    };

    Blockly.Blocks.bf_car_skid_straight_dist = {

        init: function () {
            this.appendDummyInput().appendField("四驱定距行驶 速度(%)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>"));
            this.appendValueInput("DISTANCE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">100</field></shadow>")).appendField("距离(mm)");
            this.appendDummyInput()
                .appendField("高精闭环")
                .appendField(new Blockly.FieldDropdown([["开启", "True"], ["关闭", "False"]]), "CLOSED");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff9800");
        }
    };

    Blockly.Blocks.bf_car_spin_to_angle = {

        init: function () {
            this.appendDummyInput().appendField("闭环自转到目标绝对角度");
            this.appendValueInput("ANGLE").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">90</field></shadow>")).appendField("角度(°)");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">40</field></shadow>")).appendField("速度(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
            this.setTooltip("陀螺仪高精度定角自转，到达目标角度自动反接制动刹停");
        }
    };

    Blockly.Blocks.bf_car_sync_color_to_rgb = {

        init: function () {
            this.appendDummyInput().appendField("将识别到的颜色同步显示到车身 RGB 灯");
            this.appendValueInput("BRIGHTNESS").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">20</field></shadow>")).appendField("亮度(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#e91e63");
            this.setTooltip("识别到什么颜色，车身板载 WS2812 RGB 氛围灯就同步点亮什么颜色");
        }
    };

    Blockly.Blocks.bf_car_sync_oled_auto = {

        init: function () {
            this.appendDummyInput().appendField("自动同步小车实际车况到 OLED 仪表盘 (车速/偏航/颜色/电量)");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("自动从小车已初始化的电机、MPU6050、颜色传感器与电池读取真实数据并刷新到 OLED 屏幕");
        }
    };

    Blockly.Blocks.bf_car_sync_oled_manual = {

        init: function () {
            this.appendDummyInput()
                .appendField("手动更新 OLED 仪表盘")
                .appendField("运行状态")
                .appendField(new Blockly.FieldDropdown([["运行", "True"], ["停止", "False"]]), "RUNNING");
            this.appendValueInput("SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">50</field></shadow>")).appendField("速度(%)");
            this.appendValueInput("YAW").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>")).appendField("偏航角(°)");
            this.appendValueInput("COLOR").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\">RED</field></shadow>")).appendField("颜色");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#009688");
            this.setTooltip("手动向 OLED 仪表盘填入指定状态、速度、航向角与颜色数据");
        }
    };

    Blockly.Blocks.bf_car_teleop_pad_update = {

        init: function () {
            this.appendDummyInput()
                .appendField("手柄遥控底盘 将手柄摇杆实时映射到")
                .appendField(new Blockly.FieldDropdown([
                    ["四轮麦轮全向底盘", "mecanum"],
                    ["四轮普通驱动底盘", "skid"],
                    ["双轮差速驱动底盘", "diff"]
                ]), "CHASSIS_TYPE");
            this.appendValueInput("MAX_SPEED").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">60</field></shadow>")).appendField("最高限速(%)");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#2196f3");
            this.setTooltip("放于主循环中：摇杆自动全向平移与自转，按键联动");
        }
    };

    Blockly.Blocks.bf_car_tof_change_addr = {

        init: function () {
            this.appendDummyInput().appendField("修改 TOF050C I2C 地址为");
            this.appendValueInput("ADDR").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\">0x30</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff5722");
            this.setTooltip("动态修改 TOF050C 从机地址（避免与同为 0x29 的颜色传感器冲突，断电后恢复默认 0x29）");
        }
    };

    Blockly.Blocks.bf_car_tof_init = {

        init: function () {
            this.appendDummyInput()
                .appendField("初始化 TOF050C 激光测距")
                .appendField(new Blockly.FieldDropdown([["I2C1", "1"], ["I2C0", "0"]]), "I2C_ID");
            this.appendValueInput("SDA").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">9</field></shadow>")).appendField("SDA");
            this.appendValueInput("SCL").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">8</field></shadow>")).appendField("SCL");
            this.appendValueInput("ADDR").setCheck('String').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"text\"><field name=\"TEXT\">0x29</field></shadow>")).appendField("地址");
            this.appendDummyInput()
                .appendField("量程")
                .appendField(new Blockly.FieldDropdown([
                    ["2x (50cm 默认)", "2"],
                    ["1x (20cm 高精)", "1"],
                    ["3x (60cm 远距)", "3"]
                ]), "SCALING");
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff5722");
            this.setTooltip("初始化 TOF050C (VL6180X) 激光测距传感器，支持自定义 I2C 总线、引脚、从机地址与量程倍率");
        }
    };

    Blockly.Blocks.bf_car_tof_is_ready = {

        init: function () {
            this.appendDummyInput().appendField("TOF050C 连续测距新数据就绪?");
            this.setOutput(true, 'Boolean');
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_is_valid = {

        init: function () {
            this.appendDummyInput().appendField("TOF050C 最近一次测距是否有效?");
            this.setOutput(true, 'Boolean');
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_read_cm = {

        init: function () {
            this.appendDummyInput()
                .appendField("TOF050C 单次测距 (cm)")
                .appendField(new Blockly.FieldDropdown([["异常返回-1", "False"], ["忽略状态强读", "True"]]), "IGNORE_ERR");
            this.setOutput(true, 'Number');
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_read_continuous = {

        init: function () {
            this.appendDummyInput().appendField("读取 TOF050C 连续测距结果 (mm)");
            this.setOutput(true, 'Number');
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_read_lux = {

        init: function () {
            this.appendDummyInput()
                .appendField("读取 TOF050C 环境光照度 (Lux) 增益")
                .appendField(new Blockly.FieldDropdown([
                    ["5x (默认)", "2"], ["1x", "6"], ["2.5x", "3"], ["10x", "1"], ["20x", "0"], ["40x", "7"]
                ]), "GAIN");
            this.setOutput(true, 'Number');
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_read_mm = {

        init: function () {
            this.appendDummyInput()
                .appendField("TOF050C 单次测距 (mm)")
                .appendField(new Blockly.FieldDropdown([["异常返回-1", "False"], ["忽略状态强读", "True"]]), "IGNORE_ERR");
            this.setOutput(true, 'Number');
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_set_offset = {

        init: function () {
            this.appendDummyInput().appendField("设置 TOF050C 测距零点偏移(mm)");
            this.appendValueInput("OFFSET").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">0</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_set_scaling = {

        init: function () {
            this.appendDummyInput()
                .appendField("设置 TOF050C 量程倍率为")
                .appendField(new Blockly.FieldDropdown([
                    ["1x (0~20cm)", "1"],
                    ["2x (0~50cm)", "2"],
                    ["3x (0~60cm)", "3"]
                ]), "SCALING");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_start_continuous = {

        init: function () {
            this.appendDummyInput().appendField("启动 TOF050C 连续测距 周期(ms)");
            this.appendValueInput("PERIOD").setCheck('Number').setShadowDom(Blockly.utils.xml.textToDom("<shadow type=\"math_number\"><field name=\"NUM\">40</field></shadow>"));
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_status_msg = {

        init: function () {
            this.appendDummyInput()
                .appendField("获取 TOF050C 测距状态说明")
                .appendField(new Blockly.FieldDropdown([["中文", "zh"], ["英文", "en"]]), "LANG");
            this.setOutput(true, 'String');
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_tof_stop_continuous = {

        init: function () {
            this.appendDummyInput().appendField("停止 TOF050C 连续测距");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#ff5722");
        }
    };

    Blockly.Blocks.bf_car_update_mpu6050 = {

        init: function () {
            this.appendDummyInput().appendField("更新 MPU6050 姿态数据");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#9c27b0");
        }
    };

    Blockly.Blocks.bf_car_wait_key_press = {

        init: function () {
            this.appendDummyInput()
                .appendField("等待板载按键")
                .appendField(new Blockly.FieldDropdown([
                    ["KEY1(IO35)", "1"], ["KEY2(IO36)", "2"], ["KEY3(IO37)", "3"],
                    ["KEY4(IO38)", "4"], ["KEY5(IO39)", "5"], ["任意按键", "0"]
                ]), "KEY")
                .appendField("被按下");
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour("#4a90e2");
            this.setTooltip("阻塞程序，直到按下指定按键 (KEY1~KEY5) 后继续执行");
        }
    };


  global.BF = global.BF || {};
  global.BF.carApiBlockCount = 157;
  global.BF.blockSdkVersion = "2.2.0";
})(window);
