(() => {
    'use strict';


    const tip = function (fn, param, def, note) {
        return '【功能】' + fn + '\n【参数】' + param + '\n【默认】' + def + '\n【提示】' + note;
    };

    const B = Blockly.Blocks;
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
})();
