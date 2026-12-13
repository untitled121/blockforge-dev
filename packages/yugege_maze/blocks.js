(() => {
    'use strict';


    const tip = function (fn, param, def, note) {
        return '【功能】' + fn + '\n【参数】' + param + '\n【默认】' + def + '\n【提示】' + note;
    };

    const B = Blockly.Blocks;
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
})();
