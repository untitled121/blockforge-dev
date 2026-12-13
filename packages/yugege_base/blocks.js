(() => {
    'use strict';


    const tip = function (fn, param, def, note) {
        return '【功能】' + fn + '\n【参数】' + param + '\n【默认】' + def + '\n【提示】' + note;
    };

    const B = Blockly.Blocks;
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
})();
