/**
 * 自动生成：block-sdk.config.json → npm run gen:ai-manifest
 */
(function (global) {
  'use strict';
  var DATA = {
  "schemaVersion": 1,
  "kind": "driver",
  "generatedFrom": "blocks/block-sdk.config.json",
  "sdk": {
    "version": "2.2.0",
    "firmwareProfile": "car-motor-v1",
    "python": {
      "importFrom": "yugege_robot",
      "importClass": "YugegeRobot",
      "instance": "robot = YugegeRobot()"
    },
    "notes": "【驱动类 API】库在固件内；本 config 描述积木与 robot 公开 API，驱动能力后续均落为 bf_car_* 积木。"
  },
  "capabilities": [
    {
      "id": "onboard_rgb",
      "title": "板载状态 RGB（单颗）",
      "python": "robot.set_preset / robot.set_rgb_color",
      "blockTypes": [
        "bf_car_rgb_preset",
        "bf_car_set_rgb_color",
        "bf_car_rgb_celebrate"
      ],
      "requiresInit": false,
      "note": "不是外接灯环；亮灯勿用 bf_car_init"
    },
    {
      "id": "ring_ws2812",
      "title": "外接 WS2812 圆环",
      "python": "robot.init_ring 后 ring_*",
      "blockTypes": [
        "bf_car_ring_init",
        "bf_car_ring_fill_preset",
        "bf_car_ring_fill_rgb"
      ],
      "requiresInit": false,
      "note": "须 init_ring；与 set_preset 不同"
    },
    {
      "id": "chassis",
      "title": "底盘 / 电机 / 麦轮等",
      "python": "robot.init 后各底盘块",
      "blockTypes": [
        "bf_car_init",
        "bf_car_mecanum_vector",
        "bf_car_mecanum_all_stop"
      ],
      "requiresInit": true,
      "note": "需要 bf_car_setup 内 bf_car_init"
    }
  ],
  "categories": [
    {
      "id": "01-system",
      "name": "01 · 系统与板载",
      "colour": "#4a90e2"
    },
    {
      "id": "02-diff",
      "name": "02 · 双轮差速",
      "colour": "#4caf50"
    },
    {
      "id": "03-skid",
      "name": "03 · 四轮滑移",
      "colour": "#ff9800"
    },
    {
      "id": "04-mecanum",
      "name": "04 · 麦轮全向",
      "colour": "#00bcd4"
    },
    {
      "id": "05-maze",
      "name": "05 · 迷宫 DRV8837",
      "colour": "#00897b"
    },
    {
      "id": "06-imu",
      "name": "06 · 陀螺仪姿态",
      "colour": "#9c27b0"
    },
    {
      "id": "07-color",
      "name": "07 · 颜色识别",
      "colour": "#e91e63"
    },
    {
      "id": "08-radio",
      "name": "08 · 无线遥控",
      "colour": "#2196f3"
    },
    {
      "id": "09-motor",
      "name": "09 · 电机执行",
      "colour": "#607d8b"
    },
    {
      "id": "10-oled",
      "name": "10 · OLED 界面",
      "colour": "#009688"
    },
    {
      "id": "11-tof",
      "name": "11 · TOF 测距",
      "colour": "#ff5722"
    },
    {
      "id": "12-ring",
      "name": "12 · RGB 灯环",
      "colour": "#ec407a"
    }
  ],
  "blocks": [
    {
      "type": "bf_car_all_stop_open",
      "api": "robot.allStop(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "停止全部电机动力",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_any_key_pressed",
      "api": "robot.any_key_pressed(...)",
      "role": "value",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "任意板载按键被按下?",
      "tooltip": "检测是否有任意板载按键被按下 (常用于急停保护)",
      "agentNote": ""
    },
    {
      "type": "bf_car_ble_stick_analog",
      "api": "(stmt)",
      "role": "value",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "读取手柄摇杆",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ble_stick_button",
      "api": "(stmt)",
      "role": "value",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "手柄按键",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ble_stick_connect_by_buttons",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "蓝牙手柄 按键组合广播配对连接",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ble_stick_init",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "初始化连接蓝牙手柄 MAC",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ble_stick_is_connected",
      "api": "(stmt)",
      "role": "value",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "蓝牙手柄是否已连接?",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_calib_color_json",
      "api": "robot.setColorWhiteBalance(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "JSON配置 颜色白平衡 (color_calib.json)",
      "tooltip": "手动设置并可选保存 TCS34725 白平衡增益文件 color_calib.json",
      "agentNote": ""
    },
    {
      "type": "bf_car_calib_diff_json",
      "api": "robot.configure_diff_calib(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "JSON配置 双轮标定 (calib_diff.json)",
      "tooltip": "填写并可选保存双轮差速标定文件 calib_diff.json 的核心参数",
      "agentNote": ""
    },
    {
      "type": "bf_car_calib_gyro_calc",
      "api": "robot.calibrateGyroScaleFromAngle(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "调试校准 按实测角度换算陀螺仪系数 目标角(°)",
      "tooltip": "根据实际物理转角与陀螺仪实测角计算 6 位标度系数并直接保存到所选车型的 JSON 标定文件",
      "agentNote": ""
    },
    {
      "type": "bf_car_calib_gyro_interactive",
      "api": "robot.calibrateGyroScaleInteractive(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "调试校准 交互式陀螺仪校准 · 绑定小车/驱动轮",
      "tooltip": "可单独拖出直接转轮校准：绑定车型/驱动轮后自动匹配轮位、I2C 与确认取消按键，按迷宫 OLS 6位小数拟合并累计存档到 *_gyro_runs.json",
      "agentNote": ""
    },
    {
      "type": "bf_car_calib_maze_json",
      "api": "robot.configure_maze_calib(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "JSON配置 DRV8837迷宫板 (maze_calib.json)",
      "tooltip": "填写并可选保存迷宫小车扩展板标定文件 maze_calib.json",
      "agentNote": ""
    },
    {
      "type": "bf_car_calib_mecanum_json",
      "api": "robot.configure_mecanum_calib(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "JSON配置 麦轮标定 (calib.json)",
      "tooltip": "填写并可选保存四轮麦轮标定文件 calib.json 的核心物理参数",
      "agentNote": ""
    },
    {
      "type": "bf_car_calib_skid_json",
      "api": "robot.configure_skid_calib(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "JSON配置 四驱普通标定 (calib_skid.json)",
      "tooltip": "填写并可选保存四轮普通驱动独立标定文件 calib_skid.json",
      "agentNote": ""
    },
    {
      "type": "bf_car_calibrate_color_white",
      "api": "robot.calibrate_color_white(...)",
      "role": "statement",
      "categoryId": "07-color",
      "categoryName": "07 · 颜色识别",
      "label": "启动白平衡校准 (请将探头正对白纸)",
      "tooltip": "对白纸进行采样校正，自动计算增益并保存到配置文件",
      "agentNote": ""
    },
    {
      "type": "bf_car_calibrate_mpu6050",
      "api": "robot.calibrateMPU6050(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "校准 MPU6050 陀螺仪零偏 (请保持小车静止)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_clear_encoder_count",
      "api": "robot.clearEncoderCount(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "清零电机",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_clear_oled_user_action",
      "api": "robot.clear_oled_user_action(...)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "清除 OLED 界面任务触发标志",
      "tooltip": "执行完任务后清除触发标志，等待下一次点击",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_2wd_dirs",
      "api": "robot.configDiffMotorDirs(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "双轮正反 左轮电机",
      "tooltip": "一键配置双轮左右电机的旋转方向与编码器计数正反方向",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_4wd_dirs",
      "api": "robot.configAllMotorDirs(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "四轮正反 M1轮",
      "tooltip": "批量设置四路电机 M1~M4 的轮子正反转与各路编码器计数正反",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_4wd_wiring",
      "api": "robot.config4wdWiring(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "四轮轮位 左前LF",
      "tooltip": "自定义四轮麦轮/四驱普通底盘四个轮位实际连接的电机口 M1~M4",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_chassis_geometry",
      "api": "robot.configChassisGeometry(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "底盘几何 匹配车型",
      "tooltip": "为双轮/四轮/麦轮底盘统一设置轮子周长、左右轮间距、前后轴距及编码器每圈脉冲数",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_diff_wiring",
      "api": "robot.configDiffWiring(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "双轮轮位 左轮接",
      "tooltip": "设置 AT8236 双轮差速底盘左右轮对应的电机端口 (最新实车默认左=M2, 右=M1)",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_drv8837_pins",
      "api": "robot.configDrv8837Pins(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "DRV8837 接线",
      "tooltip": "设置迷宫扩展板 DRV8837 左右轮 PWM 引脚、正反转及慢/快衰减模式",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_keys",
      "api": "robot.configKeys(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "⌨ 配置按键方案",
      "tooltip": "迷宫车切换为 5 按键 (IO35/36/37/38/39)，四驱寻迹底盘保持 3 按键 (不占用 IO38/39)",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_motor_pins",
      "api": "robot.config_motor_pins(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "配置单路接线",
      "tooltip": "自定义指定电机的 PWM 引脚、PCNT 编码器引脚以及电机/编码器正反方向",
      "agentNote": ""
    },
    {
      "type": "bf_car_config_oled_keys",
      "api": "robot.config_oled_keys(...)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "配置 OLED 外部按键引脚",
      "tooltip": "自定义连接到 ESP32-S3 的三个实体按键 GPIO 及其按下有效电平",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_drive",
      "api": "robot.diffDrive(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮差速转弯 左轮速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_drive_heading",
      "api": "robot.drive_heading(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮锁定航向直行 速度(%)",
      "tooltip": "单步航向闭环纠偏直行（适合主循环迷宫/巡航调用，同时适配 AT8236 与 DRV8837）",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_spin",
      "api": "robot.diffSpin(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮原地自转 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_spin_continuous",
      "api": "robot.diffSpinContinuous(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮持续自转 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_stop",
      "api": "robot.diffStop(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮停止行驶",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_stop_mode",
      "api": "robot.setStopMode(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "设置双轮停止模式为",
      "tooltip": "同时适配 AT8236 与 DRV8837：设置停止时是抱闸刹车还是高阻滑行",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_straight",
      "api": "robot.diffStraight(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮直行 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_straight_dist",
      "api": "robot.diffStraightDistance(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮定距行驶 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_diff_turn_to",
      "api": "robot.turn_to(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮闭环转向到绝对角度(°)",
      "tooltip": "通过 MPU6050 闭环旋转到指定绝对航向角度并刹车定位",
      "agentNote": ""
    },
    {
      "type": "bf_car_drive_straight_heading",
      "api": "robot.drive_straight_heading(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "锁定当前航向直线巡航",
      "tooltip": "陀螺仪航向死锁抗偏直线巡航",
      "agentNote": ""
    },
    {
      "type": "bf_car_emergency_stop",
      "api": "robot.emergency_stop(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "底盘紧急制动 (立即断电抱闸)",
      "tooltip": "立即切断所有电机动力并强行刹车，不经过平滑缓停",
      "agentNote": ""
    },
    {
      "type": "bf_car_enable_battery_guard",
      "api": "robot.enable_battery_guard(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "启动低电量自动报警守护",
      "tooltip": "当电池电压低于设定阈值时自动声光报警并切断动力，防止锂电池过放损坏",
      "agentNote": ""
    },
    {
      "type": "bf_car_espnow_available",
      "api": "robot.espnowAvailable(...)",
      "role": "value",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "ESP-NOW 是否收到新数据?",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_espnow_broadcast_master_init",
      "api": "robot.espnowInitBroadcastMaster(...)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "ESP-NOW 广播主机初始化 通道",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_espnow_broadcast_send",
      "api": "robot.espnowSendBroadcast(...)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "ESP-NOW 广播发送数据",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_espnow_broadcast_slave_init",
      "api": "robot.espnowInitBroadcastSlave(...)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "ESP-NOW 广播从机初始化 通道",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_espnow_init",
      "api": "robot.espnowInit(...)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "ESP-NOW 点对点初始化 配对MAC",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_espnow_read",
      "api": "robot.espnowGetReceivedData(...)",
      "role": "value",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "ESP-NOW 读取收到的字符串数据",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_espnow_send_string",
      "api": "robot.espnowSend(...)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "ESP-NOW 发送数据",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_create_mutex",
      "api": "robot.mutexCreate(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 创建互斥锁",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_create_task",
      "api": "(multi-line setup)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 创建任务",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_create_timer",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 创建定时器",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_delay",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 任务延时(ms)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_delete_task",
      "api": "robot.taskStopCurrent(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 删除当前任务",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_get_tick",
      "api": "(stmt)",
      "role": "value",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 获取系统滴嗒 (ms)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_give_mutex",
      "api": "robot.mutexGive(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 释放互斥锁",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_take_mutex",
      "api": "robot.mutexTake(...)",
      "role": "value",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 获取互斥锁",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_freertos_timer_control",
      "api": "robot.timerControl(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "FreeRTOS 定时器",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_battery_voltage",
      "api": "robot.getBatteryVoltage(...)",
      "role": "value",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "读取电源动力电池电压 (V)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_color_name",
      "api": "robot.get_color_name(...)",
      "role": "value",
      "categoryId": "07-color",
      "categoryName": "07 · 颜色识别",
      "label": "获取当前识别颜色名称 (语言:",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_color_param",
      "api": "robot.get_color_param(...)",
      "role": "value",
      "categoryId": "07-color",
      "categoryName": "07 · 颜色识别",
      "label": "获取颜色参数",
      "tooltip": "读取色彩空间的各物理分量数值",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_encoder_count",
      "api": "robot.getEncoderCount(...)",
      "role": "value",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "获取电机",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_gyro_scale",
      "api": "robot.getGyroScaleFactor(...)",
      "role": "value",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "获取当前陀螺仪比例系数",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_mpu6050_data",
      "api": "(stmt)",
      "role": "value",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "读取姿态数据",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_mpu6050_yaw",
      "api": "robot.get_mpu6050_yaw(...)",
      "role": "value",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "读取航向偏航角 (Yaw Z)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_oled_color_target",
      "api": "robot.get_oled_color_target(...)",
      "role": "value",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "读取 OLED 界面设定的目标识别颜色",
      "tooltip": "获取用户在 OLED 屏幕 COLOR 菜单中设定的目标颜色 (RED/GREEN/BLUE...)",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_oled_drive_param",
      "api": "robot.get_oled_drive_mode(...)",
      "role": "value",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "读取 OLED 行驶设置",
      "tooltip": "获取用户在 OLED 屏幕 DRIVE 菜单中选定的行驶参数",
      "agentNote": ""
    },
    {
      "type": "bf_car_get_oled_user_action",
      "api": "robot.get_oled_user_action(...)",
      "role": "value",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "获取 OLED 界面当前触发的任务名称",
      "tooltip": "返回当前被点击的任务名称，若未触发则为空字符串",
      "agentNote": ""
    },
    {
      "type": "bf_car_init",
      "api": "robot.init(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "主初始化 车型",
      "tooltip": "主初始化：选择车型、电机驱动芯片 (AT8236/DRV8837) 与 I2C 引脚，自动匹配并载入对应标定参数",
      "agentNote": "仅电机/麦轮/传感器场景；板载 RGB 或仅亮灯禁止使用（会卡 IMU 初始化）"
    },
    {
      "type": "bf_car_init_chassis",
      "api": "robot.configChassisGeometry(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮底盘几何配置",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_init_color_sensor",
      "api": "robot.initColorSensor(...)",
      "role": "statement",
      "categoryId": "07-color",
      "categoryName": "07 · 颜色识别",
      "label": "初始化颜色传感器 (TCS34725)",
      "tooltip": "初始化 TCS34725 颜色传感器，自动载入白平衡校准文件",
      "agentNote": ""
    },
    {
      "type": "bf_car_init_motor",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "配置电机参数",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_init_mpu6050",
      "api": "robot.initMPU6050(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "初始化 MPU6050 陀螺仪",
      "tooltip": "初始化六轴姿态传感器 MPU6050 并指定 I2C 总线与引脚",
      "agentNote": ""
    },
    {
      "type": "bf_car_init_oled",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "初始化 启动 OLED 动态 UI 系统",
      "tooltip": "启动 SSD1306 (128x64) 动态 UI 引擎（后台多线程运行），支持 6 大核心功能卡片与外部三按键",
      "agentNote": ""
    },
    {
      "type": "bf_car_install_drivers",
      "api": "(multi-line setup)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "首次使用一键固化全部底层驱动到开发板",
      "tooltip": "新板子或重刷固件后使用：自动将全部 15 个驱动库写入板载 Flash，终身免重复传输",
      "agentNote": ""
    },
    {
      "type": "bf_car_is_car_tilted",
      "api": "robot.is_car_tilted(...)",
      "role": "value",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "车身是否发生倾倒翻车? (倾角>45°)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_is_color",
      "api": "robot.is_color(...)",
      "role": "value",
      "categoryId": "07-color",
      "categoryName": "07 · 颜色识别",
      "label": "识别到颜色是",
      "tooltip": "检测当前传感器探测到的颜色是否匹配指定色彩",
      "agentNote": ""
    },
    {
      "type": "bf_car_is_oled_user_action",
      "api": "robot.is_oled_user_action(...)",
      "role": "value",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "OLED 界面是否触发用户任务",
      "tooltip": "判断学生是否在 OLED 的 USER 菜单中点击执行了该项任务",
      "agentNote": ""
    },
    {
      "type": "bf_car_key_is_event",
      "api": "robot.key_poll_event(...)",
      "role": "value",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "板载按键",
      "tooltip": "检测指定按键 (KEY1~KEY5) 是否发生了单击、双击或长按状态机事件",
      "agentNote": ""
    },
    {
      "type": "bf_car_key_pressed",
      "api": "robot.key_is_pressed(...)",
      "role": "value",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "板载按键",
      "tooltip": "检测指定按键 (KEY1~KEY5 = IO35~39) 当前是否处于按下电平",
      "agentNote": ""
    },
    {
      "type": "bf_car_load_calib_file",
      "api": "robot.load_calibration(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "加载标定 JSON 文件",
      "tooltip": "从板载 Flash 读取指定 JSON 标定文件并立即应用到当前底盘",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_approach_wall",
      "api": "robot.maze_approach_wall(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫 TOF 闭环对中停靠 距前墙",
      "tooltip": "两段式 TOF 慢速前后微调，稳稳停在格子正中 (如 180mm 格配 TOF=55mm)，按 KEY5 可急停",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_calib_gyro",
      "api": "robot.maze_calibrate_gyro(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 静止校准陀螺仪并归零",
      "tooltip": "保持迷宫小车静止约 0.5 秒校准陀螺仪零偏，并将航向重置为 0°",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_drive",
      "api": "robot.maze_drive(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 差速 左轮(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_drive_heading",
      "api": "robot.maze_drive_heading(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 单步航向锁直行 速度(%)",
      "tooltip": "放进循环里高频调用的单步航向锁直行纠偏 (默认 Kp=1.5, 最大纠偏=25%)",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_get_yaw",
      "api": "robot.maze_get_yaw(...)",
      "role": "value",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 读取航向角 (度, 逆时针+)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_init",
      "api": "(multi-line setup)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "初始化迷宫双轮 (DRV8837)",
      "tooltip": "专用初始化 DRV8837 迷宫双轮底盘 + MPU6050 (默认 SCL=1, SDA=2) + KEY1~5 (IO35~39)",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_key_pressed",
      "api": "robot.key_is_pressed(...)",
      "role": "value",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫按键",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_move",
      "api": "robot.maze_move(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_read_tof_stable",
      "api": "robot.maze_read_tof_stable(...)",
      "role": "value",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫 TOF 静止多帧中值测距(mm) 采样",
      "tooltip": "连续采样取中值滤波，超出量程/无遮挡时安全返回 999 (表示通道畅通)",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_reset_yaw",
      "api": "robot.maze_reset_yaw(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 重置航向角为",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_snap_cardinal",
      "api": "robot.maze_snap_cardinal(...)",
      "role": "value",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "对齐正交主方向(0/90/180/-90°)",
      "tooltip": "将偏航角吸附到最接近的迷宫正交方向 (0° / 90° / 180° / -90°)，抑制累计跑偏",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_stop",
      "api": "robot.maze_stop(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 停止方式",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_turn_by",
      "api": "robot.maze_turn_by(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 相对转向",
      "tooltip": "在当前航向基础上相对转向指定角度，带静摩擦踢出与 11 H桥刹车",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_turn_strict",
      "api": "robot.maze_turn_strict(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 严格转向到",
      "tooltip": "先按设定容差转向，若偶发未完全收敛则自动放宽至 >=1.0° 补调一次",
      "agentNote": ""
    },
    {
      "type": "bf_car_maze_turn_to",
      "api": "robot.maze_turn_to(...)",
      "role": "statement",
      "categoryId": "05-maze",
      "categoryName": "05 · 迷宫 DRV8837",
      "label": "迷宫双轮 转至绝对角度",
      "tooltip": "迷宫 PD 减速 + 防静摩擦卡死踢出 + 动态大角度超时 + 11 H桥刹车转至绝对角 (逆时针+, 顺时针-)",
      "agentNote": ""
    },
    {
      "type": "bf_car_mecanum_all_stop",
      "api": "robot.mecanumAllStop(...)",
      "role": "statement",
      "categoryId": "04-mecanum",
      "categoryName": "04 · 麦轮全向",
      "label": "麦轮全部停止",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_mecanum_move",
      "api": "robot.mecanumMove(...)",
      "role": "statement",
      "categoryId": "04-mecanum",
      "categoryName": "04 · 麦轮全向",
      "label": "麦轮平移 方向",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_mecanum_move_dist",
      "api": "robot.mecanumMoveDistance(...)",
      "role": "statement",
      "categoryId": "04-mecanum",
      "categoryName": "04 · 麦轮全向",
      "label": "麦轮全向定距 方向",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_mecanum_set_accel",
      "api": "robot.setMecanumAccel(...)",
      "role": "statement",
      "categoryId": "04-mecanum",
      "categoryName": "04 · 麦轮全向",
      "label": "设置麦轮平稳加速度",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_mecanum_spin",
      "api": "robot.mecanumSpin(...)",
      "role": "statement",
      "categoryId": "04-mecanum",
      "categoryName": "04 · 麦轮全向",
      "label": "麦轮原地自转 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_mecanum_spin_continuous",
      "api": "robot.mecanumSpinContinuous(...)",
      "role": "statement",
      "categoryId": "04-mecanum",
      "categoryName": "04 · 麦轮全向",
      "label": "麦轮持续自转 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_mecanum_vector",
      "api": "robot.mecanumVectorMove(...)",
      "role": "statement",
      "categoryId": "04-mecanum",
      "categoryName": "04 · 麦轮全向",
      "label": "麦轮全向矢量运动 前后(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_motor_run_dist_open",
      "api": "robot.motorRunDistance(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "电机",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_motor_run_open",
      "api": "robot.motorRunPct(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "电机",
      "tooltip": "控制单个电机按百分比动力运转 (-100% ~ 100%)，支持外接机械臂或风扇",
      "agentNote": ""
    },
    {
      "type": "bf_car_motor_run_pid",
      "api": "robot.motorRunSpeedPID(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "电机",
      "tooltip": "后台 100Hz 编码器 PID 闭环恒速运转",
      "agentNote": ""
    },
    {
      "type": "bf_car_motor_stop_open",
      "api": "robot.motorStop(...)",
      "role": "statement",
      "categoryId": "09-motor",
      "categoryName": "09 · 电机执行",
      "label": "停止电机",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_oled_key",
      "api": "robot.oled_key(...)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "OLED 软件注入按键",
      "tooltip": "通过代码、摇杆、蓝牙或无线消息模拟 OLED 屏幕按键输入",
      "agentNote": ""
    },
    {
      "type": "bf_car_oled_rezero_yaw",
      "api": "robot.oled_rezero_yaw(...)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "OLED 偏航角零点重置 (以当前航向为0°)",
      "tooltip": "将当前 MPU6050 角度记录为起点零点，屏幕 YAW 显示为 +0.0°",
      "agentNote": ""
    },
    {
      "type": "bf_car_play_preset_tone",
      "api": "robot.play_preset_tone(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "蜂鸣器 播放提示音",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_play_tone",
      "api": "robot.playTone(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "蜂鸣器 自定义发声",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_reset_yaw",
      "api": "robot.resetYaw(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "重置航向偏航角 (Yaw) 为",
      "tooltip": "将当前车头朝向设为指定基准偏航角 (默认 0°)",
      "agentNote": ""
    },
    {
      "type": "bf_car_rgb_celebrate",
      "api": "robot.rgb_celebrate(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "板载RGB 播放欢呼庆祝灯效",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_rgb_preset",
      "api": "robot.set_preset(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "板载RGB 设为颜色",
      "tooltip": "",
      "agentNote": "板载单颗状态灯；无需 bf_car_init"
    },
    {
      "type": "bf_car_ring_bar_meter",
      "api": "robot.ring_bar_meter(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "灯环进度光柱 当前值",
      "tooltip": "将数值比例映射为环形进度条（可直接接入 TOF050C 测距值）",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_clear",
      "api": "robot.ring_clear(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "熄灭圆形灯环全部灯珠",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_effect",
      "api": "robot.ring_effect(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "播放灯环特效",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_fill_preset",
      "api": "robot.ring_fill(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "圆形灯环全亮预设颜色",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_fill_rgb",
      "api": "robot.ring_fill_rgb(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "圆形灯环全亮 RGB",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_init",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "初始化圆形 RGB 灯环",
      "tooltip": "初始化 WS2812B 圆形排列 RGB 灯环（默认 16 颗灯珠，引脚 21 或 5）",
      "agentNote": "外接灯环数据线；须先于 ring_fill"
    },
    {
      "type": "bf_car_ring_rainbow_step",
      "api": "robot.ring_rainbow_step(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "环形彩虹流光单步刷新 步进",
      "tooltip": "非阻塞单步推进一帧彩虹环动画，放进主循环不卡顿",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_set_angle",
      "api": "robot.ring_set_angle(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "按圆周角度点亮 角度(0~360°)",
      "tooltip": "根据圆周角度点亮对应方向扇区，适合指示障碍物或转向方位",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_set_brightness",
      "api": "robot.ring_set_brightness(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "设置圆形灯环亮度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_set_half",
      "api": "robot.ring_set_half(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "点亮方向半环",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_set_pixel",
      "api": "robot.ring_set_pixel(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "点亮灯环第",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_set_sector",
      "api": "robot.ring_set_sector(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "点亮灯环扇区 从第",
      "tooltip": "支持跨 0 号灯珠首尾环绕的圆形扇区点亮",
      "agentNote": ""
    },
    {
      "type": "bf_car_ring_spinner_step",
      "api": "robot.ring_spinner_step(...)",
      "role": "statement",
      "categoryId": "12-ring",
      "categoryName": "12 · RGB 灯环",
      "label": "旋转雷达彗星灯单步刷新",
      "tooltip": "非阻塞单步推进一帧旋转光环动画，放进主循环不卡顿底盘控制",
      "agentNote": ""
    },
    {
      "type": "bf_car_save_calib_file",
      "api": "robot.save_calibration(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "保存当前参数到 JSON 文件",
      "tooltip": "将当前运行中的轮周长、轮距、正反方向、陀螺仪系数等参数写入指定 JSON 持久化保存",
      "agentNote": ""
    },
    {
      "type": "bf_car_set_deadzone_comp",
      "api": "robot.setDeadzoneComp(...)",
      "role": "statement",
      "categoryId": "02-diff",
      "categoryName": "02 · 双轮差速",
      "label": "双轮死区动力补偿",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_set_gyro_scale",
      "api": "robot.setGyroScaleFactor(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "设置陀螺仪比例系数 (Scale Factor)",
      "tooltip": "设置不同车子/不同陀螺仪对应的物理标度系数，可选持久化保存到 JSON",
      "agentNote": ""
    },
    {
      "type": "bf_car_set_mpu6050_upside_down",
      "api": "robot.setMPU6050UpsideDown(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "设置 MPU6050 倒置安装",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_set_oled_custom_line",
      "api": "robot.set_oled_custom_line(...)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "设置 OLED 自定义展示文本 第",
      "tooltip": "设置 OLED 屏幕 USER 页面预留的自定义文本行（比赛展示/计分使用）",
      "agentNote": ""
    },
    {
      "type": "bf_car_set_rgb_color",
      "api": "robot.set_rgb_color(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "板载RGB 自定义",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_set_smooth_drive",
      "api": "robot.set_smooth_drive(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "设置底盘平滑加减速",
      "tooltip": "开启后底盘启动与停止均平滑过渡，杜绝车轮打滑与冲击",
      "agentNote": ""
    },
    {
      "type": "bf_car_skid_drive",
      "api": "robot.skidDrive(...)",
      "role": "statement",
      "categoryId": "03-skid",
      "categoryName": "03 · 四轮滑移",
      "label": "四驱差速转弯 左侧速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_skid_spin",
      "api": "robot.skidSpin(...)",
      "role": "statement",
      "categoryId": "03-skid",
      "categoryName": "03 · 四轮滑移",
      "label": "四驱原地自转 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_skid_spin_continuous",
      "api": "robot.skidSpinContinuous(...)",
      "role": "statement",
      "categoryId": "03-skid",
      "categoryName": "03 · 四轮滑移",
      "label": "四驱持续自转 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_skid_stop",
      "api": "robot.skidStop(...)",
      "role": "statement",
      "categoryId": "03-skid",
      "categoryName": "03 · 四轮滑移",
      "label": "四驱全部停止",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_skid_straight",
      "api": "robot.skidStraight(...)",
      "role": "statement",
      "categoryId": "03-skid",
      "categoryName": "03 · 四轮滑移",
      "label": "四驱直行 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_skid_straight_dist",
      "api": "robot.skidStraightDistance(...)",
      "role": "statement",
      "categoryId": "03-skid",
      "categoryName": "03 · 四轮滑移",
      "label": "四驱定距行驶 速度(%)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_spin_to_angle",
      "api": "robot.spin_to_angle(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "闭环自转到目标绝对角度",
      "tooltip": "陀螺仪高精度定角自转，到达目标角度自动反接制动刹停",
      "agentNote": ""
    },
    {
      "type": "bf_car_sync_color_to_rgb",
      "api": "robot.sync_color_to_rgb(...)",
      "role": "statement",
      "categoryId": "07-color",
      "categoryName": "07 · 颜色识别",
      "label": "将识别到的颜色同步显示到车身 RGB 灯",
      "tooltip": "识别到什么颜色，车身板载 WS2812 RGB 氛围灯就同步点亮什么颜色",
      "agentNote": ""
    },
    {
      "type": "bf_car_sync_oled_auto",
      "api": "robot.sync_oled(...)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "自动同步小车实际车况到 OLED 仪表盘 (车速/偏航/颜色/电量)",
      "tooltip": "自动从小车已初始化的电机、MPU6050、颜色传感器与电池读取真实数据并刷新到 OLED 屏幕",
      "agentNote": ""
    },
    {
      "type": "bf_car_sync_oled_manual",
      "api": "robot.sync_oled(...)",
      "role": "statement",
      "categoryId": "10-oled",
      "categoryName": "10 · OLED 界面",
      "label": "手动更新 OLED 仪表盘",
      "tooltip": "手动向 OLED 仪表盘填入指定状态、速度、航向角与颜色数据",
      "agentNote": ""
    },
    {
      "type": "bf_car_teleop_pad_update",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "08-radio",
      "categoryName": "08 · 无线遥控",
      "label": "手柄遥控底盘 将手柄摇杆实时映射到",
      "tooltip": "放于主循环中：摇杆自动全向平移与自转，按键联动",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_change_addr",
      "api": "robot.tof_change_address(...)",
      "role": "statement",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "修改 TOF050C I2C 地址为",
      "tooltip": "动态修改 TOF050C 从机地址（避免与同为 0x29 的颜色传感器冲突，断电后恢复默认 0x29）",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_init",
      "api": "(stmt)",
      "role": "statement",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "初始化 TOF050C 激光测距",
      "tooltip": "初始化 TOF050C (VL6180X) 激光测距传感器，支持自定义 I2C 总线、引脚、从机地址与量程倍率",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_is_ready",
      "api": "robot.tof_is_ready(...)",
      "role": "value",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "TOF050C 连续测距新数据就绪?",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_is_valid",
      "api": "robot.tof_is_valid(...)",
      "role": "value",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "TOF050C 最近一次测距是否有效?",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_read_cm",
      "api": "robot.tof_read_cm(...)",
      "role": "value",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "TOF050C 单次测距 (cm)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_read_continuous",
      "api": "robot.tof_read_continuous_mm(...)",
      "role": "value",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "读取 TOF050C 连续测距结果 (mm)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_read_lux",
      "api": "robot.tof_read_lux(...)",
      "role": "value",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "读取 TOF050C 环境光照度 (Lux) 增益",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_read_mm",
      "api": "robot.tof_read_mm(...)",
      "role": "value",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "TOF050C 单次测距 (mm)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_set_offset",
      "api": "robot.tof_set_offset(...)",
      "role": "statement",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "设置 TOF050C 测距零点偏移(mm)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_set_scaling",
      "api": "robot.tof_set_scaling(...)",
      "role": "statement",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "设置 TOF050C 量程倍率为",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_start_continuous",
      "api": "robot.tof_start_continuous(...)",
      "role": "statement",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "启动 TOF050C 连续测距 周期(ms)",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_status_msg",
      "api": "robot.tof_status_message(...)",
      "role": "value",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "获取 TOF050C 测距状态说明",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_tof_stop_continuous",
      "api": "robot.tof_stop_continuous(...)",
      "role": "statement",
      "categoryId": "11-tof",
      "categoryName": "11 · TOF 测距",
      "label": "停止 TOF050C 连续测距",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_update_mpu6050",
      "api": "robot.updateMPU6050(...)",
      "role": "statement",
      "categoryId": "06-imu",
      "categoryName": "06 · 陀螺仪姿态",
      "label": "更新 MPU6050 姿态数据",
      "tooltip": "",
      "agentNote": ""
    },
    {
      "type": "bf_car_wait_key_press",
      "api": "robot.wait_press(...)",
      "role": "statement",
      "categoryId": "01-system",
      "categoryName": "01 · 系统与板载",
      "label": "等待板载按键",
      "tooltip": "阻塞程序，直到按下指定按键 (KEY1~KEY5) 后继续执行",
      "agentNote": ""
    },
    {
      "type": "bf_car_setup",
      "api": "(结构块)",
      "role": "hat",
      "categoryId": "program",
      "label": "启动时执行一次",
      "tooltip": "",
      "agentNote": "",
      "categoryName": "程序结构"
    },
    {
      "type": "bf_car_forever",
      "api": "while True:",
      "role": "hat",
      "categoryId": "program",
      "label": "重复执行",
      "tooltip": "",
      "agentNote": "",
      "categoryName": "程序结构"
    },
    {
      "type": "bf_car_sleep_ms",
      "api": "time.sleep_ms(MS)",
      "role": "stmt",
      "categoryId": "program",
      "label": "延时(毫秒)",
      "tooltip": "",
      "agentNote": "",
      "categoryName": "程序结构"
    }
  ],
  "agentRules": [
    "驱动类：用 workspace 积木 JSON，Python 由 IDE 生成",
    "板载 RGB：bf_car_forever + bf_car_rgb_preset，禁止 bf_car_init",
    "用户说「不调用库」：输出 {\"code\":\"...\"} 裸机脚本，勿用 yugege 积木",
    "工具类（激活/烧录）见 agent/tool-api.manifest.json"
  ]
};

  function formatForPrompt() {
    var lines = [];
    lines.push('SDK ' + (DATA.sdk && DATA.sdk.version ? DATA.sdk.version : '?'));
    lines.push('');
    lines.push('【能力分组】');
    (DATA.capabilities || []).forEach(function (c) {
      lines.push('- ' + c.id + ': ' + c.title + ' | requiresInit=' + c.requiresInit);
      lines.push('  ' + (c.note || ''));
      if (c.blockTypes && c.blockTypes.length) lines.push('  blocks: ' + c.blockTypes.join(', '));
    });
    lines.push('');
    lines.push('【积木 type → API（节选带 agentNote 的项）】');
    (DATA.blocks || []).forEach(function (b) {
      if (!b.agentNote && b.type.indexOf('bf_car_') !== 0) return;
      var line = b.type + ' => ' + b.api;
      if (b.label) line += ' | ' + b.label;
      if (b.agentNote) line += ' // ' + b.agentNote;
      lines.push(line);
    });
    lines.push('');
    lines.push('规则: ' + (DATA.agentRules || []).join(' '));
    return lines.join('\n');
  }

  global.BF = global.BF || {};
  global.BF.aiDriverManifest = {
    data: DATA,
    formatForPrompt: formatForPrompt
  };
})(window);
