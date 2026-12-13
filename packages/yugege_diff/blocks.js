(() => {
    'use strict';


    const tip = function (fn, param, def, note) {
        return '【功能】' + fn + '\n【参数】' + param + '\n【默认】' + def + '\n【提示】' + note;
    };

    const B = Blockly.Blocks;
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
})();
