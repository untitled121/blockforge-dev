/** 自动生成：所有 Mixly v2 模块（blocks + generators + toolbox）*/

/**
 * 自动生成 Mixly 模块：yugege-base-v2 → npm run gen:block-modules
 */
(function (global) {
  'use strict';
  var B = Blockly.Blocks;
    const I2C_OPTS = [['I2C0', '0'], ['I2C1', '1']];
    const MUX_CH_OPTS = [['CH0', '0'], ['CH1', '1'], ['CH2', '2'], ['CH3', '3']];
    const MUX_ADDR_OPTS = [
        ['0x70', '0x70'], ['0x71', '0x71'], ['0x72', '0x72'], ['0x73', '0x73'],
        ['0x74', '0x74'], ['0x75', '0x75'], ['0x76', '0x76'], ['0x77', '0x77']
    ];
    const COLOR_LIST = [
        ['红色', '红色'], ['绿色', '绿色'], ['蓝色', '蓝色'],
        ['黄色', '黄色'], ['青色', '青色'], ['紫色', '紫色'],
        ['白色', '白色'], ['熄灭', '熄灭']
    ];

    // -----------------------------------------------------------------
    // 1. I2C 与多路复用 (YG_BASE_CAT_BUS)
    // -----------------------------------------------------------------
    B.yg_base_mux_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('PCA9546')
                .appendField(new Blockly.FieldTextInput('mux0'), 'NAME')
                .appendField(new Blockly.FieldDropdown(I2C_OPTS), 'I2C_ID');
            this.appendValueInput('SDA').setCheck('Number').appendField('SDA');
            this.appendValueInput('SCL').setCheck('Number').appendField('SCL');
            this.appendDummyInput()
                .appendField('地址')
                .appendField(new Blockly.FieldDropdown(MUX_ADDR_OPTS), 'ADDR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '初始化 PCA9546ADR 4 通道 I2C 复用器，隔离同址 0x29 等传感器。',
                '名称(变量名); 总线 I2C0/I2C1; SDA/SCL 引脚; 地址(0x70~0x77)。',
                'mux0, I2C0, SDA=20, SCL=19, 地址=0x70。',
                '必须先执行本块再初始化挂载在 CH0~CH3 下的 TOF/颜色/IMU/OLED。'
            ));
        }
    };

    B.yg_base_mux_select = {
        init: function () {
            this.appendDummyInput()
                .appendField('PCA9546')
                .appendField(new Blockly.FieldTextInput('mux0'), 'NAME')
                .appendField('切至')
                .appendField(new Blockly.FieldDropdown(MUX_CH_OPTS), 'CH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '手动选通 PCA9546 指定单通道 (0~3)。',
                '复用器名称; 通道 CH0~CH3。',
                'mux0, CH0。',
                '使用复用传感器对象时底层会自动切换，仅手动调试总线时需本块。'
            ));
        }
    };

    B.yg_base_mux_disable = {
        init: function () {
            this.appendDummyInput()
                .appendField('PCA9546')
                .appendField(new Blockly.FieldTextInput('mux0'), 'NAME')
                .appendField('关全部通道');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '关闭 PCA9546 全部 4 个下级通道，隔离下挂设备。',
                '复用器名称。',
                'mux0。',
                '扫描根总线或隔离冲突设备前调用。'
            ));
        }
    };

    B.yg_base_mux_channel = {
        init: function () {
            this.appendDummyInput()
                .appendField('复用通道')
                .appendField(new Blockly.FieldTextInput('mux0'), 'NAME')
                .appendField(new Blockly.FieldDropdown(MUX_CH_OPTS), 'CH');
            this.setOutput(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '返回兼容 machine.I2C 接口的 PCA9546 通道代理对象。',
                '复用器名称; 通道 CH0~CH3。',
                'mux0, CH0。',
                '读写前会自动切换至目标通道，避免两个 0x29 设备地址撞车。'
            ));
        }
    };

    B.yg_base_gpio_allocations = {
        init: function () {
            this.appendDummyInput().appendField('GPIO占用表');
            this.setOutput(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '返回当前 gpio_guard 登记的所有引脚/I2C 总线占有信息。',
                '无参数。',
                '返回 dict（引脚号 -> 归属与角色）。',
                '排查 GPIO 引脚冲突报错时可打印该字典定位占有者。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 2. 按键 · RGB · 蜂鸣器 (YG_BASE_CAT_IO)
    // -----------------------------------------------------------------
    B.yg_base_keys_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('按键组')
                .appendField(new Blockly.FieldTextInput('keys0'), 'NAME')
                .appendField('映射')
                .appendField(new Blockly.FieldTextInput('KEY1:35,KEY2:36,KEY3:37'), 'MAP')
                .appendField(new Blockly.FieldDropdown([['低有效(0)', '0'], ['高有效(1)', '1']]), 'ACTIVE');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '显式绑定多按键 GPIO 并自动登记到全局 KeyRegistry 注册表。',
                '组名; 键名:IO 列表(如 KEY1:35,KEY5:39); 有效电平(0或1)。',
                'keys0, KEY1:35,KEY2:36,KEY3:37, 低有效(0)。',
                '注册后可在任意运动块急停框填入如 KEY5 实现硬件急停。'
            ));
        }
    };

    B.yg_base_keys_cfg = {
        init: function () {
            this.appendDummyInput()
                .appendField('按键时序')
                .appendField(new Blockly.FieldTextInput('keys0'), 'NAME');
            this.appendValueInput('DEB').setCheck('Number').appendField('消抖ms');
            this.appendValueInput('DBL').setCheck('Number').appendField('双击ms');
            this.appendValueInput('LNG').setCheck('Number').appendField('长按ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '调整按键状态机的消抖、双击判定窗口与长按阈值。',
                '按键组名称; 消抖(10~50ms); 双击(150~400ms); 长按(400~1500ms)。',
                'keys0, 消抖=30ms, 双击=280ms, 长按=800ms。',
                '必须放在对应按键组初始化积木之后。'
            ));
        }
    };

    B.yg_base_keys_is_down = {
        init: function () {
            this.appendDummyInput()
                .appendField('按键')
                .appendField(new Blockly.FieldTextInput('keys0'), 'NAME')
                .appendField(new Blockly.FieldTextInput('KEY1'), 'KEY')
                .appendField('按下?');
            this.setOutput(true, 'Boolean');
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '实时非阻塞读取指定按键组内的某键是否处于按下状态。',
                '按键组名; 键名(如 KEY1)。',
                'keys0, KEY1。',
                '适合循环急停判断，延迟低于 1ms。'
            ));
        }
    };

    B.yg_base_keys_is_pressed = {
        init: function () {
            this.appendDummyInput()
                .appendField('全局按键')
                .appendField(new Blockly.FieldTextInput('KEY5'), 'KEY')
                .appendField('按下?');
            this.setOutput(true, 'Boolean');
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '通过 KeyRegistry 全局按名称查询任意已初始化按键是否按下。',
                '已注册键名(如 KEY5)。',
                'KEY5。',
                '需先通过【按键组】块绑定该键名对应的 GPIO，否则报 RuntimeError。'
            ));
        }
    };

    B.yg_base_keys_check_event = {
        init: function () {
            this.appendDummyInput()
                .appendField('按键事件')
                .appendField(new Blockly.FieldTextInput('keys0'), 'NAME')
                .appendField(new Blockly.FieldTextInput('KEY1'), 'KEY')
                .appendField(new Blockly.FieldDropdown([['单击', 'single'], ['双击', 'double'], ['长按', 'long']]), 'EVT');
            this.setOutput(true, 'Boolean');
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '推进非阻塞状态机并消费判定指定按键的单击/双击/长按事件。',
                '按键组名; 键名; 事件类型 single/double/long。',
                'keys0, KEY1, 单击。',
                '请在主循环高频(如 10~20ms)调用以精准捕获双击与长按。'
            ));
        }
    };

    B.yg_base_keys_wait_press = {
        init: function () {
            this.appendDummyInput()
                .appendField('等待按下')
                .appendField(new Blockly.FieldTextInput('keys0'), 'NAME')
                .appendField(new Blockly.FieldTextInput('KEY1'), 'KEY');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '阻塞等待指定按键完成一次按下并松手（含消抖）。',
                '按键组名; 键名(留空表任意键)。',
                'keys0, KEY1。',
                '常用于发车前等待操作员按确认键开始运行。'
            ));
        }
    };

    B.yg_base_rgb_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('RGB灯')
                .appendField(new Blockly.FieldTextInput('rgb0'), 'NAME');
            this.appendValueInput('PIN').setCheck('Number').appendField('IO');
            this.appendValueInput('CNT').setCheck('Number').appendField('颗数');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '显式初始化 WS2812 状态彩灯引脚并熄灭初始灯珠。',
                '名称; GPIO 引脚号; 灯珠数量(>=1)。',
                'rgb0, IO=48, 颗数=1。',
                '会登记至 gpio_guard，禁止与电机或灯环抢占同引脚。'
            ));
        }
    };

    B.yg_base_rgb_preset = {
        init: function () {
            this.appendDummyInput()
                .appendField('RGB')
                .appendField(new Blockly.FieldTextInput('rgb0'), 'NAME')
                .appendField(new Blockly.FieldDropdown(COLOR_LIST), 'COLOR');
            this.appendValueInput('BRI').setCheck('Number').appendField('亮%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '将状态 RGB 灯点亮为常用预设颜色。',
                'RGB 名称; 预设颜色; 亮度百分比(0~100)。',
                'rgb0, 红色, 亮度=100%。',
                '需先调用【RGB灯】初始化积木。'
            ));
        }
    };

    B.yg_base_rgb_color = {
        init: function () {
            this.appendDummyInput()
                .appendField('RGB')
                .appendField(new Blockly.FieldTextInput('rgb0'), 'NAME');
            this.appendValueInput('R').setCheck('Number').appendField('R');
            this.appendValueInput('G').setCheck('Number').appendField('G');
            this.appendValueInput('B').setCheck('Number').appendField('B');
            this.appendValueInput('BRI').setCheck('Number').appendField('亮%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '按自定义 RGB(0~255) 三原色与亮度百分比控制状态灯。',
                'RGB 名称; R/G/B (0~255); 亮% (0~100)。',
                'rgb0, (255, 120, 0), 100%。',
                '亮度为 0 时直接熄灭灯珠。'
            ));
        }
    };

    B.yg_base_buz_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('蜂鸣器')
                .appendField(new Blockly.FieldTextInput('buz0'), 'NAME');
            this.appendValueInput('PIN').setCheck('Number').appendField('IO');
            this.appendValueInput('FREQ').setCheck('Number').appendField('默认Hz');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '初始化无源蜂鸣器 PWM 引脚、静默输出并配置默认音高。',
                '名称; GPIO 引脚(板载常为 14); 默认频率(100~10000Hz)。',
                'buz0, IO=14, 默认=3000Hz。',
                '避免与同时占用 GPIO14 的编码器或 OLED 声效冲突。'
            ));
        }
    };

    B.yg_base_buz_beep = {
        init: function () {
            this.appendDummyInput()
                .appendField('鸣叫')
                .appendField(new Blockly.FieldTextInput('buz0'), 'NAME');
            this.appendValueInput('FREQ').setCheck('Number').appendField('Hz');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '以指定频率与时长播放单音提示音（阻塞时长等于 ms）。',
                '蜂鸣器名称; 频率(100~10000Hz); 时长(>=1ms)。',
                'buz0, 2800Hz, 50ms。',
                '运行结束会自动释放 PWM 并拉低静默。'
            ));
        }
    };

    B.yg_base_buz_preset = {
        init: function () {
            this.appendDummyInput()
                .appendField('音效')
                .appendField(new Blockly.FieldTextInput('buz0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['成功(双升)', 'success'], ['提示(高音)', 'ready'], ['报警(长低)', 'error'], ['短点击', 'click']
                ]), 'PRESET');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '播放语义化多音阶状态提示音。',
                '蜂鸣器名称; 音效类型(success/ready/error/click)。',
                'buz0, success。',
                '适合发车前自检完成或传感器异常处理提示。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 3. 电池监测 (YG_BASE_CAT_POWER)
    // -----------------------------------------------------------------
    B.yg_base_bat_init_ph = {
        init: function () {
            this.appendDummyInput()
                .appendField('电池')
                .appendField(new Blockly.FieldTextInput('bat0'), 'NAME')
                .appendField('占位(无硬件)');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#66bb6a');
            this.setTooltip(tip(
                '以显式占位模式初始化电池对象，不谎报假 8.2V，读电压恒返回 0.0V。',
                '名称(变量名)。',
                'bat0, mode=placeholder。',
                '仅首次读数串口提示未接硬件，适合无分压电路底板保留接口。'
            ));
        }
    };

    B.yg_base_bat_init_adc = {
        init: function () {
            this.appendDummyInput()
                .appendField('电池ADC')
                .appendField(new Blockly.FieldTextInput('bat0'), 'NAME');
            this.appendValueInput('PIN').setCheck('Number').appendField('IO');
            this.appendValueInput('DIV').setCheck('Number').appendField('分压');
            this.appendValueInput('LOW_V').setCheck('Number').appendField('低压V');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#66bb6a');
            this.setTooltip(tip(
                '绑定真实分压 ADC 引脚并配置分压倍数与 2S 低压告警阈值。',
                '名称; ADC GPIO; 分压倍数(>0, Vbat/Vadc); 低压阈值(V)。',
                'bat0, IO=7, 分压=4.0, 低压=6.8V。',
                '读取时内部自动执行多次采样均值与 EMA 一阶滤波。'
            ));
        }
    };

    B.yg_base_bat_voltage = {
        init: function () {
            this.appendDummyInput()
                .appendField('电压(V)')
                .appendField(new Blockly.FieldTextInput('bat0'), 'NAME');
            this.setOutput(true, 'Number');
            this.setColour('#66bb6a');
            this.setTooltip(tip(
                '读取当前电池滤波电压(V)；占位模式安全返回 0.0。',
                '电池监测对象名。',
                'bat0。',
                '需先调用占位或 ADC 初始化块。'
            ));
        }
    };

    B.yg_base_bat_is_low = {
        init: function () {
            this.appendDummyInput()
                .appendField('低电告警?')
                .appendField(new Blockly.FieldTextInput('bat0'), 'NAME');
            this.setOutput(true, 'Boolean');
            this.setColour('#66bb6a');
            this.setTooltip(tip(
                '判断电池电压是否低于低压阈值；占位模式恒返回 False。',
                '电池监测对象名。',
                'bat0。',
                '低于 6.8V 时建议停止闭环冲刺并更换 2S 锂电池。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 4. 陀螺仪 MPU6050 (YG_BASE_CAT_IMU)
    // -----------------------------------------------------------------
    B.yg_base_imu_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('IMU')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME')
                .appendField(new Blockly.FieldDropdown(I2C_OPTS), 'I2C_ID');
            this.appendValueInput('SDA').setCheck('Number').appendField('SDA');
            this.appendValueInput('SCL').setCheck('Number').appendField('SCL');
            this.appendDummyInput()
                .appendField('地址')
                .appendField(new Blockly.FieldDropdown([['0x68', '0x68'], ['0x69', '0x69']]), 'ADDR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '直连 I2C 初始化 MPU6050 (±250°/s 满量程)，不做反接引脚试探。',
                'IMU 名称; 总线 I2C0/I2C1; SDA/SCL 引脚; 地址 0x68/0x69。',
                'imu, I2C0, SDA=20, SCL=19 (迷宫板常为 SDA=2, SCL=1), 0x68。',
                '初始化后请紧接着放【IMU系数】和【IMU归零】再绑定给小车。'
            ));
        }
    };

    B.yg_base_imu_init_mux = {
        init: function () {
            this.appendDummyInput()
                .appendField('IMU复用')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME')
                .appendField('接')
                .appendField(new Blockly.FieldTextInput('mux0'), 'MUX')
                .appendField(new Blockly.FieldDropdown(MUX_CH_OPTS), 'CH')
                .appendField(new Blockly.FieldDropdown([['0x68', '0x68'], ['0x69', '0x69']]), 'ADDR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '经 PCA9546 多路复用通道初始化 MPU6050。',
                'IMU 名称; 复用器名; 通道 CH0~CH3; 地址 0x68/0x69。',
                'imu, mux0, CH2, 0x68。',
                '复用器对象必须已在画布上方初始化。'
            ));
        }
    };

    B.yg_base_imu_cfg = {
        init: function () {
            this.appendDummyInput()
                .appendField('IMU系数')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME');
            this.appendValueInput('SCALE').setCheck('Number').appendField('比例');
            this.appendDummyInput()
                .appendField(new Blockly.FieldDropdown([['正装', 'False'], ['倒置', 'True']]), 'UPSIDE');
            this.appendValueInput('COEF').setCheck('Number').appendField('滤波');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '配置 MPU6050 实测陀螺仪比例系数、安装正反面与互补滤波权重。',
                'IMU 名称; 比例系数(>0); 安装方向(正/倒置); 滤波(0~1)。',
                '比例=1.0 (麦轮0.998 / 差速1.0091倒置 / 迷宫1.015236), 滤波=0.98。',
                '差速 370 车芯片朝下务必要选【倒置】，否则航向纠偏会反相发散。'
            ));
        }
    };

    B.yg_base_imu_zero = {
        init: function () {
            this.appendDummyInput()
                .appendField('IMU归零')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME');
            this.appendValueInput('SAMPLES').setCheck('Number').appendField('采样');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '静止采样校准 Z 轴陀螺仪零漂并清零偏航角。',
                'IMU 名称; 采样点数(建议 200~600)。',
                'imu, 采样=500。',
                '执行本块期间车体必须保持绝对静止，禁止碰触或震动桌面。'
            ));
        }
    };

    B.yg_base_imu_reset_yaw = {
        init: function () {
            this.appendDummyInput()
                .appendField('重置偏航')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME');
            this.appendValueInput('ANGLE').setCheck('Number').appendField('°');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '将当前连续展开偏航角软重置为指定参考角度(保留比例系数)。',
                'IMU 名称; 目标基准角(°)。',
                'imu, 0°。',
                '适合每圈或每个任务段开头显式对齐参考零点。'
            ));
        }
    };

    B.yg_base_imu_update = {
        init: function () {
            this.appendDummyInput()
                .appendField('刷新IMU')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '读取 I2C 原始 6 轴数据并积分推进连续偏航角一步。',
                'IMU 名称。',
                'imu。',
                '底盘闭环内部会自动刷新，仅自定义循环读角前需主动调用。'
            ));
        }
    };

    B.yg_base_imu_get = {
        init: function () {
            this.appendDummyInput()
                .appendField('IMU')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['连续偏航°', 'yaw'],
                    ['折叠±180°', 'yaw_raw'],
                    ['Z角速度°/s', 'gz'],
                    ['横滚Roll°', 'roll'],
                    ['俯仰Pitch°', 'pitch']
                ]), 'FIELD');
            this.setOutput(true, 'Number');
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '读取 MPU6050 缩放后的连续偏航角、Z 轴角速度或倾角。',
                'IMU 名称; 读取字段(连续偏航不回绕、±180折叠、Z角速度等)。',
                'imu, 连续偏航°。',
                '需先调用 init() 与 【IMU系数】 configure()，未配置会报 RuntimeError。'
            ));
        }
    };

    B.yg_base_imu_calib_manual = {
        init: function () {
            this.appendDummyInput()
                .appendField('手转校准IMU')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME');
            this.appendValueInput('TARGET').setCheck('Number').appendField('目标°');
            this.appendDummyInput()
                .appendField('确认键')
                .appendField(new Blockly.FieldTextInput('KEY1'), 'OK_KEY')
                .appendField('取消')
                .appendField(new Blockly.FieldTextInput('KEY5'), 'ESC_KEY');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '完全脱离车轮，通过贴直尺/墙边手动旋转一圈按确认键校准比例系数。',
                'IMU 名称; 目标转角(通常 360°); 确认键名; 取消键名(留空无取消)。',
                'imu, 目标=360°, 确认=KEY1, 取消=KEY5。',
                '按 1 次确认静止归零 -> 贴墙手转 360° -> 再按 1 次确认即自动更新 gyro_scale。'
            ));
        }
    };

    B.yg_base_imu_file_io = {
        init: function () {
            this.appendDummyInput()
                .appendField('IMU标定')
                .appendField(new Blockly.FieldDropdown([['加载', 'load'], ['保存', 'save']]), 'ACT')
                .appendField(new Blockly.FieldTextInput('imu'), 'NAME')
                .appendField('文件')
                .appendField(new Blockly.FieldTextInput('imu_calib.json'), 'PATH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ab47bc');
            this.setTooltip(tip(
                '显式保存或加载当前 IMU 实例的 gyro_scale 与安装正反配置到指定 JSON。',
                '操作(加载/保存); IMU 名称; 单一 JSON 路径。',
                '加载, imu, imu_calib.json。',
                '严禁隐式读写；加载后会自动调用 configure() 点亮 IMU 配置状态。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 5. 激光测距 TOF050C (YG_BASE_CAT_TOF)
    // -----------------------------------------------------------------
    B.yg_base_tof_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('TOF')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'NAME')
                .appendField(new Blockly.FieldDropdown([['I2C1', '1'], ['I2C0', '0']]), 'I2C_ID');
            this.appendValueInput('SDA').setCheck('Number').appendField('SDA');
            this.appendValueInput('SCL').setCheck('Number').appendField('SCL');
            this.appendDummyInput()
                .appendField('地址')
                .appendField(new Blockly.FieldTextInput('0x29'), 'ADDR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#29b6f6');
            this.setTooltip(tip(
                '直连 I2C 初始化 TOF050C/VL6180X 激光测距（已修复 v1.0 sda/scl 反写坑）。',
                '实例名; 总线 I2C1/I2C0; SDA/SCL; I2C 地址(默认 0x29)。',
                'tof_front, I2C1, SDA=9, SCL=8, 地址=0x29。',
                '挂多颗同址 0x29 时请改用【TOF复用】配合 PCA9546。'
            ));
        }
    };

    B.yg_base_tof_init_mux = {
        init: function () {
            this.appendDummyInput()
                .appendField('TOF复用')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'NAME')
                .appendField('接')
                .appendField(new Blockly.FieldTextInput('mux0'), 'MUX')
                .appendField(new Blockly.FieldDropdown(MUX_CH_OPTS), 'CH')
                .appendField('地址')
                .appendField(new Blockly.FieldTextInput('0x29'), 'ADDR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#29b6f6');
            this.setTooltip(tip(
                '在 PCA9546 复用通道上初始化 TOF050C，支持多颗同址 0x29 TOF 并存。',
                '实例名(如 tof_front / tof_side); 复用器名; 通道 CH0~CH3; 地址(0x29)。',
                'tof_front, mux0, CH0, 0x29。',
                '初始化后请调用【TOF量程】configure() 才能开始读取距离。'
            ));
        }
    };

    B.yg_base_tof_cfg = {
        init: function () {
            this.appendDummyInput()
                .appendField('TOF量程')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'NAME')
                .appendField(new Blockly.FieldDropdown([['2x(400mm)', '2'], ['1x(200mm)', '1'], ['3x(600mm)', '3']]), 'SCALE');
            this.appendValueInput('OFF').setCheck('Number').appendField('偏置mm');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#29b6f6');
            this.setTooltip(tip(
                '配置 TOF050C 量程倍率 (1x/2x/3x) 与硬件零点偏移补偿 (mm)。',
                'TOF 名称; 量程 1/2/3; 偏移(mm)。',
                'tof_front, 2x(400mm), 偏置=0mm。',
                '迷宫巡航固定使用 2x 量程 (max≈510mm, 分辨率 2mm)。'
            ));
        }
    };

    B.yg_base_tof_read_mm = {
        init: function () {
            this.appendDummyInput()
                .appendField('TOF距离mm')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'NAME');
            this.setOutput(true, 'Number');
            this.setColour('#29b6f6');
            this.setTooltip(tip(
                '单次读取 TOF 有效毫米距离；出错或超量程返回 -1。',
                'TOF 实例名。',
                'tof_front。',
                '需判断近距溢出(12/14)或空旷(7/15)请改用【TOF数据帧】。'
            ));
        }
    };

    B.yg_base_tof_read_sample = {
        init: function () {
            this.appendDummyInput()
                .appendField('TOF帧')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'NAME')
                .appendField(new Blockly.FieldDropdown([['距离mm', '0'], ['状态码', '1']]), 'IDX');
            this.setOutput(true, 'Number');
            this.setColour('#29b6f6');
            this.setTooltip(tip(
                '读取 TOF sample 帧的距离(mm)或原始 VL6180X 状态码。',
                'TOF 实例名; 取距离[0]或状态码[1]。',
                'tof_front, 状态码(0=正常, 12/14=近距溢出<10mm, 7/15=超量程)。',
                '连续高速防撞停靠首选状态码 12/14 与距离联动判据。'
            ));
        }
    };

    B.yg_base_tof_flag = {
        init: function () {
            this.appendDummyInput()
                .appendField('TOF状态')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['测量有效?', 'valid'],
                    ['近距溢出(12/14)?', 'overflow'],
                    ['前方空旷(7/15)?', 'clear']
                ]), 'KIND');
            this.setOutput(true, 'Boolean');
            this.setColour('#29b6f6');
            this.setTooltip(tip(
                '基于最近一次 TOF 采样判断有效/近距贴墙溢出/超量程空旷标志。',
                'TOF 实例名; 判断类型。',
                'tof_front, 近距溢出?。',
                '贴近挡板 <10mm 时传感器常触发溢出码 12/14，应立即抱闸防顶死。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 6. 颜色识别 TCS34725 (YG_BASE_CAT_COLOR)
    // -----------------------------------------------------------------
    B.yg_base_color_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('颜色')
                .appendField(new Blockly.FieldTextInput('color0'), 'NAME')
                .appendField(new Blockly.FieldDropdown(I2C_OPTS), 'I2C_ID');
            this.appendValueInput('SDA').setCheck('Number').appendField('SDA');
            this.appendValueInput('SCL').setCheck('Number').appendField('SCL');
            this.appendValueInput('LED').setCheck('Number').appendField('补光IO');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ec407a');
            this.setTooltip(tip(
                '直连 I2C 初始化 TCS34725 颜色传感器 (0x29) 与可选补光 LED 引脚。',
                '实例名; 总线; SDA/SCL; 补光灯 IO(-1 表示不接)。',
                'color0, I2C0, SDA=20, SCL=19, LED=-1。',
                '与 TOF 共用 0x29 时请用【颜色复用】经 PCA9546 隔离。'
            ));
        }
    };

    B.yg_base_color_init_mux = {
        init: function () {
            this.appendDummyInput()
                .appendField('颜色复用')
                .appendField(new Blockly.FieldTextInput('color0'), 'NAME')
                .appendField('接')
                .appendField(new Blockly.FieldTextInput('mux0'), 'MUX')
                .appendField(new Blockly.FieldDropdown(MUX_CH_OPTS), 'CH');
            this.appendValueInput('LED').setCheck('Number').appendField('补光IO');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ec407a');
            this.setTooltip(tip(
                '通过 PCA9546 多路复用通道初始化 TCS34725 颜色传感器。',
                '实例名; 复用器名; 通道 CH0~CH3; 补光 IO(-1 禁用)。',
                'color0, mux0, CH1, LED=-1。',
                '各颜色实例拥有完全私有白平衡系数，绝不互相串扰。'
            ));
        }
    };

    B.yg_base_color_cfg = {
        init: function () {
            this.appendDummyInput()
                .appendField('白平衡')
                .appendField(new Blockly.FieldTextInput('color0'), 'NAME');
            this.appendValueInput('KR').setCheck('Number').appendField('R');
            this.appendValueInput('KG').setCheck('Number').appendField('G');
            this.appendValueInput('KB').setCheck('Number').appendField('B');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ec407a');
            this.setTooltip(tip(
                '显式配置颜色传感器实例的 RGB 白平衡增益系数。',
                '颜色实例名; 白平衡增益 kr/kg/kb (>0)。',
                'color0, (1.0, 1.0, 1.0)。',
                '必须先调用本块或【白平衡校准】后方可调用识别颜色。'
            ));
        }
    };

    B.yg_base_color_calib_white = {
        init: function () {
            this.appendDummyInput()
                .appendField('校准白平衡')
                .appendField(new Blockly.FieldTextInput('color0'), 'NAME');
            this.appendValueInput('SAMPLES').setCheck('Number').appendField('采样');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ec407a');
            this.setTooltip(tip(
                '对准纯白参考卡片采集多次 RGBC 自动计算并应用白平衡系数。',
                '颜色实例名; 采样次数(建议 5~10)。',
                'color0, 采样=5。',
                '严禁隐式写 JSON 文件；校准后可直接识别颜色。'
            ));
        }
    };

    B.yg_base_color_read = {
        init: function () {
            this.appendDummyInput()
                .appendField('颜色值')
                .appendField(new Blockly.FieldTextInput('color0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['英文名', 'name'], ['中文名', 'name_cn'],
                    ['R(0-255)', 'r'], ['G(0-255)', 'g'], ['B(0-255)', 'b']
                ]), 'FIELD');
            this.setOutput(true, null);
            this.setColour('#ec407a');
            this.setTooltip(tip(
                '读取经过白平衡归一化后的颜色名称或 RGB 单通道数值。',
                '颜色实例名; 返回字段。',
                'color0, 英文名(RED/GREEN/BLUE/YELLOW/WHITE/BLACK...)。',
                '尚未白平衡 configure/calibrate_white 前调用会抛出 RuntimeError。'
            ));
        }
    };

    B.yg_base_color_is = {
        init: function () {
            this.appendDummyInput()
                .appendField('颜色')
                .appendField(new Blockly.FieldTextInput('color0'), 'NAME')
                .appendField('是')
                .appendField(new Blockly.FieldDropdown([
                    ['红 RED', 'RED'], ['绿 GREEN', 'GREEN'], ['蓝 BLUE', 'BLUE'],
                    ['黄 YELLOW', 'YELLOW'], ['白 WHITE', 'WHITE'], ['黑 BLACK', 'BLACK'],
                    ['橙 ORANGE', 'ORANGE'], ['青 CYAN', 'CYAN'], ['紫 PURPLE', 'PURPLE']
                ]), 'TGT')
                .appendField('?');
            this.setOutput(true, 'Boolean');
            this.setColour('#ec407a');
            this.setTooltip(tip(
                '判断传感器当前是否识别为指定目标颜色。',
                '颜色实例名; 目标标准色名。',
                'color0, RED。',
                '赛场光照变化明显时，请先执行一次白平衡校准。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 7. 圆形灯环 WS2812 (YG_BASE_CAT_RING)
    // -----------------------------------------------------------------
    B.yg_base_ring_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('灯环')
                .appendField(new Blockly.FieldTextInput('ring0'), 'NAME');
            this.appendValueInput('PIN').setCheck('Number').appendField('IO');
            this.appendValueInput('CNT').setCheck('Number').appendField('灯数');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ffa726');
            this.setTooltip(tip(
                '绑定圆形 WS2812 灯环数据引脚与灯珠数量并灭灯。',
                '名称; GPIO 引脚(常用 21); 灯珠数(>0)。',
                'ring0, IO=21, 灯数=16。',
                '需接着连接【灯环配置】后方可点亮灯效。'
            ));
        }
    };

    B.yg_base_ring_cfg = {
        init: function () {
            this.appendDummyInput()
                .appendField('灯环参数')
                .appendField(new Blockly.FieldTextInput('ring0'), 'NAME');
            this.appendValueInput('BRI').setCheck('Number').appendField('亮%');
            this.appendValueInput('OFF').setCheck('Number').appendField('零偏');
            this.appendDummyInput()
                .appendField(new Blockly.FieldDropdown([['顺时针', 'True'], ['逆时针', 'False']]), 'CW');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ffa726');
            this.setTooltip(tip(
                '设定灯环亮度、逻辑 0° 正前方灯珠索引偏移与旋转方向。',
                '灯环名; 亮%(0~100); 零偏(0~灯数-1); 顺/逆时针。',
                'ring0, 亮度=50%, 零偏=0, 顺时针。',
                '装车后 0 号灯没朝正前方时直接调零偏值即可软件对齐。'
            ));
        }
    };

    B.yg_base_ring_fill = {
        init: function () {
            this.appendDummyInput()
                .appendField('灯环全色')
                .appendField(new Blockly.FieldTextInput('ring0'), 'NAME')
                .appendField(new Blockly.FieldDropdown(COLOR_LIST), 'COLOR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ffa726');
            this.setTooltip(tip(
                '填充整圈灯环为同一颜色并立即刷新显示。',
                '灯环名; 颜色名(选熄灭则全关)。',
                'ring0, 蓝色。',
                '包含自动 show() 刷新，无需额外刷屏块。'
            ));
        }
    };

    B.yg_base_ring_angle = {
        init: function () {
            this.appendDummyInput()
                .appendField('灯环指角')
                .appendField(new Blockly.FieldTextInput('ring0'), 'NAME');
            this.appendValueInput('ANG').setCheck('Number').appendField('°');
            this.appendValueInput('W').setCheck('Number').appendField('宽');
            this.appendDummyInput().appendField(new Blockly.FieldDropdown(COLOR_LIST), 'COLOR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ffa726');
            this.setTooltip(tip(
                '按 0~360° 圆周角度点亮最接近位置的连续几颗灯珠，适合航向/目标指向。',
                '灯环名; 角度(°); 亮灯颗数(>=1); 颜色。',
                'ring0, 0°, 宽=1, 青色。',
                '直接传入 IMU 偏航角即可实现动态电子罗盘灯效。'
            ));
        }
    };

    B.yg_base_ring_half = {
        init: function () {
            this.appendDummyInput()
                .appendField('灯环半区')
                .appendField(new Blockly.FieldTextInput('ring0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['前半环', 'front'], ['后半环', 'back'], ['左半环', 'left'], ['右半环', 'right'], ['全环', 'all']
                ]), 'SIDE')
                .appendField(new Blockly.FieldDropdown(COLOR_LIST), 'COLOR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ffa726');
            this.setTooltip(tip(
                '点亮小车前方/后方/左侧/右侧方向指示半环。',
                '灯环名; 方向区; 颜色。',
                'ring0, 前半环, 白色。',
                '依赖【灯环参数】的零点偏移标定，以保证方向朝向车身几何中心。'
            ));
        }
    };

    B.yg_base_ring_bar = {
        init: function () {
            this.appendDummyInput()
                .appendField('灯环进度')
                .appendField(new Blockly.FieldTextInput('ring0'), 'NAME');
            this.appendValueInput('VAL').setCheck('Number').appendField('值');
            this.appendValueInput('MAX').setCheck('Number').appendField('上限');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ffa726');
            this.setTooltip(tip(
                '按 值/上限 比例在圆环上渲染绿->黄->红渐变进度表。',
                '灯环名; 当前值; 满刻度上限(>0)。',
                'ring0, 值=50, 上限=100。',
                '可用于实时可视化电池电量、测距接近度或当前转速占比。'
            ));
        }
    };

    B.yg_base_ring_step = {
        init: function () {
            this.appendDummyInput()
                .appendField('灯环帧')
                .appendField(new Blockly.FieldTextInput('ring0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([['雷达彗星', 'spinner'], ['彩虹流动', 'rainbow']]), 'FX');
            this.appendValueInput('STEP').setCheck('Number').appendField('步长');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ffa726');
            this.setTooltip(tip(
                '非阻塞推进一帧灯环旋转或彩虹动效，零 sleep 阻塞主控循环。',
                '灯环名; 动效种类; 单帧推进步长。',
                'ring0, 雷达彗星, 步长=2。',
                '适合放进运动/遥控循环中边跑边流畅播放灯效。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 8. 按需 OLED UI 屏幕 (YG_BASE_CAT_OLED)
    // -----------------------------------------------------------------
    B.yg_base_oled_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('OLED')
                .appendField(new Blockly.FieldTextInput('oled0'), 'NAME')
                .appendField(new Blockly.FieldDropdown(I2C_OPTS), 'I2C_ID');
            this.appendValueInput('SDA').setCheck('Number').appendField('SDA');
            this.appendValueInput('SCL').setCheck('Number').appendField('SCL');
            this.appendDummyInput()
                .appendField('翻转')
                .appendField(new Blockly.FieldDropdown([['否', 'False'], ['是', 'True']]), 'FLIP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#78909c');
            this.setTooltip(tip(
                '扫描 0x3C 屏幕存在后按需延迟加载 UI 引擎（无硬件可安全跳过不占内存）。',
                '名称; 总线; SDA/SCL; 倒装屏幕180°翻转; 不强抢按键和蜂鸣引脚。',
                'oled0, I2C0, SDA=20, SCL=19, 翻转=否, strict=False。',
                '未拖入任意 OLED 块时绝不会注入或加载 73KB ui.py，大幅省 RAM。'
            ));
        }
    };

    B.yg_base_oled_init_mux = {
        init: function () {
            this.appendDummyInput()
                .appendField('OLED复用')
                .appendField(new Blockly.FieldTextInput('oled0'), 'NAME')
                .appendField('接')
                .appendField(new Blockly.FieldTextInput('mux0'), 'MUX')
                .appendField(new Blockly.FieldDropdown(MUX_CH_OPTS), 'CH')
                .appendField('翻转')
                .appendField(new Blockly.FieldDropdown([['否', 'False'], ['是', 'True']]), 'FLIP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#78909c');
            this.setTooltip(tip(
                '在 PCA9546 多路复用通道上探测并初始化 OLED 0x3C UI。',
                'OLED 名称; 复用器名; 通道 CH0~CH3; 画面是否倒置。',
                'oled0, mux0, CH2, 翻转=否。',
                '确认屏幕上线后才会导入 ui 引擎，避免冲突占用。'
            ));
        }
    };

    B.yg_base_oled_cfg = {
        init: function () {
            this.appendDummyInput()
                .appendField('OLED外观')
                .appendField(new Blockly.FieldTextInput('oled0'), 'NAME')
                .appendField('版本')
                .appendField(new Blockly.FieldTextInput('v2.0.0'), 'VER');
            this.appendValueInput('BRI').setCheck('Number').appendField('对比度');
            this.appendDummyInput()
                .appendField('开机动画')
                .appendField(new Blockly.FieldDropdown([['显示', 'True'], ['跳过', 'False']]), 'SPLASH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#78909c');
            this.setTooltip(tip(
                '设定 OLED 界面展示的固件版本号、对比度(0~255) 与启动动画。',
                'OLED 名称; 版本号; 对比度(0~255); 开机画面开关。',
                'oled0, v2.0.0, 对比度=128, 显示。',
                '先【OLED】初始化后调用，对未接屏环境空载安全无异常。'
            ));
        }
    };

    B.yg_base_oled_ctrl = {
        init: function () {
            this.appendDummyInput()
                .appendField('OLED控制')
                .appendField(new Blockly.FieldTextInput('oled0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['启动后台刷新', 'start'], ['停止刷新', 'stop'], ['单步刷新', 'step']
                ]), 'ACT');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#78909c');
            this.setTooltip(tip(
                '启停 OLED LVGL 后台渲染任务，或在无多线程环境下执行单帧刷新。',
                'OLED 名称; 动作 start/stop/step。',
                'oled0, 启动后台刷新。',
                '跑高精 50Hz 电机闭环期间若担心 GC 卡顿，可改为 stop 后阶段性 step。'
            ));
        }
    };

    B.yg_base_oled_lines = {
        init: function () {
            this.appendDummyInput()
                .appendField('OLED文本')
                .appendField(new Blockly.FieldTextInput('oled0'), 'NAME');
            this.appendValueInput('L1').setCheck('String').appendField('行1');
            this.appendValueInput('L2').setCheck('String').appendField('行2');
            this.appendValueInput('L3').setCheck('String').appendField('行3');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#78909c');
            this.setTooltip(tip(
                '更新 OLED USER 页面展示的最多 3 行自定义调试文本。',
                'OLED 名称; 行1~行3 字符串。',
                'oled0, READY / yugege v2.0 / 空。',
                '可在巡航期间无阻塞向屏幕推送当前阶段标签。'
            ));
        }
    };

    B.yg_base_oled_sync = {
        init: function () {
            this.appendDummyInput()
                .appendField('同步OLED')
                .appendField(new Blockly.FieldTextInput('oled0'), 'NAME');
            this.appendValueInput('VBAT').setCheck('Number').appendField('电压V');
            this.appendValueInput('YAW').setCheck('Number').appendField('偏航°');
            this.appendValueInput('SPD').setCheck('Number').appendField('速度%');
            this.appendDummyInput().appendField('颜色').appendField(new Blockly.FieldTextInput('READY'), 'COLOR');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#78909c');
            this.setTooltip(tip(
                '将最新采集的电压、偏航角、速度与颜色标签推送给 OLED 显示快照。',
                'OLED 名称; 电压(V); 偏航(°); 速度(%); 颜色字符串。',
                'oled0, 7.4V, 0°, 0%, READY。',
                'UI 仅读状态快照不抢 I2C 总线，确保实时运动环不被刷屏阻塞。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 9. 无线通信 (BLE 手柄 + ESP-NOW) (YG_BASE_CAT_WIRELESS)
    // -----------------------------------------------------------------
    B.yg_base_pad_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('BLE手柄')
                .appendField(new Blockly.FieldTextInput('pad0'), 'NAME')
                .appendField('目标名')
                .appendField(new Blockly.FieldTextInput('CodexPad'), 'TARGET');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '初始化低功耗蓝牙 BLE 手柄适配器并设置待配对设备名称。',
                '手柄对象名; 蓝牙广播名(如 CodexPad)。',
                'pad0, CodexPad。',
                '初始化后需连接【连接手柄】建立链路后再读取摇杆与按键。'
            ));
        }
    };

    B.yg_base_pad_connect = {
        init: function () {
            this.appendDummyInput()
                .appendField('连接手柄')
                .appendField(new Blockly.FieldTextInput('pad0'), 'NAME');
            this.appendValueInput('MS').setCheck('Number').appendField('超时ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '扫描并连接到目标 BLE 手柄，超时返回未连接状态。',
                '手柄对象名; 扫描超时(ms)。',
                'pad0, 超时=5000ms。',
                '可配合【手柄已连接?】做等待指示或闪烁 RGB 提示。'
            ));
        }
    };

    B.yg_base_pad_connected = {
        init: function () {
            this.appendDummyInput()
                .appendField('手柄已连接?')
                .appendField(new Blockly.FieldTextInput('pad0'), 'NAME');
            this.setOutput(true, 'Boolean');
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '查询 BLE 手柄当前是否处于有效连接状态。',
                '手柄对象名。',
                'pad0。',
                '掉线后底盘遥控块会自动紧急停车保护。'
            ));
        }
    };

    B.yg_base_pad_btn = {
        init: function () {
            this.appendDummyInput()
                .appendField('手柄')
                .appendField(new Blockly.FieldTextInput('pad0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['上 UP', 'UP'], ['下 DOWN', 'DOWN'], ['左 LEFT', 'LEFT'], ['右 RIGHT', 'RIGHT'],
                    ['叉 CROSS', 'CROSS'], ['圈 CIRCLE', 'CIRCLE'], ['方 SQUARE', 'SQUARE'], ['三角 TRIANGLE', 'TRIANGLE'],
                    ['L1', 'L1'], ['R1', 'R1'], ['SELECT', 'SELECT'], ['START', 'START']
                ]), 'BTN')
                .appendField(new Blockly.FieldDropdown([['按住', 'state'], ['刚按下', 'pressed'], ['刚松开', 'released']]), 'MODE');
            this.setOutput(true, 'Boolean');
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '查询手柄指定按键的实时按住态、刚按下沿或刚松开沿。',
                '手柄对象名; 键值; 触发态 state/pressed/released。',
                'pad0, CROSS, 按住。',
                '遥控循环中请定时调用手柄刷新/读键。'
            ));
        }
    };

    B.yg_base_pad_axis = {
        init: function () {
            this.appendDummyInput()
                .appendField('手柄摇杆')
                .appendField(new Blockly.FieldTextInput('pad0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([['左X (LX)', 'LX'], ['左Y (LY)', 'LY'], ['右X (RX)', 'RX'], ['右Y (RY)', 'RY']]), 'AXIS');
            this.setOutput(true, 'Number');
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '读取 BLE 手柄摇杆模拟轴原始值 (0~255，居中 128)。',
                '手柄对象名; 摇杆轴 LX/LY/RX/RY。',
                'pad0, LY。',
                '直接配合底盘【手柄全向遥控】/【手柄差速遥控】更省心。'
            ));
        }
    };

    B.yg_base_espnow_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('ESP-NOW')
                .appendField(new Blockly.FieldTextInput('esp0'), 'NAME')
                .appendField(new Blockly.FieldDropdown([
                    ['点对点', 'p2p'], ['广播主控', 'broadcast_master'], ['广播从机', 'broadcast_slave']
                ]), 'MODE');
            this.appendValueInput('CH').setCheck('Number').appendField('信道');
            this.appendDummyInput().appendField('对端MAC').appendField(new Blockly.FieldTextInput('FF:FF:FF:FF:FF:FF'), 'MAC');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '显式初始化 ESP-NOW 无线通信节点与信道/对端 MAC。',
                '节点名; 模式(p2p/广播主/广播从); WiFi 信道(1~13); 6字节对端 MAC。',
                'esp0, 点对点, 信道=1, FF:FF:FF:FF:FF:FF。',
                '多车编队主从同步时确保双方处在相同信道号。'
            ));
        }
    };

    B.yg_base_espnow_send = {
        init: function () {
            this.appendDummyInput()
                .appendField('ESP发送')
                .appendField(new Blockly.FieldTextInput('esp0'), 'NAME');
            this.appendValueInput('DATA').setCheck(null).appendField('数据');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '向已配对目标 MAC 或广播地址发送字符串指令/消息。',
                'ESP-NOW 节点名; 数据内容(字符串或数值自动转串)。',
                'esp0, "GO"。',
                '未初始化节点或点对点未配对端 MAC 时会明确报错。'
            ));
        }
    };

    B.yg_base_espnow_avail = {
        init: function () {
            this.appendDummyInput()
                .appendField('ESP待读数')
                .appendField(new Blockly.FieldTextInput('esp0'), 'NAME');
            this.setOutput(true, 'Number');
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '非阻塞返回当前 ESP-NOW 接收缓冲队列里的待处理消息条数。',
                'ESP-NOW 节点名。',
                'esp0。',
                '主循环判断 >0 后再用【ESP读消息】取出执行。'
            ));
        }
    };

    B.yg_base_espnow_read = {
        init: function () {
            this.appendDummyInput()
                .appendField('ESP读消息')
                .appendField(new Blockly.FieldTextInput('esp0'), 'NAME');
            this.setOutput(true, 'String');
            this.setColour('#42a5f5');
            this.setTooltip(tip(
                '读取并弹出最早收到的一条 ESP-NOW 字符串消息（无消息返回空）。',
                'ESP-NOW 节点名。',
                'esp0。',
                '同步更新最后发送端 MAC 与接收缓存。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 10. 外接独立电机 MotorExt (YG_BASE_CAT_EXT_MOTOR)
    // -----------------------------------------------------------------
    B.yg_base_ext_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('外接电机')
                .appendField(new Blockly.FieldTextInput('arm'), 'NAME')
                .appendField(new Blockly.FieldDropdown([['AT8236', 'at8236'], ['DRV8837', 'drv8837']]), 'CHIP');
            this.appendValueInput('IN1').setCheck('Number').appendField('IN1');
            this.appendValueInput('IN2').setCheck('Number').appendField('IN2');
            this.appendValueInput('EA').setCheck('Number').appendField('EA');
            this.appendValueInput('EB').setCheck('Number').appendField('EB');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef5350');
            this.setTooltip(tip(
                '声明独立于底盘的机械臂/夹爪辅助电机（自动受 gpio_guard 引脚冲突保护）。',
                '名称; 驱动芯片 AT8236/DRV8837; IN1/IN2; 编码器 EA/EB (-1表不接)。',
                'arm, AT8236, IN1=10, IN2=11, EA=-1, EB=-1。',
                'DRV8837 禁止接编码器；与 DiffCar 共存时请先 init 本块或后调 lock_idle_channels。'
            ));
        }
    };

    B.yg_base_ext_cfg = {
        init: function () {
            this.appendDummyInput()
                .appendField('外接系数')
                .appendField(new Blockly.FieldTextInput('arm'), 'NAME')
                .appendField('向')
                .appendField(new Blockly.FieldDropdown([['+1', '1'], ['-1', '-1']]), 'DIR')
                .appendField('编极')
                .appendField(new Blockly.FieldDropdown([['+1', '1'], ['-1', '-1']]), 'EINV');
            this.appendValueInput('TPR').setCheck('Number').appendField('脉冲/圈');
            this.appendValueInput('DZ').setCheck('Number').appendField('死区');
            this.appendValueInput('FK').setCheck('Number').appendField('前馈K');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef5350');
            this.setTooltip(tip(
                '配置扩展电机转向极性、编码器每圈脉冲及 RPM 闭环前馈参数。',
                '名称; 电机方向(+1/-1); 编码极性(+1/-1); 脉冲/圈; 前馈死区; 前馈斜率K。',
                'arm, +1, +1, 1060.8, 死区=25, K=2.4。',
                '调用外接 open/RPM 块之前必须先调用本块完成 configure。'
            ));
        }
    };

    B.yg_base_ext_run_pct = {
        init: function () {
            this.appendDummyInput()
                .appendField('外接开环')
                .appendField(new Blockly.FieldTextInput('arm'), 'NAME');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef5350');
            this.setTooltip(tip(
                '按占空比 (-100~+100%) 驱动扩展辅助电机。',
                '名称; 占空比(-100~100%)。',
                'arm, 50%。',
                '需先调用【外接电机】与【外接系数】。'
            ));
        }
    };

    B.yg_base_ext_stop = {
        init: function () {
            this.appendDummyInput()
                .appendField('外接')
                .appendField(new Blockly.FieldTextInput('arm'), 'NAME')
                .appendField(new Blockly.FieldDropdown([['刹车停', 'brake'], ['滑行停', 'coast'], ['清零脉冲', 'clear']]), 'ACT');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef5350');
            this.setTooltip(tip(
                '控制扩展电机刹车停、滑行停或清零当前编码器累计脉冲。',
                '名称; 动作 brake / coast / clear_ticks。',
                'arm, 刹车停。',
                '机械臂到位悬停建议用刹车停；零位对齐前可用清零脉冲。'
            ));
        }
    };

    B.yg_base_ext_calib_ff = {
        init: function () {
            this.appendDummyInput()
                .appendField('外接前馈辨识')
                .appendField(new Blockly.FieldTextInput('arm'), 'NAME');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef5350');
            this.setTooltip(tip(
                '对带编码器的 AT8236 外接电机运行多档阶跃辨识前馈参数并应用到实例。',
                '扩展电机名称。',
                'arm (需已接入 EA/EB 与 配置 ticks_per_rev)。',
                '辨识过程中电机会正反短暂转动，请确保机构可自由活动。'
            ));
        }
    };

    B.yg_base_ext_run_rpm = {
        init: function () {
            this.appendDummyInput()
                .appendField('外接RPM')
                .appendField(new Blockly.FieldTextInput('arm'), 'NAME');
            this.appendValueInput('RPM').setCheck('Number').appendField('目标');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef5350');
            this.setTooltip(tip(
                '以 50Hz 同步阻塞 PI 闭环定速驱动外接编码器电机（无后台 Timer）。',
                '名称; 目标 RPM; 持续时长(ms)。',
                'arm, 60 RPM, 1000ms。',
                '必须先接编码器并通过【外接系数】/【前馈辨识】提供 ff 参数，否则报 RuntimeError。'
            ));
        }
    };

    B.yg_base_ext_ticks = {
        init: function () {
            this.appendDummyInput()
                .appendField('外接脉冲')
                .appendField(new Blockly.FieldTextInput('arm'), 'NAME');
            this.setOutput(true, 'Number');
            this.setColour('#ef5350');
            this.setTooltip(tip(
                '读取外接电机编码器经过方向/极性矫正后的累计脉冲数。',
                '扩展电机名称。',
                'arm。',
                '未配置编码器或 DRV8837 芯片调用时会抛出中文 RuntimeError。'
            ));
        }
    };

    // -----------------------------------------------------------------
    // 11. 系统与 RTOS (YG_BASE_CAT_RTOS)
    // -----------------------------------------------------------------
    B.yg_base_set_debug = {
        init: function () {
            this.appendDummyInput()
                .appendField('动作调试打印')
                .appendField(new Blockly.FieldDropdown([['开启', 'True'], ['关闭', 'False']]), 'EN');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '全局开关底层电机与底盘动作的串口调试打印（动作彻底完成后打印摘要）。',
                '调试开关：开启(True) / 关闭(False)。',
                '系统默认关闭（零开销）；本块默认选中开启。',
                '仅离散动作完成并刹车后打印耗时/误差摘要；高频循环与寻迹单步仅状态切换打印一次，不拖慢 50Hz 周期。'
            ));
        }
    };

    B.yg_base_sleep_ms = {
        init: function () {
            this.appendDummyInput().appendField('延时');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '毫秒级阻塞延时（封装 yg_hal.compat.sleep_ms 兼容 ESP32 与仿真环境）。',
                '延时毫秒数(>=0)。',
                '100ms。',
                '严禁在高频 PID 控制循环内部插入大延时。'
            ));
        }
    };

    B.yg_base_ticks_ms = {
        init: function () {
            this.appendDummyInput().appendField('毫秒时钟');
            this.setOutput(true, 'Number');
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '读取系统当前单调毫秒计数器 ticks_ms()。',
                '无参数。',
                '返回 int 毫秒值。',
                '可做非阻塞超时与周期差值计算。'
            ));
        }
    };

    B.yg_base_rtos_init = {
        init: function () {
            this.appendDummyInput()
                .appendField('RTOS')
                .appendField(new Blockly.FieldTextInput('rt0'), 'NAME')
                .appendField('初始化');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '显式初始化多线程 RTOS 管理器并递增代数令牌清理旧会话残留。',
                '管理器名称。',
                'rt0。',
                '仅用于用户级非关键后台任务；PID 闭环严禁放后台软定时器。'
            ));
        }
    };

    B.yg_base_rtos_task = {
        init: function () {
            this.appendDummyInput()
                .appendField('后台任务')
                .appendField(new Blockly.FieldTextInput('rt0'), 'NAME');
            this.appendValueInput('STACK').setCheck('Number').appendField('栈');
            this.appendStatementInput('DO').appendField('执行');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '在独立线程启动包裹的积木任务段（带异常保护与代际退出机制）。',
                'RTOS 名称; 栈大小(字节, 默认 8192); 内部任务块。',
                'rt0, 栈=8192。',
                '必须先拖放【RTOS 初始化】且不同任务避免抢占同一未加锁的 I2C 总线。'
            ));
        }
    };

    B.yg_base_rtos_queue_create = {
        init: function () {
            this.appendDummyInput()
                .appendField('创建队列')
                .appendField(new Blockly.FieldTextInput('q0'), 'QNAME')
                .appendField('于')
                .appendField(new Blockly.FieldTextInput('rt0'), 'NAME');
            this.appendValueInput('SZ').setCheck('Number').appendField('深');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '在指定 RTOS 管理器下创建线程安全 FIFO 消息队列并绑定变量名。',
                '队列变量名; RTOS 名称; 最大容量(>0)。',
                'q0, rt0, 深=16。',
                '先创建队列再于多个任务间发送或接收消息。'
            ));
        }
    };

    B.yg_base_rtos_queue_send = {
        init: function () {
            this.appendDummyInput()
                .appendField('入队')
                .appendField(new Blockly.FieldTextInput('q0'), 'QNAME')
                .appendField('于')
                .appendField(new Blockly.FieldTextInput('rt0'), 'NAME');
            this.appendValueInput('VAL').setCheck(null).appendField('值');
            this.appendValueInput('MS').setCheck('Number').appendField('超时ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '向 FIFO 消息队列压入一条 Python 数据。',
                '队列变量名; RTOS 名称; 数据值; 等待超时(ms)。',
                'q0, rt0, 值=1, 50ms。',
                '队满超时会自动返回 False 不死锁。'
            ));
        }
    };

    B.yg_base_rtos_queue_recv = {
        init: function () {
            this.appendDummyInput()
                .appendField('出队值')
                .appendField(new Blockly.FieldTextInput('q0'), 'QNAME')
                .appendField('于')
                .appendField(new Blockly.FieldTextInput('rt0'), 'NAME');
            this.appendValueInput('MS').setCheck('Number').appendField('超时ms');
            this.setInputsInline(true);
            this.setOutput(true, null);
            this.setColour('#7e57c2');
            this.setTooltip(tip(
                '从线程队列取出最早一条消息数据（超时返回 None）。',
                '队列变量名; RTOS 名称; 等待超时(ms)。',
                'q0, rt0, 50ms。',
                '建议判不为 None 再做业务处理。'
            ));
        }
    };

})(window);


/**
 * 自动生成 Mixly 模块代码生成：yugege-base-v2
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  gen.definitions_ = gen.definitions_ || Object.create(null);
  var O = (global.Blockly && Blockly.Order) || {};
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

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
        const c = gen.valueToCode(block, name, ATOMIC);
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
        gen.definitions_[key] = stmt;
    };

    let _taskSeq = 0;

    // -----------------------------------------------------------------
    // 1. PCA9546 与 GPIO 守卫
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_mux_init'] = function (block) {
        defImport('imp_yg_pca9546', 'from yg_hal.pca9546 import PCA9546');
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const addr = F(block, 'ADDR', '0x70');
        return v + ' = PCA9546(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ')\n';
    };

    gen.forBlock['yg_base_mux_select'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        return v + '.select_channel(' + ch + ')\n';
    };

    gen.forBlock['yg_base_mux_disable'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        return v + '.disable_all()\n';
    };

    gen.forBlock['yg_base_mux_channel'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        return [v + '.channel(' + ch + ')', ATOMIC];
    };

    gen.forBlock['yg_base_gpio_allocations'] = function (block) {
        defImport('imp_yg_gpio_guard', 'from yg_hal.gpio_guard import gpio_guard');
        return ['gpio_guard.list_allocations()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 2. 按键 · RGB · 蜂鸣器
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_keys_init'] = function (block) {
        defImport('imp_yg_keys', 'from yg_base.keys import Keys');
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const mapping = parseKeyMap(F(block, 'MAP', 'KEY1:35,KEY2:36,KEY3:37'));
        const active = F(block, 'ACTIVE', '0');
        return v + ' = Keys(' + pyStr(v) + ')\n' +
            v + '.init(' + mapping + ', active_level=' + active + ')\n';
    };

    gen.forBlock['yg_base_keys_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const deb = V(block, 'DEB', 30);
        const dbl = V(block, 'DBL', 280);
        const lng = V(block, 'LNG', 800);
        return v + '.configure(debounce_ms=' + deb + ', double_click_ms=' + dbl + ', long_press_ms=' + lng + ')\n';
    };

    gen.forBlock['yg_base_keys_is_down'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const kn = pyStr(F(block, 'KEY', 'KEY1'));
        return [v + '.is_down(' + kn + ')', ATOMIC];
    };

    gen.forBlock['yg_base_keys_is_pressed'] = function (block) {
        defImport('imp_yg_keyreg', 'from yg_base.keys import KeyRegistry');
        const kn = pyStr(F(block, 'KEY', 'KEY5'));
        return ['KeyRegistry.is_pressed(' + kn + ')', ATOMIC];
    };

    gen.forBlock['yg_base_keys_check_event'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const kn = pyStr(F(block, 'KEY', 'KEY1'));
        const ev = pyStr(F(block, 'EVT', 'single'));
        return [v + '.check_event(' + kn + ', ' + ev + ')', ATOMIC];
    };

    gen.forBlock['yg_base_keys_wait_press'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'keys0'), 'keys0');
        const raw = F(block, 'KEY', 'KEY1').trim();
        const arg = raw ? pyStr(raw) : 'None';
        return v + '.wait_press(' + arg + ')\n';
    };

    gen.forBlock['yg_base_rgb_init'] = function (block) {
        defImport('imp_yg_rgb', 'from yg_base.rgb import StatusRGB');
        const v = sanitizeId(F(block, 'NAME', 'rgb0'), 'rgb0');
        const pin = V(block, 'PIN', 48);
        const cnt = V(block, 'CNT', 1);
        return v + ' = StatusRGB(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ', count=' + cnt + ')\n';
    };

    gen.forBlock['yg_base_rgb_preset'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rgb0'), 'rgb0');
        const col = pyStr(F(block, 'COLOR', '红色'));
        const bri = V(block, 'BRI', 100);
        return v + '.set_preset(' + col + ', brightness=' + bri + ')\n';
    };

    gen.forBlock['yg_base_rgb_color'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rgb0'), 'rgb0');
        const r = V(block, 'R', 255);
        const g = V(block, 'G', 120);
        const b = V(block, 'B', 0);
        const bri = V(block, 'BRI', 100);
        return v + '.set_color(' + r + ', ' + g + ', ' + b + ', brightness=' + bri + ')\n';
    };

    gen.forBlock['yg_base_buz_init'] = function (block) {
        defImport('imp_yg_buz', 'from yg_base.buzzer import Buzzer');
        const v = sanitizeId(F(block, 'NAME', 'buz0'), 'buz0');
        const pin = V(block, 'PIN', 14);
        const freq = V(block, 'FREQ', 3000);
        return v + ' = Buzzer(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ')\n' +
            v + '.configure(default_freq=' + freq + ')\n';
    };

    gen.forBlock['yg_base_buz_beep'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'buz0'), 'buz0');
        const freq = V(block, 'FREQ', 2800);
        const ms = V(block, 'MS', 50);
        return v + '.beep(freq=' + freq + ', duration_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_buz_preset'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'buz0'), 'buz0');
        const p = F(block, 'PRESET', 'success');
        if (p === 'click') return v + '.beep(freq=2800, duration_ms=20)\n';
        return v + '.' + p + '()\n';
    };

    // -----------------------------------------------------------------
    // 3. 电池监测
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_bat_init_ph'] = function (block) {
        defImport('imp_yg_bat', 'from yg_base.battery import BatteryMonitor');
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        return v + ' = BatteryMonitor(' + pyStr(v) + ")\n" + v + ".init(mode='placeholder')\n";
    };

    gen.forBlock['yg_base_bat_init_adc'] = function (block) {
        defImport('imp_yg_bat', 'from yg_base.battery import BatteryMonitor');
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        const pin = V(block, 'PIN', 7);
        const div = V(block, 'DIV', 4.0);
        const lowv = V(block, 'LOW_V', 6.8);
        return v + ' = BatteryMonitor(' + pyStr(v) + ")\n" +
            v + ".init(mode='adc', pin=" + pin + ')\n' +
            v + '.configure(divider_ratio=' + div + ', low_voltage=' + lowv + ')\n';
    };

    gen.forBlock['yg_base_bat_voltage'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        return [v + '.read_voltage()', ATOMIC];
    };

    gen.forBlock['yg_base_bat_is_low'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'bat0'), 'bat0');
        return [v + '.is_low()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 4. 陀螺仪 MPU6050
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_imu_init'] = function (block) {
        defImport('imp_yg_imu', 'from yg_base.mpu6050 import MPU6050');
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const addr = F(block, 'ADDR', '0x68');
        return v + ' = MPU6050(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_imu_init_mux'] = function (block) {
        defImport('imp_yg_imu', 'from yg_base.mpu6050 import MPU6050');
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        const addr = F(block, 'ADDR', '0x68');
        return v + ' = MPU6050(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_imu_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const scale = V(block, 'SCALE', 1.0);
        const up = F(block, 'UPSIDE', 'False');
        const coef = V(block, 'COEF', 0.98);
        return v + '.configure(gyro_scale=' + scale + ', upside_down=' + up + ', filter_coef=' + coef + ')\n';
    };

    gen.forBlock['yg_base_imu_zero'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const samples = V(block, 'SAMPLES', 500);
        return v + '.calibrate_zero(samples=' + samples + ')\n';
    };

    gen.forBlock['yg_base_imu_reset_yaw'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const ang = V(block, 'ANGLE', 0);
        return v + '.reset_yaw(' + ang + ')\n';
    };

    gen.forBlock['yg_base_imu_update'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        return v + '.update()\n';
    };

    gen.forBlock['yg_base_imu_get'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const fld = F(block, 'FIELD', 'yaw');
        if (fld === 'yaw') return [v + '.get_yaw()', ATOMIC];
        if (fld === 'yaw_raw') return [v + ".get_yaw_wrapped('raw')", ATOMIC];
        if (fld === 'gz') return [v + '.get_gyro_z()', ATOMIC];
        if (fld === 'roll') return [v + '.get_roll()', ATOMIC];
        return [v + '.get_pitch()', ATOMIC];
    };

    gen.forBlock['yg_base_imu_calib_manual'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const tgt = V(block, 'TARGET', 360);
        const okKey = F(block, 'OK_KEY', 'KEY1').trim();
        const escKey = F(block, 'ESC_KEY', 'KEY5').trim();
        const escArg = escKey ? (', cancel_key=' + pyStr(escKey)) : '';
        return v + '.calibrate_manual_by_keys(target_deg=' + tgt + ', confirm_key=' + pyStr(okKey || 'KEY1') + escArg + ')\n';
    };

    gen.forBlock['yg_base_imu_file_io'] = function (block) {
        defImport('imp_yg_calib_store', 'from yg_hal.calib_store import load_json, save_json');
        const act = F(block, 'ACT', 'load');
        const v = sanitizeId(F(block, 'NAME', 'imu'), 'imu');
        const path = pyStr(F(block, 'PATH', 'imu_calib.json').trim() || 'imu_calib.json');
        if (act === 'save') {
            return 'save_json(' + path + ", {'gyro_scale': " + v + ".gyro_scale, 'upside_down': " + v + '.upside_down})\n';
        }
        return '_imu_cfg = load_json(' + path + ')\n' +
            v + ".configure(gyro_scale=float(_imu_cfg.get('gyro_scale', 1.0)), upside_down=bool(_imu_cfg.get('upside_down', False)))\n";
    };

    // -----------------------------------------------------------------
    // 5. 激光测距 TOF050C
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_tof_init'] = function (block) {
        defImport('imp_yg_tof', 'from yg_base.tof050c import TOF050C');
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const bid = F(block, 'I2C_ID', '1');
        const sda = V(block, 'SDA', 9);
        const scl = V(block, 'SCL', 8);
        const addr = F(block, 'ADDR', '0x29').trim() || '0x29';
        return v + ' = TOF050C(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_tof_init_mux'] = function (block) {
        defImport('imp_yg_tof', 'from yg_base.tof050c import TOF050C');
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '0');
        const addr = F(block, 'ADDR', '0x29').trim() || '0x29';
        return v + ' = TOF050C(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), addr=' + addr + ', required=False)\n';
    };

    gen.forBlock['yg_base_tof_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const sc = F(block, 'SCALE', '2');
        const off = V(block, 'OFF', 0);
        return v + '.configure(scaling=' + sc + ', offset_mm=' + off + ')\n';
    };

    gen.forBlock['yg_base_tof_read_mm'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        return [v + '.read_mm()', ATOMIC];
    };

    gen.forBlock['yg_base_tof_read_sample'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const idx = F(block, 'IDX', '0');
        return [v + '.read_sample()[' + idx + ']', ATOMIC];
    };

    gen.forBlock['yg_base_tof_flag'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'tof_front'), 'tof_front');
        const k = F(block, 'KIND', 'valid');
        if (k === 'overflow') return [v + '.is_near_overflow()', ATOMIC];
        if (k === 'clear') return [v + '.is_clear()', ATOMIC];
        return [v + '.is_valid()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 6. 颜色识别 TCS34725
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_color_init'] = function (block) {
        defImport('imp_yg_color', 'from yg_base.color_tcs import ColorTCS');
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const led = V(block, 'LED', -1);
        const ledExpr = '(None if int(' + led + ') < 0 else int(' + led + '))';
        return v + ' = ColorTCS(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', led_pin=' + ledExpr + ', strict=False)\n';
    };

    gen.forBlock['yg_base_color_init_mux'] = function (block) {
        defImport('imp_yg_color', 'from yg_base.color_tcs import ColorTCS');
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '1');
        const led = V(block, 'LED', -1);
        const ledExpr = '(None if int(' + led + ') < 0 else int(' + led + '))';
        return v + ' = ColorTCS(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), led_pin=' + ledExpr + ', strict=False)\n';
    };

    gen.forBlock['yg_base_color_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const kr = V(block, 'KR', 1.0);
        const kg = V(block, 'KG', 1.0);
        const kb = V(block, 'KB', 1.0);
        return v + '.configure(kr=' + kr + ', kg=' + kg + ', kb=' + kb + ')\n';
    };

    gen.forBlock['yg_base_color_calib_white'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const samples = V(block, 'SAMPLES', 5);
        return v + '.calibrate_white(samples=' + samples + ')\n';
    };

    gen.forBlock['yg_base_color_read'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const fld = F(block, 'FIELD', 'name');
        if (fld === 'r') return [v + '.read_rgb()[0]', ATOMIC];
        if (fld === 'g') return [v + '.read_rgb()[1]', ATOMIC];
        if (fld === 'b') return [v + '.read_rgb()[2]', ATOMIC];
        if (fld === 'name_cn') return [v + ".detect_color()['name_cn']", ATOMIC];
        return [v + '.detect_color_name()', ATOMIC];
    };

    gen.forBlock['yg_base_color_is'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'color0'), 'color0');
        const tgt = pyStr(F(block, 'TGT', 'RED'));
        return [v + '.is_color(' + tgt + ')', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 7. 圆形灯环 WS2812
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_ring_init'] = function (block) {
        defImport('imp_yg_ring', 'from yg_base.ring_ws2812 import RingWS2812');
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const pin = V(block, 'PIN', 21);
        const cnt = V(block, 'CNT', 16);
        return v + ' = RingWS2812(' + pyStr(v) + ')\n' +
            v + '.init(pin=' + pin + ', num_leds=' + cnt + ')\n';
    };

    gen.forBlock['yg_base_ring_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const bri = V(block, 'BRI', 50);
        const off = V(block, 'OFF', 0);
        const cw = F(block, 'CW', 'True');
        return v + '.configure(brightness=' + bri + ', offset=' + off + ', clockwise=' + cw + ')\n';
    };

    gen.forBlock['yg_base_ring_fill'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const col = pyStr(F(block, 'COLOR', '蓝色'));
        return v + '.fill(' + col + ')\n' + v + '.show()\n';
    };

    gen.forBlock['yg_base_ring_angle'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const ang = V(block, 'ANG', 0);
        const w = V(block, 'W', 1);
        const col = pyStr(F(block, 'COLOR', '青色'));
        return v + '.set_angle(' + ang + ', ' + col + ', width=' + w + ')\n';
    };

    gen.forBlock['yg_base_ring_half'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const side = pyStr(F(block, 'SIDE', 'front'));
        const col = pyStr(F(block, 'COLOR', '白色'));
        return v + '.set_half(' + side + ', ' + col + ')\n';
    };

    gen.forBlock['yg_base_ring_bar'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const val = V(block, 'VAL', 50);
        const mx = V(block, 'MAX', 100);
        return v + '.bar_meter(' + val + ', ' + mx + ')\n';
    };

    gen.forBlock['yg_base_ring_step'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'ring0'), 'ring0');
        const fx = F(block, 'FX', 'spinner');
        const step = V(block, 'STEP', 2);
        if (fx === 'rainbow') return v + '.rainbow_step(step=' + step + ')\n';
        return v + '.spinner_step(step=' + step + ')\n';
    };

    // -----------------------------------------------------------------
    // 8. 按需 OLED UI 屏幕
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_oled_init'] = function (block) {
        defImport('imp_yg_oled', 'from yg_base.oled_ui import OledUI');
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const bid = F(block, 'I2C_ID', '0');
        const sda = V(block, 'SDA', 20);
        const scl = V(block, 'SCL', 19);
        const flip = F(block, 'FLIP', 'False');
        return v + ' = OledUI(' + pyStr(v) + ')\n' +
            v + '.init(i2c_id=' + bid + ', sda=' + sda + ', scl=' + scl + ', flip=' + flip + ', strict=False)\n';
    };

    gen.forBlock['yg_base_oled_init_mux'] = function (block) {
        defImport('imp_yg_oled', 'from yg_base.oled_ui import OledUI');
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const mux = sanitizeId(F(block, 'MUX', 'mux0'), 'mux0');
        const ch = F(block, 'CH', '2');
        const flip = F(block, 'FLIP', 'False');
        return v + ' = OledUI(' + pyStr(v) + ')\n' +
            v + '.init(i2c=' + mux + '.channel(' + ch + '), flip=' + flip + ', strict=False)\n';
    };

    gen.forBlock['yg_base_oled_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const ver = pyStr(F(block, 'VER', 'v2.0.0'));
        const bri = V(block, 'BRI', 128);
        const sp = F(block, 'SPLASH', 'True');
        return 'if ' + v + '.available:\n' +
            gen.INDENT + v + '.configure(version=' + ver + ', contrast=' + bri + ', show_splash=' + sp + ')\n';
    };

    gen.forBlock['yg_base_oled_ctrl'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const act = F(block, 'ACT', 'start');
        return 'if ' + v + '.available:\n' + gen.INDENT + v + '.' + act + '()\n';
    };

    gen.forBlock['yg_base_oled_lines'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const l1 = V(block, 'L1', "'READY'");
        const l2 = V(block, 'L2', "'yugege v2.0'");
        const l3 = V(block, 'L3', "''");
        return 'if ' + v + '.available:\n' + gen.INDENT + v + '.set_lines(' + l1 + ', ' + l2 + ', ' + l3 + ')\n';
    };

    gen.forBlock['yg_base_oled_sync'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'oled0'), 'oled0');
        const vbat = V(block, 'VBAT', 7.4);
        const yaw = V(block, 'YAW', 0);
        const spd = V(block, 'SPD', 0);
        const col = pyStr(F(block, 'COLOR', 'READY'));
        return 'if ' + v + '.available:\n' +
            gen.INDENT + v + '.sync_state(vbat=' + vbat + ', yaw=' + yaw + ', speed=' + spd + ', color=' + col + ')\n';
    };

    // -----------------------------------------------------------------
    // 9. 无线通信 (BLE 手柄 + ESP-NOW)
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_pad_init'] = function (block) {
        defImport('imp_yg_pad', 'from yg_base.wireless import GamepadBLE');
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const tgt = pyStr(F(block, 'TARGET', 'CodexPad'));
        return v + ' = GamepadBLE(' + pyStr(v) + ')\n' +
            v + '.init()\n' +
            v + '.configure(target_name=' + tgt + ')\n';
    };

    gen.forBlock['yg_base_pad_connect'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const ms = V(block, 'MS', 5000);
        return v + '.connect(timeout_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_pad_connected'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        return [v + '.is_connected()', ATOMIC];
    };

    gen.forBlock['yg_base_pad_btn'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const btn = pyStr(F(block, 'BTN', 'CROSS'));
        const mode = F(block, 'MODE', 'state');
        const fn = (mode === 'state') ? 'button_state' : mode;
        return [v + '.' + fn + '(' + btn + ')', ATOMIC];
    };

    gen.forBlock['yg_base_pad_axis'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'pad0'), 'pad0');
        const axis = pyStr(F(block, 'AXIS', 'LY'));
        return [v + '.axis_value(' + axis + ')', ATOMIC];
    };

    gen.forBlock['yg_base_espnow_init'] = function (block) {
        defImport('imp_yg_espnow', 'from yg_base.wireless import EspNowNode');
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        const mode = pyStr(F(block, 'MODE', 'p2p'));
        const ch = V(block, 'CH', 1);
        const mac = pyStr(F(block, 'MAC', 'FF:FF:FF:FF:FF:FF').trim() || 'FF:FF:FF:FF:FF:FF');
        return v + ' = EspNowNode(' + pyStr(v) + ')\n' +
            v + '.init(mode=' + mode + ', channel=' + ch + ', peer_mac=' + mac + ')\n';
    };

    gen.forBlock['yg_base_espnow_send'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        const data = V(block, 'DATA', "'GO'");
        return v + '.send(str(' + data + '))\n';
    };

    gen.forBlock['yg_base_espnow_avail'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        return [v + '.available()', ATOMIC];
    };

    gen.forBlock['yg_base_espnow_read'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'esp0'), 'esp0');
        return [v + '.read()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 10. 外接独立电机 MotorExt
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_ext_init'] = function (block) {
        defImport('imp_yg_ext_motor', 'from yg_base.motor_ext import MotorExt');
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const chip = pyStr(F(block, 'CHIP', 'at8236'));
        const in1 = V(block, 'IN1', 10);
        const in2 = V(block, 'IN2', 11);
        const ea = V(block, 'EA', -1);
        const eb = V(block, 'EB', -1);
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return v + ' = MotorExt(' + pyStr(v) + ')\n' +
            v + '.init(driver_chip=' + chip + ', in1=' + in1 + ', in2=' + in2 + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ')\n';
    };

    gen.forBlock['yg_base_ext_cfg'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const dir = F(block, 'DIR', '1');
        const einv = F(block, 'EINV', '1');
        const tpr = V(block, 'TPR', 1060.8);
        const dz = V(block, 'DZ', 25);
        const fk = V(block, 'FK', 2.4);
        return v + '.configure(direction=' + dir + ', ticks_per_rev=' + tpr + ', enc_invert=' + einv + ', ff_deadzone=' + dz + ', ff_k=' + fk + ')\n';
    };

    gen.forBlock['yg_base_ext_run_pct'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const pct = V(block, 'PCT', 50);
        return v + '.set_pct(' + pct + ')\n';
    };

    gen.forBlock['yg_base_ext_stop'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const act = F(block, 'ACT', 'brake');
        if (act === 'clear') return v + '.clear_ticks()\n';
        if (act === 'coast') return v + '.stop(brake=False)\n';
        return v + '.stop(brake=True)\n';
    };

    gen.forBlock['yg_base_ext_calib_ff'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        return v + '.calibrate_ff()\n';
    };

    gen.forBlock['yg_base_ext_run_rpm'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        const rpm = V(block, 'RPM', 60);
        const ms = V(block, 'MS', 1000);
        return v + '.run_rpm(' + rpm + ', duration_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_ext_ticks'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'arm'), 'arm');
        return [v + '.read_ticks()', ATOMIC];
    };

    // -----------------------------------------------------------------
    // 11. 系统与 RTOS
    // -----------------------------------------------------------------
    gen.forBlock['yg_base_set_debug'] = function (block) {
        defImport('imp_yg_debug_log', 'from yg_hal.debug_log import set_debug');
        const en = F(block, 'EN', 'True');
        return 'set_debug(' + (en === 'False' ? 'False' : 'True') + ')\n';
    };

    gen.forBlock['yg_base_sleep_ms'] = function (block) {
        defImport('imp_yg_sleep_ms', 'from yg_hal.compat import sleep_ms');
        const ms = V(block, 'MS', 100);
        return 'sleep_ms(' + ms + ')\n';
    };

    gen.forBlock['yg_base_ticks_ms'] = function (block) {
        defImport('imp_yg_ticks_ms', 'from yg_hal.compat import ticks_ms');
        return ['ticks_ms()', ATOMIC];
    };

    gen.forBlock['yg_base_rtos_init'] = function (block) {
        defImport('imp_yg_rtos', 'from yg_base.rtos import RtosManager');
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        return v + ' = RtosManager(' + pyStr(v) + ')\n' + v + '.init()\n';
    };

    gen.forBlock['yg_base_rtos_task'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const stack = V(block, 'STACK', 8192);
        const body = gen.statementToCode(block, 'DO');
        const bodyCode = (body && body.trim()) ? body : (gen.INDENT + 'pass\n');
        _taskSeq += 1;
        const fnName = '_yg_rtos_task_' + _taskSeq;
        return 'def ' + fnName + '():\n' + bodyCode +
            v + '.task_start(' + fnName + ', stack_size=' + stack + ')\n';
    };

    gen.forBlock['yg_base_rtos_queue_create'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(block, 'QNAME', 'q0'), 'q0');
        const sz = V(block, 'SZ', 16);
        return q + ' = ' + v + '.queue_create(maxsize=' + sz + ')\n';
    };

    gen.forBlock['yg_base_rtos_queue_send'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(block, 'QNAME', 'q0'), 'q0');
        const val = V(block, 'VAL', 1);
        const ms = V(block, 'MS', 50);
        return v + '.queue_send(' + q + ', ' + val + ', timeout_ms=' + ms + ')\n';
    };

    gen.forBlock['yg_base_rtos_queue_recv'] = function (block) {
        const v = sanitizeId(F(block, 'NAME', 'rt0'), 'rt0');
        const q = sanitizeId(F(block, 'QNAME', 'q0'), 'q0');
        const ms = V(block, 'MS', 50);
        return [v + '.queue_receive(' + q + ', timeout_ms=' + ms + ')[1]', ATOMIC];
    };
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens["yugege-base-v2"] = 79;
})(window);


/**
 * 自动生成 Mixly 模块工具箱：yugege-base-v2
 */
(function (global) {
  'use strict';
  function blk(type) { return { kind: 'block', type: type }; }
  function lbl(text) { return { kind: 'label', text: text }; }
  function cat(name, colour, contents, cssRow) {
    var c = { kind: 'category', name: name, colour: colour, contents: contents };
    if (cssRow) c.cssConfig = { row: cssRow };
    return c;
  }
  function mapContents(items) {
    return items.map(function (it) {
      if (it.kind === 'label') return lbl(it.text);
      if (it.kind === 'category') return cat(it.name, it.colour, mapContents(it.contents || []));
      return blk(it.type);
    });
  }
  var nodes = [
  {
    "moduleId": "yugege-base-v2",
    "name": "Yugege Base 核心外设",
    "colour": "#3f51b5",
    "contents": [
      {
        "kind": "category",
        "name": "System 系统与多任务",
        "colour": "#7e57c2",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_set_debug"
          },
          {
            "kind": "block",
            "type": "yg_base_sleep_ms"
          },
          {
            "kind": "block",
            "type": "yg_base_ticks_ms"
          },
          {
            "kind": "block",
            "type": "yg_base_rtos_init"
          },
          {
            "kind": "block",
            "type": "yg_base_rtos_task"
          },
          {
            "kind": "block",
            "type": "yg_base_rtos_queue_create"
          },
          {
            "kind": "block",
            "type": "yg_base_rtos_queue_send"
          },
          {
            "kind": "block",
            "type": "yg_base_rtos_queue_recv"
          }
        ]
      },
      {
        "kind": "category",
        "name": "I2C 总线与复用",
        "colour": "#5c6bc0",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_mux_init"
          },
          {
            "kind": "block",
            "type": "yg_base_mux_select"
          },
          {
            "kind": "block",
            "type": "yg_base_mux_disable"
          },
          {
            "kind": "block",
            "type": "yg_base_mux_channel"
          },
          {
            "kind": "block",
            "type": "yg_base_gpio_allocations"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Board 板载交互",
        "colour": "#26a69a",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_keys_init"
          },
          {
            "kind": "block",
            "type": "yg_base_keys_cfg"
          },
          {
            "kind": "block",
            "type": "yg_base_keys_is_down"
          },
          {
            "kind": "block",
            "type": "yg_base_keys_is_pressed"
          },
          {
            "kind": "block",
            "type": "yg_base_keys_check_event"
          },
          {
            "kind": "block",
            "type": "yg_base_keys_wait_press"
          },
          {
            "kind": "block",
            "type": "yg_base_rgb_init"
          },
          {
            "kind": "block",
            "type": "yg_base_rgb_preset"
          },
          {
            "kind": "block",
            "type": "yg_base_rgb_color"
          },
          {
            "kind": "block",
            "type": "yg_base_buz_init"
          },
          {
            "kind": "block",
            "type": "yg_base_buz_beep"
          },
          {
            "kind": "block",
            "type": "yg_base_buz_preset"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Power 电源监测",
        "colour": "#66bb6a",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_bat_init_ph"
          },
          {
            "kind": "block",
            "type": "yg_base_bat_init_adc"
          },
          {
            "kind": "block",
            "type": "yg_base_bat_voltage"
          },
          {
            "kind": "block",
            "type": "yg_base_bat_is_low"
          }
        ]
      },
      {
        "kind": "category",
        "name": "MPU6050 姿态陀螺仪",
        "colour": "#ab47bc",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_imu_init"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_init_mux"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_cfg"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_zero"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_reset_yaw"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_update"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_get"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_calib_manual"
          },
          {
            "kind": "block",
            "type": "yg_base_imu_file_io"
          }
        ]
      },
      {
        "kind": "category",
        "name": "TOF050C 激光测距",
        "colour": "#29b6f6",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_tof_init"
          },
          {
            "kind": "block",
            "type": "yg_base_tof_init_mux"
          },
          {
            "kind": "block",
            "type": "yg_base_tof_cfg"
          },
          {
            "kind": "block",
            "type": "yg_base_tof_read_mm"
          },
          {
            "kind": "block",
            "type": "yg_base_tof_read_sample"
          },
          {
            "kind": "block",
            "type": "yg_base_tof_flag"
          }
        ]
      },
      {
        "kind": "category",
        "name": "TCS34725 颜色识别",
        "colour": "#ec407a",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_color_init"
          },
          {
            "kind": "block",
            "type": "yg_base_color_init_mux"
          },
          {
            "kind": "block",
            "type": "yg_base_color_cfg"
          },
          {
            "kind": "block",
            "type": "yg_base_color_calib_white"
          },
          {
            "kind": "block",
            "type": "yg_base_color_read"
          },
          {
            "kind": "block",
            "type": "yg_base_color_is"
          }
        ]
      },
      {
        "kind": "category",
        "name": "WS2812 圆形灯环",
        "colour": "#ffa726",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_ring_init"
          },
          {
            "kind": "block",
            "type": "yg_base_ring_cfg"
          },
          {
            "kind": "block",
            "type": "yg_base_ring_fill"
          },
          {
            "kind": "block",
            "type": "yg_base_ring_angle"
          },
          {
            "kind": "block",
            "type": "yg_base_ring_half"
          },
          {
            "kind": "block",
            "type": "yg_base_ring_bar"
          },
          {
            "kind": "block",
            "type": "yg_base_ring_step"
          }
        ]
      },
      {
        "kind": "category",
        "name": "OLED 显示屏",
        "colour": "#78909c",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_oled_init"
          },
          {
            "kind": "block",
            "type": "yg_base_oled_init_mux"
          },
          {
            "kind": "block",
            "type": "yg_base_oled_cfg"
          },
          {
            "kind": "block",
            "type": "yg_base_oled_ctrl"
          },
          {
            "kind": "block",
            "type": "yg_base_oled_lines"
          },
          {
            "kind": "block",
            "type": "text"
          },
          {
            "kind": "block",
            "type": "text"
          },
          {
            "kind": "block",
            "type": "text"
          },
          {
            "kind": "block",
            "type": "yg_base_oled_sync"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Actuator 外接执行器",
        "colour": "#ef5350",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_ext_init"
          },
          {
            "kind": "block",
            "type": "yg_base_ext_cfg"
          },
          {
            "kind": "block",
            "type": "yg_base_ext_run_pct"
          },
          {
            "kind": "block",
            "type": "yg_base_ext_stop"
          },
          {
            "kind": "block",
            "type": "yg_base_ext_calib_ff"
          },
          {
            "kind": "block",
            "type": "yg_base_ext_run_rpm"
          },
          {
            "kind": "block",
            "type": "yg_base_ext_ticks"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Wireless 无线与遥控",
        "colour": "#42a5f5",
        "contents": [
          {
            "kind": "block",
            "type": "yg_base_pad_init"
          },
          {
            "kind": "block",
            "type": "yg_base_pad_connect"
          },
          {
            "kind": "block",
            "type": "yg_base_pad_connected"
          },
          {
            "kind": "block",
            "type": "yg_base_pad_btn"
          },
          {
            "kind": "block",
            "type": "yg_base_pad_axis"
          },
          {
            "kind": "block",
            "type": "yg_base_espnow_init"
          },
          {
            "kind": "block",
            "type": "yg_base_espnow_send"
          },
          {
            "kind": "block",
            "type": "text"
          },
          {
            "kind": "block",
            "type": "yg_base_espnow_avail"
          },
          {
            "kind": "block",
            "type": "yg_base_espnow_read"
          }
        ]
      }
    ]
  }
];
  function buildNodes() {
    return nodes.map(function (n) {
      return cat(n.name, n.colour, mapContents(n.contents || []), 'blocklyTreeRow bf-cat-mod_' + "yugege-base-v2");
    });
  }
  global.BF = global.BF || {};
  global.BF.mixlyModuleToolbox = global.BF.mixlyModuleToolbox || {};
  global.BF.mixlyModuleToolbox["yugege-base-v2"] = buildNodes;
  global.BF.mixlyModuleBlockCount = global.BF.mixlyModuleBlockCount || {};
  global.BF.mixlyModuleBlockCount["yugege-base-v2"] = 79;
})(window);


/**
 * 自动生成 Mixly 模块：yugege-diff-v2 → npm run gen:block-modules
 */
(function (global) {
  'use strict';
  var B = Blockly.Blocks;
    const SIDES = [['左轮 L', 'L'], ['右轮 R', 'R']];
    const PDIRS = [['正转+1', '1'], ['反转-1', '-1']];
    const EDIRS = [['反转-1', '-1'], ['正转+1', '1']];
    const DIRS_4 = [['前进', 'fwd'], ['后退', 'bwd'], ['左转', 'left'], ['右转', 'right']];
    const DIRS_2 = [['前进', 'fwd'], ['后退', 'bwd']];

    // ① 分轮引脚与 IMU 绑定
    B.yg_diff_init_wheel = {
        init: function () {
            this.appendDummyInput()
                .appendField('差速轮')
                .appendField(new Blockly.FieldDropdown(SIDES), 'SIDE');
            this.appendValueInput('IN1').setCheck('Number').appendField('IN1');
            this.appendValueInput('IN2').setCheck('Number').appendField('IN2');
            this.appendDummyInput().appendField('向').appendField(new Blockly.FieldDropdown(PDIRS), 'DIR');
            this.appendValueInput('EA').setCheck('Number').appendField('EA');
            this.appendValueInput('EB').setCheck('Number').appendField('EB');
            this.appendDummyInput().appendField('编极').appendField(new Blockly.FieldDropdown(EDIRS), 'EINV');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#2e7d32');
            this.setTooltip(tip(
                '显式初始化双轮差速左轮(L)或右轮(R)的 AT8236 PWM 引脚、正转方向与 PCNT 编码器。',
                '轮位 L/R; IN1/IN2 PWM脚; 方向(+1/-1); 编码器 EA/EB (-1表无编码器); 编极(+1/-1)。',
                '370 实车 M3/M4 基线: 左轮 L(IN1=15, IN2=16, DIR=+1, EA=17, EB=18, EINV=-1); 右轮 R(IN1=4, IN2=5, DIR=-1, EA=6, EB=7, EINV=-1)。',
                'L 与 R 均配置后才能运行整车；未配齐前可先用【单轮开环】核验左右转向极性。'
            ));
        }
    };

    B.yg_diff_lock_idle = {
        init: function () {
            this.appendDummyInput()
                .appendField('锁定闲置通道')
                .appendField(new Blockly.FieldTextInput('10,11;8,3'), 'PAIRS');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#2e7d32');
            this.setTooltip(tip(
                '将 370 双轮差速未使用的电机通道引脚（如 M1/M2）显式拉低停机，防止板载残余信号误冲电机。',
                '空闲通道引脚对列表，用分号隔开每组通道，逗号隔开 IN1,IN2。',
                '10,11;8,3 (对应 370 空闲通道 M1 与 M2)。',
                '若某个引脚已被 gpio_guard 分配给其他外设（如附加舵机或扩展电机），会自动跳过且不报冲突。'
            ));
        }
    };

    B.yg_diff_bind_imu = {
        init: function () {
            this.appendDummyInput()
                .appendField('绑定IMU')
                .appendField(new Blockly.FieldTextInput('imu'), 'IMU');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#2e7d32');
            this.setTooltip(tip(
                '将公共库中已 init() 并 configure() 的 MPU6050 对象绑定到差速底盘。',
                'IMU 变量名（须与 yugege_base 中 MPU6050 对象名一致）。',
                'imu。',
                '第 2 层锁航向、PWM 转向与第 3 层全部 RPM 直线/转向闭环都需要先执行本块。'
            ));
        }
    };

    B.yg_diff_deinit = {
        init: function () {
            this.appendDummyInput().appendField('释放差速硬件');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#2e7d32');
            this.setTooltip(tip(
                '停机并释放双轮差速占用的 PWM/PCNT 资源及 gpio_guard 登记记录。',
                '无参数。',
                '无。',
                '同一次会话需要改线重配电机时使用。'
            ));
        }
    };

    // ② 标定系数与存取
    B.yg_diff_init_default_params = {
        init: function () {
            this.appendDummyInput().appendField('一键默认参数 [370实车 v1.0]');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '一键按顺序展开注入 370 双轮差速实车定型全部 5 组参数，点亮第 2/3 层全部校验分组。',
                '无额外参数（固定写入 [370实车 v1.0] 实测基线）。',
                '1) 几何(set_geometry): 轮周=210.0mm, 轮距=172.0mm, 脉冲=937.0/圈;\n' +
                '2) PWM增强(set_pwm_tuning): 起步=9.0%, 加速=35.0mm, 减速=25.0%, 航向Kp=2.0, brake;\n' +
                '3) RPM前馈(set_rpm_ff): 死区PWM=30.84, 斜率K=1.764 PWM/RPM, 上限=182.4 RPM;\n' +
                '4) RPM闭环(set_rpm_pi): Kp=1.5, Ki=13.0, 积分带=25.0 RPM, 爬坡=200.0 RPM/s, 航向Kp=2.2, 低速底=0.4;\n' +
                '5) 原地转向(set_yaw_turn): Kp=2.0, 上限=100.0 RPM, 下限=10.0 RPM, 容差=0.7°, 稳态=150ms。',
                '等同于依次拖入下方全部参数块；如需微调某一项，在本块下方再拖入对应单个参数块即可覆盖'
            ));
        }
    };

    B.yg_diff_set_geometry = {
        init: function () {
            this.appendDummyInput().appendField('差速几何');
            this.appendValueInput('CIRC').setCheck('Number').appendField('轮周mm');
            this.appendValueInput('TRACK').setCheck('Number').appendField('轮距mm');
            this.appendValueInput('TPR').setCheck('Number').appendField('脉冲/圈');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '显式配置 370 双轮差速轮周长、左右轮距与单圈编码器总脉冲数。',
                '轮周长(mm); 左右轮距(mm); 编码器每圈总脉冲(>0)。',
                '210mm, 172mm, 937 脉冲/圈 (370 实车实测)。',
                '所有定距、转速测算和 RPM 闭环前必须先运行本块或加载含几何参数的 JSON。'
            ));
        }
    };

    B.yg_diff_set_pwm_tuning = {
        init: function () {
            this.appendDummyInput().appendField('PWM整定');
            this.appendValueInput('MIN').setCheck('Number').appendField('起步%');
            this.appendValueInput('ACC').setCheck('Number').appendField('加速mm');
            this.appendValueInput('DEC').setCheck('Number').appendField('减速%');
            this.appendValueInput('HKP').setCheck('Number').appendField('航向Kp');
            this.appendDummyInput().appendField('停').appendField(new Blockly.FieldDropdown([['刹车', 'brake'], ['滑行', 'coast']]), 'BRK');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '配置第 2 层 PWM 增强控制的动摩擦起步底速、加减速梯度与直行航向纠偏比例增益。',
                '起步底速(%); 加速距离(mm); 减速段占比(%); 航向 Kp; 停机方式。',
                '9%, 35mm, 25%, Kp=2.0, brake 抱闸。',
                '执行第 2 层 pwm_move / pwm_move_distance / pwm_turn 前必须先配置本块或加载 JSON。'
            ));
        }
    };

    B.yg_diff_set_rpm_ff = {
        init: function () {
            this.appendDummyInput().appendField('差速前馈');
            this.appendValueInput('DZ').setCheck('Number').appendField('死区PWM');
            this.appendValueInput('FK').setCheck('Number').appendField('斜率K');
            this.appendValueInput('MAXR').setCheck('Number').appendField('上限RPM');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '配置双轮 RPM 前馈基准曲线: |pwm| = 死区PWM + K * |RPM| (满刻度 1000)。',
                '静摩擦死区 PWM (>=0); 前馈斜率 K (PWM/RPM, >0); 最大允许 RPM (>0)。',
                '370 实车辨识基线: 死区=30.84, 斜率=1.764 PWM/RPM, max_rpm=182.4。',
                '可先运行【辨识前馈阶跃曲线】实测你的电池电压与地面摩擦后保存，再加载使用。'
            ));
        }
    };

    B.yg_diff_set_rpm_pi = {
        init: function () {
            this.appendDummyInput().appendField('差速RPM PI');
            this.appendValueInput('KP').setCheck('Number').appendField('Kp');
            this.appendValueInput('KI').setCheck('Number').appendField('Ki');
            this.appendValueInput('IB').setCheck('Number').appendField('积分带');
            this.appendValueInput('RAMP').setCheck('Number').appendField('爬坡');
            this.appendValueInput('YKP').setCheck('Number').appendField('航向Kp');
            this.appendValueInput('YFL').setCheck('Number').appendField('低速底');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '配置第 3 层 50Hz 增量式积分分离 RPM 速度闭环与加减速斜坡平滑参数。',
                'Kp/Ki 速度PI; 积分分离带(RPM); 加速斜坡(RPM/s); 直行航向 Kp; 低速航向系数下限(0.2~1.0)。',
                'Kp=1.5, Ki=13.0, 积分带=25, 爬坡=200, yaw_Kp=2.2, low_speed_yaw_floor=0.4。',
                '起步与急停防抬头抖动可调低爬坡；直行画龙时适当降低 yaw_Kp。'
            ));
        }
    };

    B.yg_diff_set_yaw_turn = {
        init: function () {
            this.appendDummyInput().appendField('差速转向环');
            this.appendValueInput('TKP').setCheck('Number').appendField('Kp');
            this.appendValueInput('MAXR').setCheck('Number').appendField('上限RPM');
            this.appendValueInput('MINR').setCheck('Number').appendField('下限RPM');
            this.appendValueInput('TOL').setCheck('Number').appendField('容差°');
            this.appendValueInput('SETMS').setCheck('Number').appendField('稳态ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '配置差速原地旋转角外环 P 增益、转速上下限与到位稳定保持判定。',
                '角度外环Kp; 最高转向RPM(硬上限100); 最低起步RPM; 容差(度); 稳态保持(ms)。',
                'Kp=2.0, max_turn_rpm=100, min=10, tol=0.7°, settle=150ms。',
                '底层自动结合轮周与轮距限制转速，绝不顶穿 MPU6050 ±250°/s 量程。'
            ));
        }
    };

    B.yg_diff_load_calib = {
        init: function () {
            this.appendDummyInput()
                .appendField('加载差速标定')
                .appendField(new Blockly.FieldTextInput('calib_diff.json'), 'PATH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '从板载文件显式读取双轮差速标定 JSON，还原几何/PWM/前馈/PI/转向参数及编码器极性。',
                '板载 JSON 文件名。',
                'calib_diff.json。',
                '必须先初始化 L/R 两轮再调用本块；若文件缺失或字段损坏会直接抛清晰错误。'
            ));
        }
    };

    B.yg_diff_save_calib = {
        init: function () {
            this.appendDummyInput()
                .appendField('保存差速标定')
                .appendField(new Blockly.FieldTextInput('calib_diff.json'), 'PATH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#388e3c');
            this.setTooltip(tip(
                '将当前内存中已配置的双轮差速标定系数写入板载 Flash。',
                '目标 JSON 文件名。',
                'calib_diff.json。',
                '建议在【辨识前馈阶跃曲线】与手工微调完毕后保存一次。'
            ));
        }
    };

    // ③ 第 1 层：纯开环
    B.yg_diff_open_drive = {
        init: function () {
            this.appendDummyInput().appendField('开环双轮');
            this.appendValueInput('LPCT').setCheck('Number').appendField('左%');
            this.appendValueInput('RPCT').setCheck('Number').appendField('右%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#43a047');
            this.setTooltip(tip(
                '第 1 层纯开环分别指定左右轮占空比 (-100~100%)，完全绕过死区补偿与闭环算法。',
                '左轮速度%; 右轮速度% (-100~100)。',
                '左=50%, 右=50%。',
                '仅需先初始化左/右轮引脚；可实现任意半径差速画弧或自定义巡线输出。'
            ));
        }
    };

    B.yg_diff_open_move = {
        init: function () {
            this.appendDummyInput()
                .appendField('开环')
                .appendField(new Blockly.FieldDropdown(DIRS_4), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#43a047');
            this.setTooltip(tip(
                '第 1 层开环按给定方向匀速前进/后退或左右原地旋转。',
                '方向 fwd/bwd/left/right; 占空比(0~100%)。',
                '前进 50%。',
                '直行不锁航向；需要高精度走直线请使用第 2 层或第 3 层积木。'
            ));
        }
    };

    B.yg_diff_teleop_pad = {
        init: function () {
            this.appendDummyInput()
                .appendField('手柄差速')
                .appendField(new Blockly.FieldTextInput('pad0'), 'PAD');
            this.appendValueInput('MAXP').setCheck('Number').appendField('最大%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#43a047');
            this.setTooltip(tip(
                '将蓝牙手柄左摇杆 Y 轴与右摇杆 X 轴解算为左右轮差速百分比输出。',
                'Gamepad 对象名(须与 yugege_base 中一致); 最大满舵占空比%。',
                'pad0, 60%。',
                '建议在主循环每 20ms 轮询调用一次，未连接或归中自动刹车。'
            ));
        }
    };

    B.yg_diff_stop = {
        init: function () {
            this.appendDummyInput()
                .appendField('差速停车')
                .appendField(new Blockly.FieldDropdown([['抱闸刹车', 'True'], ['滑行断开', 'False']]), 'BRK');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#43a047');
            this.setTooltip(tip(
                '立即停止双轮输出。',
                '抱闸(短路刹车) 或 滑行(高阻自由停转)。',
                '抱闸刹车。',
                '开环或人工急停收尾必接。'
            ));
        }
    };

    // ④ 第 2 层：PWM 增强与定距
    B.yg_diff_pwm_move = {
        init: function () {
            this.appendDummyInput()
                .appendField('PWM')
                .appendField(new Blockly.FieldDropdown(DIRS_2), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00897b');
            this.setTooltip(tip(
                '第 2 层定时 PWM 增强直行或倒车，支持死区补偿、陀螺仪航向保持与按键急停。',
                '方向 fwd/bwd; 功率%; 时长(ms); 是否锁航向; 急停键名(填 KEY1 或 NONE)。',
                '前进, 50%, 1000ms, 锁航=是, 急停=NONE。',
                '需先配置 L/R 轮与 PWM 整定；开启锁航向时还须先绑定 IMU。'
            ));
        }
    };

    B.yg_diff_pwm_distance = {
        init: function () {
            this.appendDummyInput()
                .appendField('PWM定距')
                .appendField(new Blockly.FieldDropdown(DIRS_2), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('DIST').setCheck('Number').appendField('mm');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00897b');
            this.setTooltip(tip(
                '第 2 层带编码器梯形加减速的 PWM 定距行驶，到位后自动抱闸。',
                '方向 fwd/bwd; 巡航功率%; 目标距离(mm); 锁航向; 急停键名。',
                '前进, 50%, 500mm, 锁航=是。',
                '定距控制除 PWM 整定外，还必须完成几何参数配置与编码器 EA/EB 引脚绑定。'
            ));
        }
    };

    B.yg_diff_pwm_step_heading = {
        init: function () {
            this.appendDummyInput().appendField('PWM单步直行');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('YAW').setCheck('Number').appendField('角°');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00897b');
            this.setTooltip(tip(
                '单拍非阻塞执行一次 PWM 航向纠偏输出，方便在自定义主循环中边看 TOF/巡线边走直线。',
                '基准功率% (正前负退); 目标航向角(度)。',
                '45%, 0°。',
                '适合搭配外部条件循环；循环退出后务必自己调用一次【差速停车】。'
            ));
        }
    };

    B.yg_diff_pwm_turn = {
        init: function () {
            this.appendDummyInput()
                .appendField('PWM转向')
                .appendField(new Blockly.FieldDropdown([['相对', 'rel'], ['绝对', 'abs']]), 'MODE');
            this.appendValueInput('ANG').setCheck('Number').appendField('度');
            this.appendValueInput('MAXP').setCheck('Number').appendField('上限%');
            this.appendDummyInput()
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00897b');
            this.setTooltip(tip(
                '第 2 层无编码器纯陀螺仪 P+D PWM 原地精准转向，正角度左转(CCW)、负角度右转(CW)。',
                '相对/绝对角度模式; 目标角度(度); 最大PWM上限%; 急停键名。',
                '相对, +90°, 上限=45%。',
                '不依赖编码器，仅需双轮 + PWM 整定 + IMU 即可完成高精度转角。'
            ));
        }
    };

    // ⑤ 第 3 层：RPM 速度闭环
    B.yg_diff_rpm_move = {
        init: function () {
            this.appendDummyInput()
                .appendField('RPM')
                .appendField(new Blockly.FieldDropdown(DIRS_2), 'DIR');
            this.appendValueInput('RPM').setCheck('Number').appendField('RPM');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '第 3 层 50Hz 定时 RPM 速度闭环直行/倒车，前馈+积分分离 PI 自动抵抗电量压降与负载差异。',
                '方向 fwd/bwd; 目标转速(RPM); 时长(ms); 锁航向; 急停键名。',
                '前进, 120 RPM, 1500ms, 锁航=是。',
                '须齐备 轮引脚 + 编码器 + 几何 + 前馈 + RPM PI + IMU(锁航时)。'
            ));
        }
    };

    B.yg_diff_rpm_distance = {
        init: function () {
            this.appendDummyInput()
                .appendField('RPM定距')
                .appendField(new Blockly.FieldDropdown(DIRS_2), 'DIR');
            this.appendValueInput('RPM').setCheck('Number').appendField('RPM');
            this.appendValueInput('DIST').setCheck('Number').appendField('mm');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '第 3 层最高精度定距：恒定/斜坡 RPM 闭环 + 末段平滑减速至停 + 航向纠偏。',
                '方向 fwd/bwd; 目标转速(RPM); 距离(mm); 锁航向; 急停键名。',
                '前进, 100 RPM, 500mm, 锁航=是。',
                '实车建议 80~140 RPM 以兼顾响应速度与急停距离精度。'
            ));
        }
    };

    B.yg_diff_rpm_turn = {
        init: function () {
            this.appendDummyInput()
                .appendField('RPM转向')
                .appendField(new Blockly.FieldDropdown([['相对', 'rel'], ['绝对', 'abs']]), 'MODE');
            this.appendValueInput('ANG').setCheck('Number').appendField('度');
            this.appendValueInput('MAXR').setCheck('Number').appendField('上限RPM');
            this.appendDummyInput()
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '第 3 层外环航向 P + 内环增量 PI 转速锁定的原地高精度转向。',
                '相对/绝对模式; 目标角度(度); 最大转向RPM(底层硬封顶<=100); 急停键名。',
                '相对, +90°, max_rpm=100。',
                '严格限制角速度在 ±240°/s 以内，防止超出 MPU6050 量程导致积分发散。'
            ));
        }
    };

    // ⑥ 校准与单轮测试
    B.yg_diff_calib_ff = {
        init: function () {
            this.appendDummyInput()
                .appendField('辨识前馈阶跃曲线 停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '着地依次执行正反多档 PWM 阶跃 (15/25/35%)，最小二乘拟合双轮死区与 RPM 前馈斜率。',
                '急停键名 (KEY1 或 NONE)。',
                '急停=NONE, 测完自动应用到当前 car 对象（不自动覆盖盘中 JSON）。',
                '请放在平坦空地运行；若满意拟合结果可紧接【保存差速标定】固化到 Flash。'
            ));
        }
    };

    B.yg_diff_verify_ppr = {
        init: function () {
            this.appendDummyInput()
                .appendField('手转核验脉冲')
                .appendField(new Blockly.FieldDropdown(SIDES), 'SIDE');
            this.appendValueInput('SEC').setCheck('Number').appendField('秒');
            this.setInputsInline(true);
            this.setOutput(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '保持电机滑行零输出，人工手转单轮整 1 圈，自动识别常见 PPR (937/1188/1320) 与方向极性。',
                '轮位 L/R; 采样超时窗口(秒)。',
                '左轮 L, 10 秒, 返回结果字典。',
                '朝正前方手推轮子整一圈，若返回 polarity_ok=False 请反转该轮 EINV 编极。'
            ));
        }
    };

    B.yg_diff_test_wheel_open = {
        init: function () {
            this.appendDummyInput()
                .appendField('单轮开环')
                .appendField(new Blockly.FieldDropdown(SIDES), 'SIDE');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '单独驱动左轮或右轮开环转动（未配齐两轮也能独立点动排线）。',
                '轮位 L/R; 占空比(-100~100%)。',
                '左轮 L, 40%。',
                '正百分比应驱动轮子向车头前方滚动；方向反了请反转该轮向(+1/-1)。'
            ));
        }
    };

    B.yg_diff_test_wheel_rpm = {
        init: function () {
            this.appendDummyInput()
                .appendField('单轮RPM')
                .appendField(new Blockly.FieldDropdown(SIDES), 'SIDE');
            this.appendValueInput('RPM').setCheck('Number').appendField('RPM');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '单轮独立运行 50Hz RPM 速度闭环以验收编码器测速与 PI 稳态误差。',
                '轮位 L/R; 目标 RPM; 运行时长(ms)。',
                '左轮 L, 100 RPM, 1500ms。',
                '需配置 差速几何 + 前馈 + RPM PI；推荐先架空车轮再着地测试。'
            ));
        }
    };

    B.yg_diff_get_encoder = {
        init: function () {
            this.appendDummyInput()
                .appendField('差速脉冲')
                .appendField(new Blockly.FieldDropdown(SIDES), 'SIDE');
            this.setOutput(true, 'Number');
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '读取指定轮位经方向与编码器极性修正后的硬件 PCNT 累计脉冲数。',
                '轮位 L/R。',
                '左轮 L。',
                '向前推动车轮时读数必须严格递增。'
            ));
        }
    };

    B.yg_diff_clear_encoder = {
        init: function () {
            this.appendDummyInput()
                .appendField('清零脉冲')
                .appendField(new Blockly.FieldDropdown([['全部两轮', 'ALL']].concat(SIDES)), 'SIDE');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '清零左轮、右轮或两轮全部 PCNT 编码器脉冲计数器。',
                '目标 ALL / L / R。',
                '全部两轮。',
                '开始新一段手推测距或单轮试验前清零。'
            ));
        }
    };

})(window);


/**
 * 自动生成 Mixly 模块代码生成：yugege-diff-v2
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  gen.definitions_ = gen.definitions_ || Object.create(null);
  var O = (global.Blockly && Blockly.Order) || {};
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

P.forBlock = P.forBlock || {};

    const _KW = new Set([
        'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
        'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
        'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
        'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'
    ]);

    const sanitizeId = function (raw, fallback) {
        let s = String(raw === undefined || raw === null ? '' : raw).trim().replace(/[^A-Za-z0-9_]/g, '_');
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

    const V = function (b, k, d) {
        const c = gen.valueToCode(b, k, ATOMIC);
        return c ? c : String(d === undefined ? 0 : d);
    };

    const F = function (b, k, d) {
        const v = b.getFieldValue(k);
        return (v === null || v === undefined) ? String(d === undefined ? '' : d) : v;
    };

    const stopArg = function (raw) {
        const s = String(raw || '').trim();
        if (!s || s.toUpperCase() === 'NONE' || s === '无' || s === '不急停') return 'None';
        return pyStr(s);
    };

    const parsePinPairs = function (raw) {
        const parts = String(raw || '10,11;8,3').split(/[;\n|]+/);
        const pairs = [];
        for (let i = 0; i < parts.length; i++) {
            const nums = parts[i].match(/-?\d+/g);
            if (nums && nums.length >= 2) {
                pairs.push('(' + parseInt(nums[0], 10) + ', ' + parseInt(nums[1], 10) + ')');
            }
        }
        if (pairs.length === 0) return '((10, 11), (8, 3))';
        return '(' + pairs.join(', ') + ',)' ;
    };

    const ensureCar = function () {
        gen.definitions_.imp_yg_diff = 'from yg_diff.diff_car import DiffCar';
        gen.definitions_.decl_yg_diff = "car = DiffCar('diff')";
    };

    // ① 分轮引脚与绑定
    gen.forBlock['yg_diff_init_wheel'] = function (block) {
        ensureCar();
        const side = pyStr(F(block, 'SIDE', 'L'));
        const in1 = V(block, 'IN1', 15);
        const in2 = V(block, 'IN2', 16);
        const mdir = F(block, 'DIR', '1');
        const ea = V(block, 'EA', -1);
        const eb = V(block, 'EB', -1);
        const einv = F(block, 'EINV', '-1');
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return 'car.init_wheel(' + side + ', in1=' + in1 + ', in2=' + in2 +
            ', motor_dir=' + mdir + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ', enc_invert=' + einv + ')\n';
    };

    gen.forBlock['yg_diff_lock_idle'] = function (block) {
        ensureCar();
        const pairsPy = parsePinPairs(F(block, 'PAIRS', '10,11;8,3'));
        return 'car.lock_idle_channels(' + pairsPy + ')\n';
    };

    gen.forBlock['yg_diff_bind_imu'] = function (block) {
        ensureCar();
        const imu = sanitizeId(F(block, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    gen.forBlock['yg_diff_deinit'] = function (block) {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 标定系数与存取
    gen.forBlock['yg_diff_init_default_params'] = function (block) {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=210.0, wheel_track_mm=172.0, ticks_per_rev=937.0)\n' +
            "car.set_pwm_tuning(min_run_pct=9.0, accel_mm=35.0, decel_pct=25.0, pwm_heading_kp=2.0, brake_mode='brake')\n" +
            'car.set_rpm_ff(ff_deadzone_pwm=30.84, ff_k_pwm_per_rpm=1.764, max_rpm=182.4)\n' +
            'car.set_rpm_pi(kp=1.5, ki=13.0, i_band=25.0, ramp_rpm_s=200.0, yaw_kp=2.2, low_speed_yaw_floor=0.4)\n' +
            'car.set_yaw_turn(turn_kp=2.0, max_turn_rpm=100.0, min_turn_rpm=10.0, turn_tol_deg=0.7, turn_settle_ms=150)\n';
    };

    gen.forBlock['yg_diff_set_geometry'] = function (block) {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=' + V(block, 'CIRC', 210) +
            ', wheel_track_mm=' + V(block, 'TRACK', 172) +
            ', ticks_per_rev=' + V(block, 'TPR', 937) + ')\n';
    };

    gen.forBlock['yg_diff_set_pwm_tuning'] = function (block) {
        ensureCar();
        return 'car.set_pwm_tuning(min_run_pct=' + V(block, 'MIN', 9) +
            ', accel_mm=' + V(block, 'ACC', 35) +
            ', decel_pct=' + V(block, 'DEC', 25) +
            ', pwm_heading_kp=' + V(block, 'HKP', 2.0) +
            ', brake_mode=' + pyStr(F(block, 'BRK', 'brake')) + ')\n';
    };

    gen.forBlock['yg_diff_set_rpm_ff'] = function (block) {
        ensureCar();
        return 'car.set_rpm_ff(ff_deadzone_pwm=' + V(block, 'DZ', 30.84) +
            ', ff_k_pwm_per_rpm=' + V(block, 'FK', 1.764) +
            ', max_rpm=' + V(block, 'MAXR', 182.4) + ')\n';
    };

    gen.forBlock['yg_diff_set_rpm_pi'] = function (block) {
        ensureCar();
        return 'car.set_rpm_pi(kp=' + V(block, 'KP', 1.5) +
            ', ki=' + V(block, 'KI', 13.0) +
            ', i_band=' + V(block, 'IB', 25) +
            ', ramp_rpm_s=' + V(block, 'RAMP', 200) +
            ', yaw_kp=' + V(block, 'YKP', 2.2) +
            ', low_speed_yaw_floor=' + V(block, 'YFL', 0.4) + ')\n';
    };

    gen.forBlock['yg_diff_set_yaw_turn'] = function (block) {
        ensureCar();
        return 'car.set_yaw_turn(turn_kp=' + V(block, 'TKP', 2.0) +
            ', max_turn_rpm=' + V(block, 'MAXR', 100) +
            ', min_turn_rpm=' + V(block, 'MINR', 10) +
            ', turn_tol_deg=' + V(block, 'TOL', 0.7) +
            ', turn_settle_ms=' + V(block, 'SETMS', 150) + ')\n';
    };

    gen.forBlock['yg_diff_load_calib'] = function (block) {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(block, 'PATH', 'calib_diff.json').trim() || 'calib_diff.json') + ')\n';
    };

    gen.forBlock['yg_diff_save_calib'] = function (block) {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(block, 'PATH', 'calib_diff.json').trim() || 'calib_diff.json') + ')\n';
    };

    // ③ 第 1 层：纯开环
    gen.forBlock['yg_diff_open_drive'] = function (block) {
        ensureCar();
        return 'car.open_drive(' + V(block, 'LPCT', 50) + ', ' + V(block, 'RPCT', 50) + ')\n';
    };

    gen.forBlock['yg_diff_open_move'] = function (block) {
        ensureCar();
        return 'car.open_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) + ')\n';
    };

    gen.forBlock['yg_diff_teleop_pad'] = function (block) {
        ensureCar();
        const pad = sanitizeId(F(block, 'PAD', 'pad0'), 'pad0');
        return 'car.teleop_pad(' + pad + ', max_pct=' + V(block, 'MAXP', 60) + ')\n';
    };

    gen.forBlock['yg_diff_stop'] = function (block) {
        ensureCar();
        return 'car.stop(brake=' + F(block, 'BRK', 'True') + ')\n';
    };

    // ④ 第 2 层：PWM 增强与定距
    gen.forBlock['yg_diff_pwm_move'] = function (block) {
        ensureCar();
        return 'car.pwm_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) +
            ', duration_ms=' + V(block, 'MS', 1000) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_diff_pwm_distance'] = function (block) {
        ensureCar();
        return 'car.pwm_move_distance(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) +
            ', distance_mm=' + V(block, 'DIST', 500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_diff_pwm_step_heading'] = function (block) {
        ensureCar();
        return 'car.pwm_step_heading(' + V(block, 'PCT', 45) + ', target_yaw=' + V(block, 'YAW', 0) + ')\n';
    };

    gen.forBlock['yg_diff_pwm_turn'] = function (block) {
        ensureCar();
        return 'car.pwm_turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_pct=' + V(block, 'MAXP', 45) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ 第 3 层：RPM 速度闭环
    gen.forBlock['yg_diff_rpm_move'] = function (block) {
        ensureCar();
        return 'car.rpm_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'RPM', 120) +
            ', duration_ms=' + V(block, 'MS', 1500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_diff_rpm_distance'] = function (block) {
        ensureCar();
        return 'car.rpm_move_distance(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'RPM', 100) +
            ', distance_mm=' + V(block, 'DIST', 500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_diff_rpm_turn'] = function (block) {
        ensureCar();
        return 'car.rpm_turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_rpm=' + V(block, 'MAXR', 100) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 校准与单轮测试
    gen.forBlock['yg_diff_calib_ff'] = function (block) {
        ensureCar();
        return 'car.calib_rpm_ff(stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_diff_verify_ppr'] = function (block) {
        ensureCar();
        return ['car.verify_ppr(' + pyStr(F(block, 'SIDE', 'L')) + ', window_ms=int(' + V(block, 'SEC', 10) + ' * 1000))', ATOMIC];
    };

    gen.forBlock['yg_diff_test_wheel_open'] = function (block) {
        ensureCar();
        return 'car.test_wheel_open(' + pyStr(F(block, 'SIDE', 'L')) + ', ' + V(block, 'PCT', 40) + ')\n';
    };

    gen.forBlock['yg_diff_test_wheel_rpm'] = function (block) {
        ensureCar();
        return 'car.test_wheel_rpm(' + pyStr(F(block, 'SIDE', 'L')) + ', ' + V(block, 'RPM', 100) +
            ', duration_ms=' + V(block, 'MS', 1500) + ')\n';
    };

    gen.forBlock['yg_diff_get_encoder'] = function (block) {
        ensureCar();
        return ['car.get_encoder(' + pyStr(F(block, 'SIDE', 'L')) + ')', ATOMIC];
    };

    gen.forBlock['yg_diff_clear_encoder'] = function (block) {
        ensureCar();
        const s = F(block, 'SIDE', 'ALL');
        if (s === 'ALL') return 'car.clear_encoder()\n';
        return 'car.clear_encoder(' + pyStr(s) + ')\n';
    };
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens["yugege-diff-v2"] = 29;
})(window);


/**
 * 自动生成 Mixly 模块工具箱：yugege-diff-v2
 */
(function (global) {
  'use strict';
  function blk(type) { return { kind: 'block', type: type }; }
  function lbl(text) { return { kind: 'label', text: text }; }
  function cat(name, colour, contents, cssRow) {
    var c = { kind: 'category', name: name, colour: colour, contents: contents };
    if (cssRow) c.cssConfig = { row: cssRow };
    return c;
  }
  function mapContents(items) {
    return items.map(function (it) {
      if (it.kind === 'label') return lbl(it.text);
      if (it.kind === 'category') return cat(it.name, it.colour, mapContents(it.contents || []));
      return blk(it.type);
    });
  }
  var nodes = [
  {
    "moduleId": "yugege-diff-v2",
    "name": "Yugege Diff 双轮差速",
    "colour": "#2e7d32",
    "contents": [
      {
        "kind": "category",
        "name": "Setup 硬件初始化",
        "colour": "#2e7d32",
        "contents": [
          {
            "kind": "block",
            "type": "yg_diff_init_wheel"
          },
          {
            "kind": "block",
            "type": "yg_diff_init_wheel"
          },
          {
            "kind": "block",
            "type": "yg_diff_lock_idle"
          },
          {
            "kind": "block",
            "type": "yg_diff_bind_imu"
          },
          {
            "kind": "block",
            "type": "yg_diff_deinit"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Params 参数与标定",
        "colour": "#388e3c",
        "contents": [
          {
            "kind": "block",
            "type": "yg_diff_init_default_params"
          },
          {
            "kind": "block",
            "type": "yg_diff_set_geometry"
          },
          {
            "kind": "block",
            "type": "yg_diff_set_pwm_tuning"
          },
          {
            "kind": "block",
            "type": "yg_diff_set_rpm_ff"
          },
          {
            "kind": "block",
            "type": "yg_diff_set_rpm_pi"
          },
          {
            "kind": "block",
            "type": "yg_diff_set_yaw_turn"
          },
          {
            "kind": "block",
            "type": "yg_diff_load_calib"
          },
          {
            "kind": "block",
            "type": "yg_diff_save_calib"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Open-Loop 开环直驱",
        "colour": "#43a047",
        "contents": [
          {
            "kind": "block",
            "type": "yg_diff_open_drive"
          },
          {
            "kind": "block",
            "type": "yg_diff_open_move"
          },
          {
            "kind": "block",
            "type": "yg_diff_teleop_pad"
          },
          {
            "kind": "block",
            "type": "yg_diff_stop"
          }
        ]
      },
      {
        "kind": "category",
        "name": "PWM Loop PWM闭环",
        "colour": "#00897b",
        "contents": [
          {
            "kind": "block",
            "type": "yg_diff_pwm_move"
          },
          {
            "kind": "block",
            "type": "yg_diff_pwm_distance"
          },
          {
            "kind": "block",
            "type": "yg_diff_pwm_step_heading"
          },
          {
            "kind": "block",
            "type": "yg_diff_pwm_turn"
          }
        ]
      },
      {
        "kind": "category",
        "name": "RPM Loop RPM闭环",
        "colour": "#5c6bc0",
        "contents": [
          {
            "kind": "block",
            "type": "yg_diff_rpm_move"
          },
          {
            "kind": "block",
            "type": "yg_diff_rpm_distance"
          },
          {
            "kind": "block",
            "type": "yg_diff_rpm_turn"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Debug 校准与调试",
        "colour": "#ef6c00",
        "contents": [
          {
            "kind": "block",
            "type": "yg_diff_calib_ff"
          },
          {
            "kind": "block",
            "type": "yg_diff_verify_ppr"
          },
          {
            "kind": "block",
            "type": "yg_diff_test_wheel_open"
          },
          {
            "kind": "block",
            "type": "yg_diff_test_wheel_rpm"
          },
          {
            "kind": "block",
            "type": "yg_diff_get_encoder"
          },
          {
            "kind": "block",
            "type": "yg_diff_clear_encoder"
          }
        ]
      }
    ]
  }
];
  function buildNodes() {
    return nodes.map(function (n) {
      return cat(n.name, n.colour, mapContents(n.contents || []), 'blocklyTreeRow bf-cat-mod_' + "yugege-diff-v2");
    });
  }
  global.BF = global.BF || {};
  global.BF.mixlyModuleToolbox = global.BF.mixlyModuleToolbox || {};
  global.BF.mixlyModuleToolbox["yugege-diff-v2"] = buildNodes;
  global.BF.mixlyModuleBlockCount = global.BF.mixlyModuleBlockCount || {};
  global.BF.mixlyModuleBlockCount["yugege-diff-v2"] = 29;
})(window);


/**
 * 自动生成 Mixly 模块：yugege-mecanum-v2 → npm run gen:block-modules
 */
(function (global) {
  'use strict';
  var B = Blockly.Blocks;
    const SLOTS = [['左前 LF', 'LF'], ['右前 RF', 'RF'], ['左后 LR', 'LR'], ['右后 RR', 'RR']];
    const DIRS_8 = [
        ['前进', 'fwd'], ['后退', 'bwd'],
        ['左横移', 'left'], ['右横移', 'right'],
        ['左前', 'left_forward'], ['右前', 'right_forward'],
        ['左后', 'left_backward'], ['右后', 'right_backward']
    ];
    const PDIRS = [['正转+1', '1'], ['反转-1', '-1']];
    const EDIRS = [['反转-1', '-1'], ['正转+1', '1']];

    // ① 分轮引脚与 IMU 绑定
    B.yg_mecanum_init_wheel = {
        init: function () {
            this.appendDummyInput()
                .appendField('麦轮')
                .appendField(new Blockly.FieldDropdown(SLOTS), 'SLOT');
            this.appendValueInput('IN1').setCheck('Number').appendField('IN1');
            this.appendValueInput('IN2').setCheck('Number').appendField('IN2');
            this.appendDummyInput().appendField('向').appendField(new Blockly.FieldDropdown(PDIRS), 'DIR');
            this.appendValueInput('EA').setCheck('Number').appendField('EA');
            this.appendValueInput('EB').setCheck('Number').appendField('EB');
            this.appendDummyInput().appendField('编极').appendField(new Blockly.FieldDropdown(EDIRS), 'EINV');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#0288d1');
            this.setTooltip(tip(
                '显式绑定麦轮单个轮位 (LF/RF/LR/RR) 的 AT8236 PWM 引脚、正转方向与 PCNT 编码器。',
                '轮位 LF/RF/LR/RR; IN1/IN2 PWM脚; 方向(+1/-1); 编码器 EA/EB (-1表无编码器); 编极(+1/-1)。',
                'mecanum-v1.0 实车基线: LF(15,16 dir=-1 EA17 EB18), RF(4,5 dir=+1 EA6 EB7), LR(8,3 dir=-1 EA46 EB9), RR(10,11 dir=+1 EA12 EB13), 编码极性均 -1。',
                '摆放 B：4 轮全配置完成后整车才能动作；未配齐前可先用【单轮开环】逐轮试转测极性。'
            ));
        }
    };

    B.yg_mecanum_bind_imu = {
        init: function () {
            this.appendDummyInput()
                .appendField('绑定IMU')
                .appendField(new Blockly.FieldTextInput('imu'), 'IMU');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#0288d1');
            this.setTooltip(tip(
                '将公共库中已 init() 并 configure() 的 MPU6050 对象绑定到麦轮底盘。',
                'IMU 变量名（须与 yugege_base 中 MPU6050 块名称一致）。',
                'imu。',
                '启用锁航向或原地转向闭环前必拖本块；请务必把本块放在 IMU 初始化与校准之后。'
            ));
        }
    };

    B.yg_mecanum_deinit = {
        init: function () {
            this.appendDummyInput().appendField('释放麦轮硬件');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#0288d1');
            this.setTooltip(tip(
                '停机并释放麦轮底盘占用的全部 PWM/PCNT 资源及 gpio_guard 登记。',
                '无参数。',
                '无。',
                '需要重新改线初始化或在同一次会话释放底盘时使用。'
            ));
        }
    };

    // ② 标定系数与存取
    B.yg_mecanum_init_default_params = {
        init: function () {
            this.appendDummyInput().appendField('一键默认参数 [麦轮标配 v1.0]');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '一键按顺序展开注入麦轮标配实车全部 5 组参数，点亮第 2/3 层全部校验分组。',
                '无额外参数（固定写入 [麦轮标配 v1.0] 实测基线）。',
                '1) 几何(set_geometry): 轮周=154.0mm, 轮距=174.0mm, 轴距=144.5mm, 脉冲=1060.8/圈;\n' +
                '2) PWM增强(set_pwm_tuning): 起步=9.0%, 加速=35.0mm, 减速=25.0%, 航向Kp=2.0, brake;\n' +
                '3) RPM前馈(set_rpm_ff): 死区PWM=24.4, 斜率K=2.41 PWM/RPM, 上限=259.7 RPM;\n' +
                '4) RPM闭环(set_rpm_pi): Kp=1.5, Ki=13.0, 直I带=15.0/横I带=30.0 RPM, 直斜坡=280.0/横斜坡=200.0 RPM/s, 直航Kp=1.2/横航Kp=1.5;\n' +
                '5) 原地转向(set_yaw_turn): Kp=2.2, 上限=120.0 RPM, 爬行=12.0 RPM, 容差=0.5°, 稳态=150ms。',
                '等同于依次拖入下方全部参数块；如需微调某一项，在本块下方再拖入对应单个参数块即可覆盖'
            ));
        }
    };

    B.yg_mecanum_set_geometry = {
        init: function () {
            this.appendDummyInput().appendField('几何');
            this.appendValueInput('CIRC').setCheck('Number').appendField('轮周mm');
            this.appendValueInput('TRACK').setCheck('Number').appendField('轮距mm');
            this.appendValueInput('BASE').setCheck('Number').appendField('轴距mm');
            this.appendValueInput('TPR').setCheck('Number').appendField('脉冲/圈');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '配置麦轮真实机械尺寸与编码器每转一圈总脉冲数 (CPR=线数×4×减速比)。',
                '轮周长(mm); 左右轮距(mm); 前后轴距(mm); 每圈总脉冲(>0)。',
                '154mm, 174mm, 144.5mm, 1060.8 脉冲/圈 (ticks_per_mm=6.888)。',
                '第 2 层定距与第 3 层全部 RPM 控制必须先配置本块或加载包含几何参数的 JSON。'
            ));
        }
    };

    B.yg_mecanum_set_pwm_tuning = {
        init: function () {
            this.appendDummyInput().appendField('PWM增强');
            this.appendValueInput('MIN').setCheck('Number').appendField('起步%');
            this.appendValueInput('ACC').setCheck('Number').appendField('加速mm');
            this.appendValueInput('DEC').setCheck('Number').appendField('减速%');
            this.appendValueInput('HKP').setCheck('Number').appendField('锁航P');
            this.appendDummyInput().appendField('停').appendField(new Blockly.FieldDropdown([['刹车', 'brake'], ['滑行', 'coast']]), 'BRK');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '设定第 2 层 PWM 增强死区底速、定距梯形加减速剖面与 PWM 航向纠偏增益。',
                '起步底速(0~95%); 加速区(mm); 末尾线性减速占比(0~90%); 锁航P; 到站刹车/滑行。',
                '起步=9%, 加速=35mm, 减速=25%, 锁航P=2.0, 刹车。',
                '仅使用第 1 层纯开环时无需配置本块；进入第 2 层 pwm_* 前必拖。'
            ));
        }
    };

    B.yg_mecanum_set_rpm_ff = {
        init: function () {
            this.appendDummyInput().appendField('前馈');
            this.appendValueInput('DZ').setCheck('Number').appendField('死区PWM');
            this.appendValueInput('FK').setCheck('Number').appendField('斜率K');
            this.appendValueInput('MAXR').setCheck('Number').appendField('极速RPM');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '写入前馈模型 |pwm| = 死区PWM + K * |RPM|（满刻度 1000）。',
                '死区 PWM (>=0); 前馈斜率 K (PWM/RPM, >0); 参考空载最大 RPM。',
                'mecanum-v1.0 着地实测基线: 死区=24.4, K=2.41, 极速=259.7 RPM。',
                '可用【自动辨识前馈】实地测出新地面数值后填回这里固化，或保存到 JSON。'
            ));
        }
    };

    B.yg_mecanum_set_rpm_pi = {
        init: function () {
            this.appendDummyInput().appendField('RPM闭环');
            this.appendValueInput('KP').setCheck('Number').appendField('Kp');
            this.appendValueInput('KI').setCheck('Number').appendField('Ki');
            this.appendValueInput('IB_S').setCheck('Number').appendField('直I带');
            this.appendValueInput('IB_X').setCheck('Number').appendField('横I带');
            this.appendDummyInput();
            this.appendValueInput('RAMP').setCheck('Number').appendField('直斜坡');
            this.appendValueInput('SRAMP').setCheck('Number').appendField('横斜坡');
            this.appendValueInput('YKP').setCheck('Number').appendField('直航P');
            this.appendValueInput('SYKP').setCheck('Number').appendField('横航P');
            this.setInputsInline(false);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '配置 2-DOF 增量式 PI 系数与直行/横移自适应切换的积分分离带宽与斜坡。',
                'Kp/Ki; 直行i_band(RPM); 横移i_band(RPM); 直/横斜坡(RPM/s); 直/横锁航YawKp。',
                'Kp=1.5, Ki=13.0, 直I带=15, 横I带=30, 直斜坡=280, 横斜坡=200, 直航P=1.2, 横航P=1.5。',
                '横移负载重，默认自动切到 横I带=30 防止爬坡阶段积分被冻结。'
            ));
        }
    };

    B.yg_mecanum_set_yaw_turn = {
        init: function () {
            this.appendDummyInput().appendField('转向系数');
            this.appendValueInput('TKP').setCheck('Number').appendField('Kp');
            this.appendValueInput('MAXR').setCheck('Number').appendField('上限RPM');
            this.appendValueInput('MINR').setCheck('Number').appendField('爬行RPM');
            this.appendValueInput('TOL').setCheck('Number').appendField('容差°');
            this.appendValueInput('SETMS').setCheck('Number').appendField('稳停ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '配置第 3 层麦轮原地定角转向的外环 Kp、转速上下限与到位判定。',
                '转向Kp (RPM/deg); 上限RPM; 最低爬行RPM; 误差容差(°); 到位稳定保持(ms)。',
                'Kp=2.2, 上限=120 RPM, 最低=12 RPM, 容差=0.5°, 稳停=150ms。',
                '调用【RPM转向】前必须配置本块或加载完整 JSON；底层会自动限幅不顶穿 ±250°/s。'
            ));
        }
    };

    B.yg_mecanum_load_calib = {
        init: function () {
            this.appendDummyInput()
                .appendField('加载麦轮标定')
                .appendField(new Blockly.FieldTextInput('calib_mecanum.json'), 'PATH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '显式读取指定单路径标定 JSON 覆盖内存参数，并仅点亮 JSON 中已含分组的标志。',
                '板载标定文件路径。',
                'calib_mecanum.json。',
                '若 JSON 缺某一参数段，对应层仍会严格报错提示；放置于独立参数块之前即可被后续微调覆盖。'
            ));
        }
    };

    B.yg_mecanum_save_calib = {
        init: function () {
            this.appendDummyInput()
                .appendField('保存麦轮标定')
                .appendField(new Blockly.FieldTextInput('calib_mecanum.json'), 'PATH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#039be5');
            this.setTooltip(tip(
                '将当前内存中已设置的几何/PWM增强/前馈/PI/转向参数显式写入单一 JSON。',
                '目标保存路径。',
                'calib_mecanum.json。',
                '严禁双写或隐式保存，通常紧跟在【自动辨识前馈】或参数块后运行一次。'
            ));
        }
    };

    // ③ 第 1 层：纯开环
    B.yg_mecanum_open_move = {
        init: function () {
            this.appendDummyInput()
                .appendField('开环')
                .appendField(new Blockly.FieldDropdown(DIRS_8), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '第 1 层全向 8 方向开环直驱（前/后/左右横移/斜45°），绕过死区与闭环。',
                '8 方向选项; 占空比(0~100%)。',
                '前进, 50%。',
                '仅要求 4 轮引脚 init_wheel 完成；左横移为 LF-/RF+/LR+/RR-。'
            ));
        }
    };

    B.yg_mecanum_open_vector = {
        init: function () {
            this.appendDummyInput().appendField('全向矢量');
            this.appendValueInput('VY').setCheck('Number').appendField('前+%');
            this.appendValueInput('VX').setCheck('Number').appendField('右+%');
            this.appendValueInput('VW').setCheck('Number').appendField('逆转+%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '按纵向 vy、横向 vx、原地逆时针角速度 vw 三自由度逆运动学实时混合开环驱动。',
                'vy(-100~100%); vx(-100~100%); vw(-100~100%, 正为逆时针CCW)。',
                '50, 0, 0。',
                '仅需 4 轮初始化，叠加超过 100% 时自动等比例归一保方向。'
            ));
        }
    };

    B.yg_mecanum_open_spin = {
        init: function () {
            this.appendDummyInput()
                .appendField('开环原地')
                .appendField(new Blockly.FieldDropdown([['左转(逆时针)', 'left'], ['右转(顺时针)', 'right']]), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '第 1 层开环原地左转/右转，无陀螺仪依赖。',
                '方向 left/right; 占空比(0~100%)。',
                '左转, 40%。',
                '定角高精度转向请使用第 2 层【PWM转向】或第 3 层【RPM转向】。'
            ));
        }
    };

    B.yg_mecanum_teleop_pad = {
        init: function () {
            this.appendDummyInput()
                .appendField('手柄全向遥控')
                .appendField(new Blockly.FieldTextInput('pad0'), 'PAD');
            this.appendValueInput('MAXP').setCheck('Number').appendField('上限%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '把 BLE 手柄左摇杆前后/左右平移与右摇杆转向实时映射为全向底盘输出。',
                '手柄对象名; 最大占空比上限(10~100%)。',
                'pad0, 上限=60%。',
                '放在主循环高频调用，断线或摇杆回中(死区<14)时自动刹车。'
            ));
        }
    };

    B.yg_mecanum_stop = {
        init: function () {
            this.appendDummyInput()
                .appendField('麦轮停')
                .appendField(new Blockly.FieldDropdown([['立即刹车', 'True'], ['高阻滑行', 'False']]), 'BRK');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '立即停止全部已初始化麦轮电机输出。',
                '刹车(AT8236 慢衰减双高锁定) / 滑行(双低高阻)。',
                '立即刹车(True)。',
                '可在任何运动块或急停逻辑后直接调用。'
            ));
        }
    };

    // ④ 第 2 层：PWM 增强与定距
    B.yg_mecanum_pwm_move = {
        init: function () {
            this.appendDummyInput()
                .appendField('PWM')
                .appendField(new Blockly.FieldDropdown(DIRS_8), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('急停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00acc1');
            this.setTooltip(tip(
                '第 2 层死区补偿 + 单轮比例修正 + 可选锁航向定时全向移动。',
                '方向; 占空比%; 时长(ms); 锁航向; 急停键名(填 KEY5 或 NONE 禁用)。',
                '前进, 50%, 1000ms, 锁航=是, 急停=NONE。',
                '需先配置 wheels + 【PWM增强】；锁航=是还须已绑定配置 IMU。'
            ));
        }
    };

    B.yg_mecanum_pwm_distance = {
        init: function () {
            this.appendDummyInput()
                .appendField('PWM定距')
                .appendField(new Blockly.FieldDropdown(DIRS_8), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('DIST').setCheck('Number').appendField('mm');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('急停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00acc1');
            this.setTooltip(tip(
                '第 2 层编码器里程计梯形加减速定距移动并可选锁航向。',
                '8 方向; 巡航占空比%; 目标距离(mm); 锁航; 急停键名。',
                '前进, 50%, 500mm, 锁航=是, 急停=NONE。',
                '必选配置: 4轮+编码器 + 【几何】 + 【PWM增强】 (+ IMU)。'
            ));
        }
    };

    B.yg_mecanum_pwm_step_heading = {
        init: function () {
            this.appendDummyInput()
                .appendField('PWM单步锁航')
                .appendField(new Blockly.FieldDropdown(DIRS_8), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('YAW').setCheck('Number').appendField('目标°');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00acc1');
            this.setTooltip(tip(
                '在用户自定义巡检/循线主循环中单步更新陀螺仪航向保持 PWM。',
                '8 方向; 基础占空比%; 绝对目标偏航角(°)。',
                '前进, 45%, 0°。',
                '本块非阻塞立即返回，需配合循线/TOF 条件周期循环调用。'
            ));
        }
    };

    B.yg_mecanum_pwm_turn = {
        init: function () {
            this.appendDummyInput()
                .appendField('PWM转向')
                .appendField(new Blockly.FieldDropdown([['相对°', 'rel'], ['绝对°', 'abs']]), 'MODE');
            this.appendValueInput('ANG').setCheck('Number').appendField('°');
            this.appendValueInput('MAXP').setCheck('Number').appendField('上限%');
            this.appendDummyInput()
                .appendField('急停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00acc1');
            this.setTooltip(tip(
                '第 2 层基于连续展开角 P+D 阻尼的 PWM 原地定角转向，左正右负。',
                '模式 rel(增量)/abs(目标角); 角度(°); 上限(%); 急停键名。',
                '相对 +90°, 上限=35%, 急停=NONE。',
                '精度要求更高且抗负载波动请使用第 3 层【RPM转向】。'
            ));
        }
    };

    // ⑤ 第 3 层：RPM 速度闭环
    B.yg_mecanum_rpm_move = {
        init: function () {
            this.appendDummyInput()
                .appendField('RPM闭环')
                .appendField(new Blockly.FieldDropdown(DIRS_8), 'DIR');
            this.appendValueInput('RPM').setCheck('Number').appendField('RPM');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('急停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '50Hz 同步阻塞前馈+2-DOF 增量 PI 闭环定速全向运动（含软斜坡与防甩尾）。',
                '8 方向; 目标轮速(建议直行 50~150, 横移 40~120 RPM); 时长(ms); 锁航; 急停键名。',
                '前进, 140 RPM, 1500ms, 锁航=是。',
                '直行自动用 i_band_straight=15，横移/斜向自动切到 i_band_strafe=30；缺任何参数均报错。'
            ));
        }
    };

    B.yg_mecanum_rpm_distance = {
        init: function () {
            this.appendDummyInput()
                .appendField('RPM定距')
                .appendField(new Blockly.FieldDropdown(DIRS_8), 'DIR');
            this.appendValueInput('RPM').setCheck('Number').appendField('RPM');
            this.appendValueInput('DIST').setCheck('Number').appendField('mm');
            this.appendDummyInput()
                .appendField('锁航')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'LOCK')
                .appendField('急停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '第 3 层定速 RPM 闭环 + 编码器高精度定距末段缓停（直行/横移自适应带宽）。',
                '8 方向; 巡航 RPM; 目标位移(mm); 锁航; 急停键名。',
                '前进, 120 RPM, 500mm, 锁航=是。',
                '需要配置全部 wheels + 【几何】 + 【前馈】 + 【RPM闭环】 (+ IMU)。'
            ));
        }
    };

    B.yg_mecanum_rpm_turn = {
        init: function () {
            this.appendDummyInput()
                .appendField('RPM转向')
                .appendField(new Blockly.FieldDropdown([['相对°', 'rel'], ['绝对°', 'abs']]), 'MODE');
            this.appendValueInput('ANG').setCheck('Number').appendField('°');
            this.appendValueInput('MAXR').setCheck('Number').appendField('上限RPM');
            this.appendDummyInput()
                .appendField('急停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '第 3 层外环连续角 + 内环四轮独立 RPM 闭环原地转向，左正右负。',
                '相对(增量)/绝对(目标角); 角度(°); 最大转速(RPM); 急停键名。',
                '相对 +90°, 上限=120 RPM, 急停=NONE。',
                '内置 ±250°/s 陀螺仪量程保护限幅；必须先配置 【转向系数】。'
            ));
        }
    };

    // ⑥ 校准与单轮测试
    B.yg_mecanum_calib_ff = {
        init: function () {
            this.appendDummyInput()
                .appendField('辨识麦轮前馈')
                .appendField('急停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '着地执行多档正反阶跃 (15/25/35%) 测量稳态转速并 OLS 拟合前馈死区与斜率 K。',
                '急停键名(填 KEY5 或 NONE)。',
                '急停=NONE, 默认直接应用拟合结果到当前 car 内存（不自动写盘）。',
                '请在平坦地面留出至少 0.6m 前后空间；辨识完毕可接【保存麦轮标定】。'
            ));
        }
    };

    B.yg_mecanum_verify_ppr = {
        init: function () {
            this.appendDummyInput()
                .appendField('手转核验脉冲')
                .appendField(new Blockly.FieldDropdown(SLOTS), 'SLOT');
            this.appendValueInput('SEC').setCheck('Number').appendField('秒');
            this.setInputsInline(true);
            this.setOutput(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '保持电机滑行零 PWM，人工架空手转单轮整 1 圈，识别脉冲数 (937/1188/1320) 与极性。',
                '待测轮位; 采样等待窗口(秒)。',
                'LF, 10s, 返回信息 dict（含 signed_ticks / recommended_ppr / polarity_ok）。',
                '朝前进方向手转 1 圈若 polarity_ok=False，请反转该轮位 EINV 极性。'
            ));
        }
    };

    B.yg_mecanum_test_wheel_open = {
        init: function () {
            this.appendDummyInput()
                .appendField('单轮开环')
                .appendField(new Blockly.FieldDropdown(SLOTS), 'SLOT');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '仅驱动指定单个轮位开环转动（无需配齐四轮即可单轮检查接线与转向）。',
                '轮位 LF/RF/LR/RR; 占空比(-100~100%)。',
                'LF, 40%。',
                '正百分比应驱动轮子向车头前进方向滚动，否则调换 init_wheel 的 方向(+1/-1)。'
            ));
        }
    };

    B.yg_mecanum_test_wheel_rpm = {
        init: function () {
            this.appendDummyInput()
                .appendField('单轮RPM')
                .appendField(new Blockly.FieldDropdown(SLOTS), 'SLOT');
            this.appendValueInput('RPM').setCheck('Number').appendField('RPM');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '单轮独立运行 50Hz RPM 速度闭环验证编码器测速与 PI 跟踪收敛。',
                '轮位 LF/RF/LR/RR; 目标 RPM; 持续时长(ms)。',
                'LF, 100 RPM, 1500ms。',
                '需配置 几何 + 前馈 + RPM闭环，建议先架空小车验证再着地。'
            ));
        }
    };

    B.yg_mecanum_get_encoder = {
        init: function () {
            this.appendDummyInput()
                .appendField('麦轮脉冲')
                .appendField(new Blockly.FieldDropdown(SLOTS), 'SLOT');
            this.setOutput(true, 'Number');
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '读取指定轮位经方向与编码器极性修正后的硬件 PCNT 累计脉冲。',
                '轮位 LF/RF/LR/RR。',
                'LF。',
                '正转前进时读数必须为正递增。'
            ));
        }
    };

    B.yg_mecanum_clear_encoder = {
        init: function () {
            this.appendDummyInput()
                .appendField('清零脉冲')
                .appendField(new Blockly.FieldDropdown([['全部四轮', 'ALL']].concat(SLOTS)), 'SLOT');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '清零指定轮位或全部四轮硬件编码器计数值。',
                '目标 ALL / LF / RF / LR / RR。',
                '全部四轮。',
                '手动测距或切换实验阶段前清零计数。'
            ));
        }
    };

})(window);


/**
 * 自动生成 Mixly 模块代码生成：yugege-mecanum-v2
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  gen.definitions_ = gen.definitions_ || Object.create(null);
  var O = (global.Blockly && Blockly.Order) || {};
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

P.forBlock = P.forBlock || {};

    const _KW = new Set([
        'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
        'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
        'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
        'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'
    ]);

    const sanitizeId = function (raw, fallback) {
        let s = String(raw === undefined || raw === null ? '' : raw).trim().replace(/[^A-Za-z0-9_]/g, '_');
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

    const V = function (b, k, d) {
        const c = gen.valueToCode(b, k, ATOMIC);
        return c ? c : String(d === undefined ? 0 : d);
    };

    const F = function (b, k, d) {
        const v = b.getFieldValue(k);
        return (v === null || v === undefined) ? String(d === undefined ? '' : d) : v;
    };

    const stopArg = function (raw) {
        const s = String(raw || '').trim();
        if (!s || s.toUpperCase() === 'NONE' || s === '无' || s === '不急停') return 'None';
        return pyStr(s);
    };

    const ensureCar = function () {
        gen.definitions_.imp_yg_mecanum = 'from yg_mecanum.mecanum_car import MecanumCar';
        gen.definitions_.decl_yg_mecanum = "car = MecanumCar('mecanum')";
    };

    // ① 引脚与绑定
    gen.forBlock['yg_mecanum_init_wheel'] = function (block) {
        ensureCar();
        const slot = pyStr(F(block, 'SLOT', 'LF'));
        const in1 = V(block, 'IN1', 15);
        const in2 = V(block, 'IN2', 16);
        const mdir = F(block, 'DIR', '1');
        const ea = V(block, 'EA', -1);
        const eb = V(block, 'EB', -1);
        const einv = F(block, 'EINV', '-1');
        const eaExpr = '(None if int(' + ea + ') < 0 else int(' + ea + '))';
        const ebExpr = '(None if int(' + eb + ') < 0 else int(' + eb + '))';
        return 'car.init_wheel(' + slot + ', in1=' + in1 + ', in2=' + in2 +
            ', motor_dir=' + mdir + ', enc_a=' + eaExpr + ', enc_b=' + ebExpr + ', enc_invert=' + einv + ')\n';
    };

    gen.forBlock['yg_mecanum_bind_imu'] = function (block) {
        ensureCar();
        const imu = sanitizeId(F(block, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    gen.forBlock['yg_mecanum_deinit'] = function (block) {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 标定系数与存取
    gen.forBlock['yg_mecanum_init_default_params'] = function (block) {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=154.0, wheel_track_mm=174.0, wheel_base_mm=144.5, ticks_per_rev=1060.8)\n' +
            "car.set_pwm_tuning(min_run_pct=9.0, accel_mm=35.0, decel_pct=25.0, pwm_heading_kp=2.0, brake_mode='brake')\n" +
            'car.set_rpm_ff(ff_deadzone_pwm=24.4, ff_k_pwm_per_rpm=2.41, max_rpm=259.7)\n' +
            'car.set_rpm_pi(kp=1.5, ki=13.0, i_band_straight=15.0, i_band_strafe=30.0, ramp_rpm_s=280.0, strafe_ramp_rpm_s=200.0, yaw_kp=1.2, strafe_yaw_kp=1.5)\n' +
            'car.set_yaw_turn(turn_kp=2.2, max_turn_rpm=120.0, min_turn_rpm=12.0, turn_tol_deg=0.5, turn_settle_ms=150)\n';
    };

    gen.forBlock['yg_mecanum_set_geometry'] = function (block) {
        ensureCar();
        return 'car.set_geometry(wheel_circ_mm=' + V(block, 'CIRC', 154) +
            ', wheel_track_mm=' + V(block, 'TRACK', 174) +
            ', wheel_base_mm=' + V(block, 'BASE', 144.5) +
            ', ticks_per_rev=' + V(block, 'TPR', 1060.8) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_pwm_tuning'] = function (block) {
        ensureCar();
        return 'car.set_pwm_tuning(min_run_pct=' + V(block, 'MIN', 9) +
            ', accel_mm=' + V(block, 'ACC', 35) +
            ', decel_pct=' + V(block, 'DEC', 25) +
            ', pwm_heading_kp=' + V(block, 'HKP', 2.0) +
            ', brake_mode=' + pyStr(F(block, 'BRK', 'brake')) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_rpm_ff'] = function (block) {
        ensureCar();
        return 'car.set_rpm_ff(ff_deadzone_pwm=' + V(block, 'DZ', 24.4) +
            ', ff_k_pwm_per_rpm=' + V(block, 'FK', 2.41) +
            ', max_rpm=' + V(block, 'MAXR', 259.7) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_rpm_pi'] = function (block) {
        ensureCar();
        return 'car.set_rpm_pi(kp=' + V(block, 'KP', 1.5) +
            ', ki=' + V(block, 'KI', 13.0) +
            ', i_band_straight=' + V(block, 'IB_S', 15) +
            ', i_band_strafe=' + V(block, 'IB_X', 30) +
            ', ramp_rpm_s=' + V(block, 'RAMP', 280) +
            ', strafe_ramp_rpm_s=' + V(block, 'SRAMP', 200) +
            ', yaw_kp=' + V(block, 'YKP', 1.2) +
            ', strafe_yaw_kp=' + V(block, 'SYKP', 1.5) + ')\n';
    };

    gen.forBlock['yg_mecanum_set_yaw_turn'] = function (block) {
        ensureCar();
        return 'car.set_yaw_turn(turn_kp=' + V(block, 'TKP', 2.2) +
            ', max_turn_rpm=' + V(block, 'MAXR', 120) +
            ', min_turn_rpm=' + V(block, 'MINR', 12) +
            ', turn_tol_deg=' + V(block, 'TOL', 0.5) +
            ', turn_settle_ms=' + V(block, 'SETMS', 150) + ')\n';
    };

    gen.forBlock['yg_mecanum_load_calib'] = function (block) {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(block, 'PATH', 'calib_mecanum.json').trim() || 'calib_mecanum.json') + ')\n';
    };

    gen.forBlock['yg_mecanum_save_calib'] = function (block) {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(block, 'PATH', 'calib_mecanum.json').trim() || 'calib_mecanum.json') + ')\n';
    };

    // ③ 第 1 层：纯开环
    gen.forBlock['yg_mecanum_open_move'] = function (block) {
        ensureCar();
        return 'car.open_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) + ')\n';
    };

    gen.forBlock['yg_mecanum_open_vector'] = function (block) {
        ensureCar();
        return 'car.open_vector(' + V(block, 'VY', 50) + ', ' + V(block, 'VX', 0) + ', ' + V(block, 'VW', 0) + ')\n';
    };

    gen.forBlock['yg_mecanum_open_spin'] = function (block) {
        ensureCar();
        return 'car.open_spin(' + pyStr(F(block, 'DIR', 'left')) + ', ' + V(block, 'PCT', 40) + ')\n';
    };

    gen.forBlock['yg_mecanum_teleop_pad'] = function (block) {
        ensureCar();
        const pad = sanitizeId(F(block, 'PAD', 'pad0'), 'pad0');
        return 'car.teleop_pad(' + pad + ', max_pct=' + V(block, 'MAXP', 60) + ')\n';
    };

    gen.forBlock['yg_mecanum_stop'] = function (block) {
        ensureCar();
        return 'car.stop(brake=' + F(block, 'BRK', 'True') + ')\n';
    };

    // ④ 第 2 层：PWM 增强与定距
    gen.forBlock['yg_mecanum_pwm_move'] = function (block) {
        ensureCar();
        return 'car.pwm_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) +
            ', duration_ms=' + V(block, 'MS', 1000) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_pwm_distance'] = function (block) {
        ensureCar();
        return 'car.pwm_move_distance(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) +
            ', distance_mm=' + V(block, 'DIST', 500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_pwm_step_heading'] = function (block) {
        ensureCar();
        return 'car.pwm_step_heading(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 45) +
            ', target_yaw=' + V(block, 'YAW', 0) + ')\n';
    };

    gen.forBlock['yg_mecanum_pwm_turn'] = function (block) {
        ensureCar();
        return 'car.pwm_turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_pct=' + V(block, 'MAXP', 35) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ 第 3 层：RPM 闭环
    gen.forBlock['yg_mecanum_rpm_move'] = function (block) {
        ensureCar();
        return 'car.rpm_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'RPM', 140) +
            ', duration_ms=' + V(block, 'MS', 1500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_rpm_distance'] = function (block) {
        ensureCar();
        return 'car.rpm_move_distance(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'RPM', 120) +
            ', distance_mm=' + V(block, 'DIST', 500) +
            ', lock_yaw=' + F(block, 'LOCK', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_rpm_turn'] = function (block) {
        ensureCar();
        return 'car.rpm_turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_rpm=' + V(block, 'MAXR', 120) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 校准与单轮测试
    gen.forBlock['yg_mecanum_calib_ff'] = function (block) {
        ensureCar();
        return 'car.calib_rpm_ff(stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_mecanum_verify_ppr'] = function (block) {
        ensureCar();
        return ['car.verify_ppr(' + pyStr(F(block, 'SLOT', 'LF')) + ', window_ms=int(' + V(block, 'SEC', 10) + ' * 1000))', ATOMIC];
    };

    gen.forBlock['yg_mecanum_test_wheel_open'] = function (block) {
        ensureCar();
        return 'car.test_wheel_open(' + pyStr(F(block, 'SLOT', 'LF')) + ', ' + V(block, 'PCT', 40) + ')\n';
    };

    gen.forBlock['yg_mecanum_test_wheel_rpm'] = function (block) {
        ensureCar();
        return 'car.test_wheel_rpm(' + pyStr(F(block, 'SLOT', 'LF')) + ', ' + V(block, 'RPM', 100) +
            ', duration_ms=' + V(block, 'MS', 1500) + ')\n';
    };

    gen.forBlock['yg_mecanum_get_encoder'] = function (block) {
        ensureCar();
        return ['car.get_encoder(' + pyStr(F(block, 'SLOT', 'LF')) + ')', ATOMIC];
    };

    gen.forBlock['yg_mecanum_clear_encoder'] = function (block) {
        ensureCar();
        const s = F(block, 'SLOT', 'ALL');
        if (s === 'ALL') return 'car.clear_encoder()\n';
        return 'car.clear_encoder(' + pyStr(s) + ')\n';
    };
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens["yugege-mecanum-v2"] = 29;
})(window);


/**
 * 自动生成 Mixly 模块工具箱：yugege-mecanum-v2
 */
(function (global) {
  'use strict';
  function blk(type) { return { kind: 'block', type: type }; }
  function lbl(text) { return { kind: 'label', text: text }; }
  function cat(name, colour, contents, cssRow) {
    var c = { kind: 'category', name: name, colour: colour, contents: contents };
    if (cssRow) c.cssConfig = { row: cssRow };
    return c;
  }
  function mapContents(items) {
    return items.map(function (it) {
      if (it.kind === 'label') return lbl(it.text);
      if (it.kind === 'category') return cat(it.name, it.colour, mapContents(it.contents || []));
      return blk(it.type);
    });
  }
  var nodes = [
  {
    "moduleId": "yugege-mecanum-v2",
    "name": "Yugege Mecanum 麦轮全向",
    "colour": "#0288d1",
    "contents": [
      {
        "kind": "category",
        "name": "Setup 硬件初始化",
        "colour": "#0288d1",
        "contents": [
          {
            "kind": "block",
            "type": "yg_mecanum_init_wheel"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_init_wheel"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_init_wheel"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_init_wheel"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_bind_imu"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_deinit"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Params 参数与标定",
        "colour": "#039be5",
        "contents": [
          {
            "kind": "block",
            "type": "yg_mecanum_init_default_params"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_set_geometry"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_set_pwm_tuning"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_set_rpm_ff"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_set_rpm_pi"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_set_yaw_turn"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_load_calib"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_save_calib"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Open-Loop 开环直驱",
        "colour": "#26a69a",
        "contents": [
          {
            "kind": "block",
            "type": "yg_mecanum_open_move"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_open_vector"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_open_spin"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_teleop_pad"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_stop"
          }
        ]
      },
      {
        "kind": "category",
        "name": "PWM Loop PWM闭环",
        "colour": "#00acc1",
        "contents": [
          {
            "kind": "block",
            "type": "yg_mecanum_pwm_move"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_pwm_distance"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_pwm_step_heading"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_pwm_turn"
          }
        ]
      },
      {
        "kind": "category",
        "name": "RPM Loop RPM闭环",
        "colour": "#5c6bc0",
        "contents": [
          {
            "kind": "block",
            "type": "yg_mecanum_rpm_move"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_rpm_distance"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_rpm_turn"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Debug 校准与调试",
        "colour": "#ef6c00",
        "contents": [
          {
            "kind": "block",
            "type": "yg_mecanum_calib_ff"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_verify_ppr"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_test_wheel_open"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_test_wheel_rpm"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_get_encoder"
          },
          {
            "kind": "block",
            "type": "yg_mecanum_clear_encoder"
          }
        ]
      }
    ]
  }
];
  function buildNodes() {
    return nodes.map(function (n) {
      return cat(n.name, n.colour, mapContents(n.contents || []), 'blocklyTreeRow bf-cat-mod_' + "yugege-mecanum-v2");
    });
  }
  global.BF = global.BF || {};
  global.BF.mixlyModuleToolbox = global.BF.mixlyModuleToolbox || {};
  global.BF.mixlyModuleToolbox["yugege-mecanum-v2"] = buildNodes;
  global.BF.mixlyModuleBlockCount = global.BF.mixlyModuleBlockCount || {};
  global.BF.mixlyModuleBlockCount["yugege-mecanum-v2"] = 29;
})(window);


/**
 * 自动生成 Mixly 模块：yugege-maze-v2 → npm run gen:block-modules
 */
(function (global) {
  'use strict';
  var B = Blockly.Blocks;
    const SIDES = [['左履带 L', 'L'], ['右履带 R', 'R']];
    const PDIRS = [['正转+1', '1'], ['反转-1', '-1']];
    const DECAYS = [['慢衰减(11刹车)', 'slow'], ['快衰减(00滑行)', 'fast']];
    const DIRS_4 = [['前进', 'fwd'], ['后退', 'bwd'], ['左转', 'left'], ['右转', 'right']];
    const DIRS_2 = [['前进', 'fwd'], ['后退', 'bwd']];

    // ① 履带引脚与 IMU 绑定
    B.yg_maze_init_track = {
        init: function () {
            this.appendDummyInput()
                .appendField('履带')
                .appendField(new Blockly.FieldDropdown(SIDES), 'SIDE');
            this.appendValueInput('IN1').setCheck('Number').appendField('IN1');
            this.appendValueInput('IN2').setCheck('Number').appendField('IN2');
            this.appendDummyInput()
                .appendField('向')
                .appendField(new Blockly.FieldDropdown(PDIRS), 'DIR')
                .appendField('衰减')
                .appendField(new Blockly.FieldDropdown(DECAYS), 'DECAY');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00897b');
            this.setTooltip(tip(
                '显式初始化迷宫车左(L)或右(R)履带的 DRV8837 PWM 引脚、正转方向与慢/快衰减模式。',
                '履带 L/R; IN1/IN2 PWM脚; 方向(+1/-1); 衰减 slow/fast。',
                'DRV8837 实车基线: 左履带 L(IN1=5, IN2=6, dir=-1, 慢衰减); 右履带 R(IN1=16, IN2=17, dir=+1, 慢衰减)。',
                'DRV8837 慢衰减停止时触发 IN1=1, IN2=1 短路抱闸，保证迷宫急停不溜车。'
            ));
        }
    };

    B.yg_maze_bind_imu = {
        init: function () {
            this.appendDummyInput()
                .appendField('绑定IMU')
                .appendField(new Blockly.FieldTextInput('imu'), 'IMU');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00897b');
            this.setTooltip(tip(
                '将公共库中已 init() 并 configure() 的 MPU6050 对象绑定到迷宫履带车。',
                'IMU 变量名（须与 yugege_base 中 MPU6050 名称一致）。',
                'imu。',
                '迷宫车依赖 MPU6050 的连续展开角（支持 -180° 等连续跨象限角）与 Z 轴角速度防卡死监测。'
            ));
        }
    };

    B.yg_maze_deinit = {
        init: function () {
            this.appendDummyInput().appendField('释放迷宫硬件');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00897b');
            this.setTooltip(tip(
                '释放迷宫车占用的 DRV8837 PWM 与 gpio_guard 引脚登记并解绑 IMU。',
                '无参数。',
                '无。',
                '会话中重新改线或结束调试释放引脚时调用。'
            ));
        }
    };

    // ② 六组系数配置与存取
    B.yg_maze_init_default_params = {
        init: function () {
            this.appendDummyInput().appendField('一键默认参数 [DRV8837 v1.0]');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '一键按顺序展开注入 DRV8837 迷宫履带车全部 6 组实车参数，直接点亮航向/转向/防卡死/TOF全层校验。',
                '无额外参数（固定写入 [DRV8837 v1.0] 实测基线）。',
                '1) 直行补偿(set_straight_comp): 左死区=38.0%, 右死区=34.0%, 左比=1.0, 右比=0.92, 底速=60.0%, 爬坡=120.0%/s;\n' +
                '2) 航向PID(set_heading_pid): Kp=2.0, Ki=0.4, Kd=0.05, 积分限=15.0%, 总限=30.0%;\n' +
                '3) 转向补偿(set_turn_comp): 左死区=45.0%, 右死区=45.0%, 左比=1.0, 右比=0.93, 上限=68.0%, 爬坡=180.0%/s;\n' +
                '4) 转向PD(set_turn_pd): Kp=2.3, Kd=0.12, 容差=1.0°, 稳态=150ms, 超时=4500ms;\n' +
                '5) 防卡死(set_antistall_cfg): 堵转=5.0°/s, 脱困=10.0°/s, 触发=80ms, 步增=4.0%, 间隔=50ms, 上限=22.0%;\n' +
                '6) TOF前停(set_tof_stop_cfg): 停障=21mm, 减速=140mm, 巡航=60.0%, 确认=2帧, 净空=18mm, 微退=20mm/44.0%。',
                '等同于依次拖入下方全部参数块；如需微调某一项，在本块下方再拖入对应单个参数块即可覆盖'
            ));
        }
    };

    B.yg_maze_set_straight_comp = {
        init: function () {
            this.appendDummyInput().appendField('直行补偿');
            this.appendValueInput('MINL').setCheck('Number').appendField('左死区%');
            this.appendValueInput('MINR').setCheck('Number').appendField('右死区%');
            this.appendValueInput('SCLL').setCheck('Number').appendField('左比');
            this.appendValueInput('SCLR').setCheck('Number').appendField('右比');
            this.appendValueInput('BASE').setCheck('Number').appendField('底速%');
            this.appendValueInput('RAMP').setCheck('Number').appendField('爬坡');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '配置直行与倒车专用的左右履带静摩擦死区、推力比、巡航底速与加速度斜坡。',
                '左/右直行起步死区%; 左/右推力比(0.1~2.0); 默认直行底速%; 起停斜坡(%/s)。',
                '38%, 34%, 左比=1.0, 右比=0.92, 底速=60%, 爬坡=120%/s。',
                '直行与转向补偿完全解耦：直行只走直线/倒车/TOF前停，不会影响原地转弯手感。'
            ));
        }
    };

    B.yg_maze_set_heading_pid = {
        init: function () {
            this.appendDummyInput().appendField('航向PID');
            this.appendValueInput('KP').setCheck('Number').appendField('Kp');
            this.appendValueInput('KI').setCheck('Number').appendField('Ki');
            this.appendValueInput('KD').setCheck('Number').appendField('Kd');
            this.appendValueInput('ICLP').setCheck('Number').appendField('积分限');
            this.appendValueInput('MCLR').setCheck('Number').appendField('总限');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '配置迷宫直行与倒车共享的抗风车抗饱和航向 PI(D) 控制器增益。',
                '比例 Kp; 积分 Ki; 微分 Kd; 积分限幅%; 总纠偏限幅%。',
                'Kp=2.0, Ki=0.4, Kd=0.05, 积分限=15%, 总限=30%。',
                'Ki 仅在航向误差 < 20° 时累计以防大偏差积分饱和。'
            ));
        }
    };

    B.yg_maze_set_turn_comp = {
        init: function () {
            this.appendDummyInput().appendField('转向补偿');
            this.appendValueInput('MINL').setCheck('Number').appendField('左死区%');
            this.appendValueInput('MINR').setCheck('Number').appendField('右死区%');
            this.appendValueInput('SCLL').setCheck('Number').appendField('左比');
            this.appendValueInput('SCLR').setCheck('Number').appendField('右比');
            this.appendValueInput('MAXP').setCheck('Number').appendField('上限%');
            this.appendValueInput('RAMP').setCheck('Number').appendField('爬坡');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '配置履带原地转向专用的高静摩擦起步底速、左右比、最大功率上限与斜坡。',
                '左/右转向死区%; 左/右推力比; 转向功率上限%; 爬坡(%/s)。',
                '45%, 45%, 左比=1.0, 右比=0.93, 上限=68%, 爬坡=180%/s。',
                '履带横向摩擦远大于直行，转向死区通常需要比直行死区高 7~12%。'
            ));
        }
    };

    B.yg_maze_set_turn_pd = {
        init: function () {
            this.appendDummyInput().appendField('转向PD');
            this.appendValueInput('KP').setCheck('Number').appendField('Kp');
            this.appendValueInput('KD').setCheck('Number').appendField('Kd');
            this.appendValueInput('TOL').setCheck('Number').appendField('容差°');
            this.appendValueInput('SETMS').setCheck('Number').appendField('稳态ms');
            this.appendValueInput('TMO').setCheck('Number').appendField('超时ms');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '配置迷宫连续展开角原地 P+D 转向的增益、到位容差、稳态保持与超时上限。',
                '角外环 Kp; 角速度阻尼 Kd; 容差(度); 稳态保持(ms); 超时保护(ms)。',
                'Kp=2.3, Kd=0.12, 容差=1.0°, 稳态=150ms, 超时=4500ms。',
                '到位稳态触发后执行 DRV8837 11 短路抱闸，有效抑制大惯量过冲。'
            ));
        }
    };

    B.yg_maze_set_antistall = {
        init: function () {
            this.appendDummyInput().appendField('防卡死');
            this.appendValueInput('GZTH').setCheck('Number').appendField('堵°/s');
            this.appendValueInput('GZRC').setCheck('Number').appendField('脱°/s');
            this.appendValueInput('TRMS').setCheck('Number').appendField('触ms');
            this.appendValueInput('STEP').setCheck('Number').appendField('步+%');
            this.appendValueInput('INTV').setCheck('Number').appendField('隔ms');
            this.appendValueInput('MAXB').setCheck('Number').appendField('增限%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '配置迷宫地毯粗糙/履带卡死时的陀螺仪角速度监测与步进增压脱困参数。',
                '堵转阈值(°/s); 脱困清零阈值(°/s); 连续堵转触发(ms); 每次增量%; 增压间隔ms; 总增压上限%。',
                '|gz|<5°/s 持续 >80ms 每 50ms +4%(上限+22%), 一旦 |gz|>=10°/s 立即清零防冲过头。',
                '任何闭环转向都必须配置本块或加载包含 antistall 的迷宫 JSON。'
            ));
        }
    };

    B.yg_maze_set_tof_stop = {
        init: function () {
            this.appendDummyInput().appendField('TOF前停');
            this.appendValueInput('STPMM').setCheck('Number').appendField('停mm');
            this.appendValueInput('DECMM').setCheck('Number').appendField('减mm');
            this.appendValueInput('CRSP').setCheck('Number').appendField('巡%');
            this.appendValueInput('HITS').setCheck('Number').appendField('帧');
            this.appendValueInput('CLRMM').setCheck('Number').appendField('净空mm');
            this.appendValueInput('BKMM').setCheck('Number').appendField('退mm');
            this.appendValueInput('BKP').setCheck('Number').appendField('退%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '配置前方 TOF 两段线性减速距离、2cm 连续帧停障、以及转弯前净空微退阈值。',
                '停障距mm; 开始减速mm; 巡航%; 连续确认帧; 转弯最小净空mm; 微退目标mm; 微退功率%。',
                '停=21mm, 减速=140mm, 巡航=60%, 确认=2帧, 净空<18mm 微退至 >=20mm (44%)。',
                '兼顾硬件近距溢出状态码 12/14 立即急停与超量程 Clear 状态 7/15 安全巡航。'
            ));
        }
    };

    B.yg_maze_load_calib = {
        init: function () {
            this.appendDummyInput()
                .appendField('加载迷宫标定')
                .appendField(new Blockly.FieldTextInput('calib_maze.json'), 'PATH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '从板载文件显式加载迷宫 6 组标定 JSON，一键点亮直行/航向/转向/防卡死/TOF配置与极性。',
                '板载 JSON 文件名。',
                'calib_maze.json。',
                '必须先初始化左右履带后再调用；文件内容不足或损坏时将明确抛出缺失字段报错。'
            ));
        }
    };

    B.yg_maze_save_calib = {
        init: function () {
            this.appendDummyInput()
                .appendField('保存迷宫标定')
                .appendField(new Blockly.FieldTextInput('calib_maze.json'), 'PATH');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00796b');
            this.setTooltip(tip(
                '将当前内存中已设置的迷宫直行/转向/防卡死/TOF标定系数固化到板载 Flash。',
                '目标 JSON 文件名。',
                'calib_maze.json。',
                '推荐跑【死区扫频】并微调好参数后保存一次，后续跑图只需一行加载。'
            ));
        }
    };

    // ③ 第 1 层：纯开环与航向单步
    B.yg_maze_open_drive = {
        init: function () {
            this.appendDummyInput().appendField('开环双履带');
            this.appendValueInput('LPCT').setCheck('Number').appendField('左%');
            this.appendValueInput('RPCT').setCheck('Number').appendField('右%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '第 1 层原生开环直接设置左右履带占空比 (-100~100%)，完全绕过死区与左右比例补偿。',
                '左履带%; 右履带%。',
                '左=50%, 右=50%。',
                '仅需先初始化左右履带引脚即可使用。'
            ));
        }
    };

    B.yg_maze_open_move = {
        init: function () {
            this.appendDummyInput()
                .appendField('开环')
                .appendField(new Blockly.FieldDropdown(DIRS_4), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '第 1 层开环按方向推动两履带（不做陀螺仪航向纠偏）。',
                '方向 fwd/bwd/left/right; 占空比%。',
                '前进 50%。',
                '排线测转向与快速点动专用，走迷宫格请使用第 3/4/5 层闭环块。'
            ));
        }
    };

    B.yg_maze_step_heading = {
        init: function () {
            this.appendDummyInput().appendField('单步航向直行');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('YAW').setCheck('Number').appendField('角°');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '非阻塞单拍运行直行 PI(D) 航向纠偏 + 左右履带死区映射，适合自写复杂迷宫传感器融合主循环。',
                '巡航功率% (正前负倒); 目标展开角(度)。',
                '60%, 0°。',
                '需配置 直行补偿 + 航向PID + IMU；开始新一段长直行前可先调【清零航向积分】。'
            ));
        }
    };

    B.yg_maze_reset_heading_i = {
        init: function () {
            this.appendDummyInput().appendField('清零航向积分');
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '清除单步航向控制积累的积分项，防止转向或重新对正后旧误差累积带偏起步。',
                '无参数。',
                '无。',
                '每次准备用【单步航向直行】进入新直道前建议调用一次。'
            ));
        }
    };

    B.yg_maze_drive_heading_time = {
        init: function () {
            this.appendDummyInput()
                .appendField('定时航向')
                .appendField(new Blockly.FieldDropdown(DIRS_2), 'DIR');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.appendValueInput('MS').setCheck('Number').appendField('ms');
            this.appendDummyInput()
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '定时航向锁定直行/倒车，自动斜坡启停与 DRV8837 11 短路抱闸收尾。',
                '方向 fwd/bwd; 速度%; 时长ms; 急停键名(KEY5 或 NONE)。',
                '前进 60%, 1000ms, 急停=NONE。',
                '适合固定时间脱离起步区或倒车微调，按绝对/相对距离遇墙停车请用 TOF 定距块。'
            ));
        }
    };

    B.yg_maze_stop = {
        init: function () {
            this.appendDummyInput()
                .appendField('履带停车')
                .appendField(new Blockly.FieldDropdown([['11短路刹车', 'True'], ['00高阻滑行', 'False']]), 'BRK');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#26a69a');
            this.setTooltip(tip(
                '立即向 DRV8837 发送 11 抱闸（刹车）或 00 高阻态（滑行）。',
                '刹车 / 滑行。',
                '11 短路刹车。',
                '结束迷宫任务或急停后收尾使用。'
            ));
        }
    };

    // ④ 连续展开角防卡死转向与正交吸附
    B.yg_maze_turn = {
        init: function () {
            this.appendDummyInput()
                .appendField('防卡死转向')
                .appendField(new Blockly.FieldDropdown([['相对', 'rel'], ['绝对', 'abs']]), 'MODE');
            this.appendValueInput('ANG').setCheck('Number').appendField('度');
            this.appendValueInput('MAXP').setCheck('Number').appendField('上限%');
            this.appendDummyInput()
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00acc1');
            this.setTooltip(tip(
                '连续展开角 P+D 原地转向，底层彻底摆脱 ±180° 跳变，自带堵转步进增压脱困与到位 11 抱闸。',
                '相对(rel)/绝对(abs); 目标角度(度，支持 -180/-90/+90/180 等); 功率上限%; 急停键。',
                '相对, +90°, 上限=68%。',
                '必须完成 履带引脚 + 转向补偿 + 转向PD + 防卡死 + IMU 绑定；支持连续掉头 -180° 绝不抽风。'
            ));
        }
    };

    B.yg_maze_snap_cardinal = {
        init: function () {
            this.appendDummyInput().appendField('正交吸附90°');
            this.appendValueInput('MAXP').setCheck('Number').appendField('上限%');
            this.appendDummyInput()
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#00acc1');
            this.setTooltip(tip(
                '自动将当前连续展开偏航角就近吸附对准到 90° 的整数倍正交网格基准角 (0/±90/±180°)。',
                '转向功率上限%; 急停键名。',
                '上限=68%, 急停=NONE。',
                '迷宫多段穿梭后可用于消除轻微碰墙歪斜。'
            ));
        }
    };

    // ⑤ TOF 联动直行两段减速 & 净空微退
    B.yg_maze_drive_until_tof = {
        init: function () {
            this.appendDummyInput()
                .appendField('TOF前停')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'TOF');
            this.appendValueInput('PCT').setCheck('Number').appendField('巡%');
            this.appendValueInput('STPMM').setCheck('Number').appendField('停mm');
            this.appendValueInput('DECMM').setCheck('Number').appendField('减mm');
            this.appendDummyInput()
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                'TOF 前方测距联动锁航直行：大于减速区全速巡航，进入减速区线性滑降至死区附近，撞线/溢出码12·14立即抱闸。',
                '前置 TOF 对象名; 巡航%; 停障距mm; 开始减速mm; 急停键名。',
                'tof_front, 60%, 停=21mm, 减速=140mm。',
                'TOF 须在公共库先 init() (接 PCA9546 多路时填对应通道前置 TOF 变量名)。'
            ));
        }
    };

    B.yg_maze_ensure_clearance = {
        init: function () {
            this.appendDummyInput()
                .appendField('转前TOF避让')
                .appendField(new Blockly.FieldTextInput('tof_front'), 'TOF');
            this.appendValueInput('CLRMM').setCheck('Number').appendField('净空<mm');
            this.appendValueInput('BKMM').setCheck('Number').appendField('退至mm');
            this.appendValueInput('BKP').setCheck('Number').appendField('退%');
            this.appendDummyInput()
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#5c6bc0');
            this.setTooltip(tip(
                '原地转弯前安全核检：若车头过贴墙(<净空mm或溢出码12/14)，锁航微退至安全距离后抱闸，否则直接放行。',
                '前置 TOF 对象名; 触发微退净空mm; 退后目标mm; 倒退速度%; 急停键名。',
                'tof_front, <18mm 触发退至 >=20mm (速度44%)。',
                '强烈建议在每次撞壁停车后的原地转弯前紧接本块，彻底杜绝车身甩尾蹭墙卡死。'
            ));
        }
    };

    // ⑥ 死区扫频与单履带调试
    B.yg_maze_scan_deadzone = {
        init: function () {
            this.appendDummyInput()
                .appendField('死区扫频')
                .appendField(new Blockly.FieldDropdown([['直行', 'straight'], ['原地转向', 'turn']]), 'MODE');
            this.appendValueInput('START').setCheck('Number').appendField('起%');
            this.appendValueInput('STEP').setCheck('Number').appendField('步%');
            this.appendValueInput('MAXP').setCheck('Number').appendField('限%');
            this.appendDummyInput()
                .appendField('应用')
                .appendField(new Blockly.FieldDropdown([['是', 'True'], ['否', 'False']]), 'APPLY')
                .appendField('停')
                .appendField(new Blockly.FieldTextInput('NONE'), 'STOP');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '按给定起点和步长自动梯级脉冲测试当前地面静摩擦起动百分比，配合 IMU 识别刚启振临界死区。',
                '模式 straight/turn; 起始%; 步进%; 最大上限%; 是否直接应用到 car 内存; 急停键。',
                '直行, 20% 起步 每次 +5% 上限 70%, 应用=是 (不默认写盘)。',
                '先确保空地无遮挡并绑定 IMU；开启 应用=是 后可接【保存迷宫标定】写入 JSON。'
            ));
        }
    };

    B.yg_maze_test_track_open = {
        init: function () {
            this.appendDummyInput()
                .appendField('单履带开环')
                .appendField(new Blockly.FieldDropdown(SIDES), 'SIDE');
            this.appendValueInput('PCT').setCheck('Number').appendField('%');
            this.setInputsInline(true);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour('#ef6c00');
            this.setTooltip(tip(
                '仅驱动左(L)或右(R)单个履带开环转动，快速检查 DRV8837 接线顺序与正反转极性。',
                '履带 L/R; 占空比(-100~100%)。',
                '左履带 L, 40%。',
                '正百分比应让履带推动车体向前；若向后推请反转 init_track 的向(+1/-1)。'
            ));
        }
    };

})(window);


/**
 * 自动生成 Mixly 模块代码生成：yugege-maze-v2
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  gen.definitions_ = gen.definitions_ || Object.create(null);
  var O = (global.Blockly && Blockly.Order) || {};
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

P.forBlock = P.forBlock || {};

    const _KW = new Set([
        'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break',
        'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally',
        'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
        'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield'
    ]);

    const sanitizeId = function (raw, fallback) {
        let s = String(raw === undefined || raw === null ? '' : raw).trim().replace(/[^A-Za-z0-9_]/g, '_');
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

    const V = function (b, k, d) {
        const c = gen.valueToCode(b, k, ATOMIC);
        return c ? c : String(d === undefined ? 0 : d);
    };

    const F = function (b, k, d) {
        const v = b.getFieldValue(k);
        return (v === null || v === undefined) ? String(d === undefined ? '' : d) : v;
    };

    const stopArg = function (raw) {
        const s = String(raw || '').trim();
        if (!s || s.toUpperCase() === 'NONE' || s === '无' || s === '不急停') return 'None';
        return pyStr(s);
    };

    const ensureCar = function () {
        gen.definitions_.imp_yg_maze = 'from yg_maze.maze_car import MazeCar';
        gen.definitions_.decl_yg_maze = "car = MazeCar('maze')";
    };

    // ① 履带引脚与 IMU 绑定
    gen.forBlock['yg_maze_init_track'] = function (block) {
        ensureCar();
        return 'car.init_track(' + pyStr(F(block, 'SIDE', 'L')) +
            ', in1=' + V(block, 'IN1', 15) +
            ', in2=' + V(block, 'IN2', 16) +
            ', motor_dir=' + F(block, 'DIR', '1') +
            ', decay=' + pyStr(F(block, 'DECAY', 'slow')) + ')\n';
    };

    gen.forBlock['yg_maze_bind_imu'] = function (block) {
        ensureCar();
        const imu = sanitizeId(F(block, 'IMU', 'imu'), 'imu');
        return 'car.bind_imu(' + imu + ')\n';
    };

    gen.forBlock['yg_maze_deinit'] = function (block) {
        ensureCar();
        return 'car.deinit()\n';
    };

    // ② 六组系数配置与存取
    gen.forBlock['yg_maze_init_default_params'] = function (block) {
        ensureCar();
        return 'car.set_straight_comp(min_straight_l=38.0, min_straight_r=34.0, scale_straight_l=1.0, scale_straight_r=0.92, straight_base_pct=60.0, straight_ramp_pct_s=120.0)\n' +
            'car.set_heading_pid(heading_kp=2.0, heading_ki=0.4, heading_kd=0.05, heading_i_clamp=15.0, heading_max_corr=30.0)\n' +
            'car.set_turn_comp(min_turn_l=45.0, min_turn_r=45.0, scale_turn_l=1.0, scale_turn_r=0.93, turn_max_pct=68.0, turn_ramp_pct_s=180.0)\n' +
            'car.set_turn_pd(turn_kp=2.3, turn_kd=0.12, turn_tol_deg=1.0, turn_settle_ms=150, turn_timeout_ms=4500)\n' +
            'car.set_antistall_cfg(stall_gz_thresh_dps=5.0, stall_recover_gz_dps=10.0, stall_trigger_ms=80, stall_boost_step_pct=4.0, stall_boost_interval_ms=50, stall_boost_max_pct=22.0)\n' +
            'car.set_tof_stop_cfg(stop_mm=21, decel_start_mm=140, cruise_pct=60.0, consecutive_hits=2, min_clear_mm=18, backoff_target_mm=20, backoff_pct=44.0)\n';
    };

    gen.forBlock['yg_maze_set_straight_comp'] = function (block) {
        ensureCar();
        return 'car.set_straight_comp(min_straight_l=' + V(block, 'MINL', 38) +
            ', min_straight_r=' + V(block, 'MINR', 34) +
            ', scale_straight_l=' + V(block, 'SCLL', 1.0) +
            ', scale_straight_r=' + V(block, 'SCLR', 0.92) +
            ', straight_base_pct=' + V(block, 'BASE', 60) +
            ', straight_ramp_pct_s=' + V(block, 'RAMP', 120) + ')\n';
    };

    gen.forBlock['yg_maze_set_heading_pid'] = function (block) {
        ensureCar();
        return 'car.set_heading_pid(heading_kp=' + V(block, 'KP', 2.0) +
            ', heading_ki=' + V(block, 'KI', 0.4) +
            ', heading_kd=' + V(block, 'KD', 0.05) +
            ', heading_i_clamp=' + V(block, 'ICLP', 15) +
            ', heading_max_corr=' + V(block, 'MCLR', 30) + ')\n';
    };

    gen.forBlock['yg_maze_set_turn_comp'] = function (block) {
        ensureCar();
        return 'car.set_turn_comp(min_turn_l=' + V(block, 'MINL', 45) +
            ', min_turn_r=' + V(block, 'MINR', 45) +
            ', scale_turn_l=' + V(block, 'SCLL', 1.0) +
            ', scale_turn_r=' + V(block, 'SCLR', 0.93) +
            ', turn_max_pct=' + V(block, 'MAXP', 68) +
            ', turn_ramp_pct_s=' + V(block, 'RAMP', 180) + ')\n';
    };

    gen.forBlock['yg_maze_set_turn_pd'] = function (block) {
        ensureCar();
        return 'car.set_turn_pd(turn_kp=' + V(block, 'KP', 2.3) +
            ', turn_kd=' + V(block, 'KD', 0.12) +
            ', turn_tol_deg=' + V(block, 'TOL', 1.0) +
            ', turn_settle_ms=' + V(block, 'SETMS', 150) +
            ', turn_timeout_ms=' + V(block, 'TMO', 4500) + ')\n';
    };

    gen.forBlock['yg_maze_set_antistall'] = function (block) {
        ensureCar();
        return 'car.set_antistall_cfg(stall_gz_thresh_dps=' + V(block, 'GZTH', 5.0) +
            ', stall_recover_gz_dps=' + V(block, 'GZRC', 10.0) +
            ', stall_trigger_ms=' + V(block, 'TRMS', 80) +
            ', stall_boost_step_pct=' + V(block, 'STEP', 4.0) +
            ', stall_boost_interval_ms=' + V(block, 'INTV', 50) +
            ', stall_boost_max_pct=' + V(block, 'MAXB', 22.0) + ')\n';
    };

    gen.forBlock['yg_maze_set_tof_stop'] = function (block) {
        ensureCar();
        return 'car.set_tof_stop_cfg(stop_mm=' + V(block, 'STPMM', 21) +
            ', decel_start_mm=' + V(block, 'DECMM', 140) +
            ', cruise_pct=' + V(block, 'CRSP', 60) +
            ', consecutive_hits=' + V(block, 'HITS', 2) +
            ', min_clear_mm=' + V(block, 'CLRMM', 18) +
            ', backoff_target_mm=' + V(block, 'BKMM', 20) +
            ', backoff_pct=' + V(block, 'BKP', 44) + ')\n';
    };

    gen.forBlock['yg_maze_load_calib'] = function (block) {
        ensureCar();
        return 'car.load_calib(' + pyStr(F(block, 'PATH', 'calib_maze.json').trim() || 'calib_maze.json') + ')\n';
    };

    gen.forBlock['yg_maze_save_calib'] = function (block) {
        ensureCar();
        return 'car.save_calib(' + pyStr(F(block, 'PATH', 'calib_maze.json').trim() || 'calib_maze.json') + ')\n';
    };

    // ③ 第 1 层：纯开环与单步
    gen.forBlock['yg_maze_open_drive'] = function (block) {
        ensureCar();
        return 'car.open_drive(' + V(block, 'LPCT', 50) + ', ' + V(block, 'RPCT', 50) + ')\n';
    };

    gen.forBlock['yg_maze_open_move'] = function (block) {
        ensureCar();
        return 'car.open_move(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 50) + ')\n';
    };

    gen.forBlock['yg_maze_step_heading'] = function (block) {
        ensureCar();
        return 'car.step_heading(' + V(block, 'PCT', 60) + ', target_yaw=' + V(block, 'YAW', 0) + ')\n';
    };

    gen.forBlock['yg_maze_reset_heading_i'] = function (block) {
        ensureCar();
        return 'car.reset_heading_integral()\n';
    };

    gen.forBlock['yg_maze_drive_heading_time'] = function (block) {
        ensureCar();
        return 'car.drive_heading_time(' + pyStr(F(block, 'DIR', 'fwd')) + ', ' + V(block, 'PCT', 60) +
            ', duration_ms=' + V(block, 'MS', 1000) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_stop'] = function (block) {
        ensureCar();
        return 'car.stop(brake=' + F(block, 'BRK', 'True') + ')\n';
    };

    // ④ 连续展开角防卡死转向
    gen.forBlock['yg_maze_turn'] = function (block) {
        ensureCar();
        return 'car.turn(' + pyStr(F(block, 'MODE', 'rel')) + ', ' + V(block, 'ANG', 90) +
            ', max_pct=' + V(block, 'MAXP', 68) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_snap_cardinal'] = function (block) {
        ensureCar();
        return 'car.snap_cardinal(max_pct=' + V(block, 'MAXP', 68) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑤ TOF 减速前停与避让
    gen.forBlock['yg_maze_drive_until_tof'] = function (block) {
        ensureCar();
        const tof = sanitizeId(F(block, 'TOF', 'tof_front'), 'tof_front');
        return 'car.drive_until_tof(' + tof +
            ', pct=' + V(block, 'PCT', 60) +
            ', stop_mm=' + V(block, 'STPMM', 21) +
            ', decel_start_mm=' + V(block, 'DECMM', 140) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_ensure_clearance'] = function (block) {
        ensureCar();
        const tof = sanitizeId(F(block, 'TOF', 'tof_front'), 'tof_front');
        return 'car.ensure_turn_clearance(' + tof +
            ', min_clear_mm=' + V(block, 'CLRMM', 18) +
            ', backoff_target_mm=' + V(block, 'BKMM', 20) +
            ', backoff_pct=' + V(block, 'BKP', 44) +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    // ⑥ 死区扫频与单履带测试
    gen.forBlock['yg_maze_scan_deadzone'] = function (block) {
        ensureCar();
        return 'car.scan_deadzone(mode=' + pyStr(F(block, 'MODE', 'straight')) +
            ', start_pct=' + V(block, 'START', 20) +
            ', step_pct=' + V(block, 'STEP', 5) +
            ', max_pct=' + V(block, 'MAXP', 70) +
            ', apply_config=' + F(block, 'APPLY', 'True') +
            ', stop_key=' + stopArg(F(block, 'STOP', 'NONE')) + ')\n';
    };

    gen.forBlock['yg_maze_test_track_open'] = function (block) {
        ensureCar();
        return 'car.test_track_open(' + pyStr(F(block, 'SIDE', 'L')) + ', ' + V(block, 'PCT', 40) + ')\n';
    };
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens["yugege-maze-v2"] = 24;
})(window);


/**
 * 自动生成 Mixly 模块工具箱：yugege-maze-v2
 */
(function (global) {
  'use strict';
  function blk(type) { return { kind: 'block', type: type }; }
  function lbl(text) { return { kind: 'label', text: text }; }
  function cat(name, colour, contents, cssRow) {
    var c = { kind: 'category', name: name, colour: colour, contents: contents };
    if (cssRow) c.cssConfig = { row: cssRow };
    return c;
  }
  function mapContents(items) {
    return items.map(function (it) {
      if (it.kind === 'label') return lbl(it.text);
      if (it.kind === 'category') return cat(it.name, it.colour, mapContents(it.contents || []));
      return blk(it.type);
    });
  }
  var nodes = [
  {
    "moduleId": "yugege-maze-v2",
    "name": "Yugege Maze 迷宫导航",
    "colour": "#00897b",
    "contents": [
      {
        "kind": "category",
        "name": "Setup 硬件初始化",
        "colour": "#00897b",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_init_track"
          },
          {
            "kind": "block",
            "type": "yg_maze_init_track"
          },
          {
            "kind": "block",
            "type": "yg_maze_bind_imu"
          },
          {
            "kind": "block",
            "type": "yg_maze_deinit"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Params 参数与标定",
        "colour": "#00796b",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_init_default_params"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_straight_comp"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_heading_pid"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_turn_comp"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_turn_pd"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_antistall"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_tof_stop"
          },
          {
            "kind": "block",
            "type": "yg_maze_load_calib"
          },
          {
            "kind": "block",
            "type": "yg_maze_save_calib"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Open-Loop 开环直驱",
        "colour": "#26a69a",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_open_drive"
          },
          {
            "kind": "block",
            "type": "yg_maze_open_move"
          },
          {
            "kind": "block",
            "type": "yg_maze_stop"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Yaw Loop 航向闭环",
        "colour": "#00acc1",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_drive_heading_time"
          },
          {
            "kind": "block",
            "type": "yg_maze_turn"
          },
          {
            "kind": "block",
            "type": "yg_maze_snap_cardinal"
          },
          {
            "kind": "block",
            "type": "yg_maze_step_heading"
          },
          {
            "kind": "block",
            "type": "yg_maze_reset_heading_i"
          }
        ]
      },
      {
        "kind": "category",
        "name": "TOF Nav 测距联动",
        "colour": "#5c6bc0",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_drive_until_tof"
          },
          {
            "kind": "block",
            "type": "yg_maze_ensure_clearance"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Debug 校准与调试",
        "colour": "#ef6c00",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_scan_deadzone"
          },
          {
            "kind": "block",
            "type": "yg_maze_test_track_open"
          }
        ]
      }
    ]
  }
];
  function buildNodes() {
    return nodes.map(function (n) {
      return cat(n.name, n.colour, mapContents(n.contents || []), 'blocklyTreeRow bf-cat-mod_' + "yugege-maze-v2");
    });
  }
  global.BF = global.BF || {};
  global.BF.mixlyModuleToolbox = global.BF.mixlyModuleToolbox || {};
  global.BF.mixlyModuleToolbox["yugege-maze-v2"] = buildNodes;
  global.BF.mixlyModuleBlockCount = global.BF.mixlyModuleBlockCount || {};
  global.BF.mixlyModuleBlockCount["yugege-maze-v2"] = 24;
})(window);

