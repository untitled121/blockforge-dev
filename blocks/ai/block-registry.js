/**
 * 自动生成：与 driver-api.manifest 同源。npm run gen:ai-manifest
 */
(function (global) {
  'use strict';

  var CAR_BLOCK_TYPES = [
  "bf_car_all_stop_open",
  "bf_car_any_key_pressed",
  "bf_car_ble_stick_analog",
  "bf_car_ble_stick_button",
  "bf_car_ble_stick_connect_by_buttons",
  "bf_car_ble_stick_init",
  "bf_car_ble_stick_is_connected",
  "bf_car_calib_color_json",
  "bf_car_calib_diff_json",
  "bf_car_calib_gyro_calc",
  "bf_car_calib_gyro_interactive",
  "bf_car_calib_maze_json",
  "bf_car_calib_mecanum_json",
  "bf_car_calib_skid_json",
  "bf_car_calibrate_color_white",
  "bf_car_calibrate_mpu6050",
  "bf_car_clear_encoder_count",
  "bf_car_clear_oled_user_action",
  "bf_car_config_2wd_dirs",
  "bf_car_config_4wd_dirs",
  "bf_car_config_4wd_wiring",
  "bf_car_config_chassis_geometry",
  "bf_car_config_diff_wiring",
  "bf_car_config_drv8837_pins",
  "bf_car_config_keys",
  "bf_car_config_motor_pins",
  "bf_car_config_oled_keys",
  "bf_car_diff_drive",
  "bf_car_diff_drive_heading",
  "bf_car_diff_spin",
  "bf_car_diff_spin_continuous",
  "bf_car_diff_stop",
  "bf_car_diff_stop_mode",
  "bf_car_diff_straight",
  "bf_car_diff_straight_dist",
  "bf_car_diff_turn_to",
  "bf_car_drive_straight_heading",
  "bf_car_emergency_stop",
  "bf_car_enable_battery_guard",
  "bf_car_espnow_available",
  "bf_car_espnow_broadcast_master_init",
  "bf_car_espnow_broadcast_send",
  "bf_car_espnow_broadcast_slave_init",
  "bf_car_espnow_init",
  "bf_car_espnow_read",
  "bf_car_espnow_send_string",
  "bf_car_freertos_create_mutex",
  "bf_car_freertos_create_task",
  "bf_car_freertos_create_timer",
  "bf_car_freertos_delay",
  "bf_car_freertos_delete_task",
  "bf_car_freertos_get_tick",
  "bf_car_freertos_give_mutex",
  "bf_car_freertos_take_mutex",
  "bf_car_freertos_timer_control",
  "bf_car_get_battery_voltage",
  "bf_car_get_color_name",
  "bf_car_get_color_param",
  "bf_car_get_encoder_count",
  "bf_car_get_gyro_scale",
  "bf_car_get_mpu6050_data",
  "bf_car_get_mpu6050_yaw",
  "bf_car_get_oled_color_target",
  "bf_car_get_oled_drive_param",
  "bf_car_get_oled_user_action",
  "bf_car_init",
  "bf_car_init_chassis",
  "bf_car_init_color_sensor",
  "bf_car_init_motor",
  "bf_car_init_mpu6050",
  "bf_car_init_oled",
  "bf_car_install_drivers",
  "bf_car_is_car_tilted",
  "bf_car_is_color",
  "bf_car_is_oled_user_action",
  "bf_car_key_is_event",
  "bf_car_key_pressed",
  "bf_car_load_calib_file",
  "bf_car_maze_approach_wall",
  "bf_car_maze_calib_gyro",
  "bf_car_maze_drive",
  "bf_car_maze_drive_heading",
  "bf_car_maze_get_yaw",
  "bf_car_maze_init",
  "bf_car_maze_key_pressed",
  "bf_car_maze_move",
  "bf_car_maze_read_tof_stable",
  "bf_car_maze_reset_yaw",
  "bf_car_maze_snap_cardinal",
  "bf_car_maze_stop",
  "bf_car_maze_turn_by",
  "bf_car_maze_turn_strict",
  "bf_car_maze_turn_to",
  "bf_car_mecanum_all_stop",
  "bf_car_mecanum_move",
  "bf_car_mecanum_move_dist",
  "bf_car_mecanum_set_accel",
  "bf_car_mecanum_spin",
  "bf_car_mecanum_spin_continuous",
  "bf_car_mecanum_vector",
  "bf_car_motor_run_dist_open",
  "bf_car_motor_run_open",
  "bf_car_motor_run_pid",
  "bf_car_motor_stop_open",
  "bf_car_oled_key",
  "bf_car_oled_rezero_yaw",
  "bf_car_play_preset_tone",
  "bf_car_play_tone",
  "bf_car_reset_yaw",
  "bf_car_rgb_celebrate",
  "bf_car_rgb_preset",
  "bf_car_ring_bar_meter",
  "bf_car_ring_clear",
  "bf_car_ring_effect",
  "bf_car_ring_fill_preset",
  "bf_car_ring_fill_rgb",
  "bf_car_ring_init",
  "bf_car_ring_rainbow_step",
  "bf_car_ring_set_angle",
  "bf_car_ring_set_brightness",
  "bf_car_ring_set_half",
  "bf_car_ring_set_pixel",
  "bf_car_ring_set_sector",
  "bf_car_ring_spinner_step",
  "bf_car_save_calib_file",
  "bf_car_set_deadzone_comp",
  "bf_car_set_gyro_scale",
  "bf_car_set_mpu6050_upside_down",
  "bf_car_set_oled_custom_line",
  "bf_car_set_rgb_color",
  "bf_car_set_smooth_drive",
  "bf_car_skid_drive",
  "bf_car_skid_spin",
  "bf_car_skid_spin_continuous",
  "bf_car_skid_stop",
  "bf_car_skid_straight",
  "bf_car_skid_straight_dist",
  "bf_car_spin_to_angle",
  "bf_car_sync_color_to_rgb",
  "bf_car_sync_oled_auto",
  "bf_car_sync_oled_manual",
  "bf_car_teleop_pad_update",
  "bf_car_tof_change_addr",
  "bf_car_tof_init",
  "bf_car_tof_is_ready",
  "bf_car_tof_is_valid",
  "bf_car_tof_read_cm",
  "bf_car_tof_read_continuous",
  "bf_car_tof_read_lux",
  "bf_car_tof_read_mm",
  "bf_car_tof_set_offset",
  "bf_car_tof_set_scaling",
  "bf_car_tof_start_continuous",
  "bf_car_tof_status_msg",
  "bf_car_tof_stop_continuous",
  "bf_car_update_mpu6050",
  "bf_car_wait_key_press",
  "bf_car_setup",
  "bf_car_forever",
  "bf_car_sleep_ms"
];
  var API_SURFACE = [
  {
    "type": "bf_car_all_stop_open",
    "python": "robot.allStop(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_any_key_pressed",
    "python": "robot.any_key_pressed(...)",
    "role": "value"
  },
  {
    "type": "bf_car_ble_stick_analog",
    "python": "(stmt)",
    "role": "value"
  },
  {
    "type": "bf_car_ble_stick_button",
    "python": "(stmt)",
    "role": "value"
  },
  {
    "type": "bf_car_ble_stick_connect_by_buttons",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_ble_stick_init",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_ble_stick_is_connected",
    "python": "(stmt)",
    "role": "value"
  },
  {
    "type": "bf_car_calib_color_json",
    "python": "robot.setColorWhiteBalance(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_calib_diff_json",
    "python": "robot.configure_diff_calib(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_calib_gyro_calc",
    "python": "robot.calibrateGyroScaleFromAngle(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_calib_gyro_interactive",
    "python": "robot.calibrateGyroScaleInteractive(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_calib_maze_json",
    "python": "robot.configure_maze_calib(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_calib_mecanum_json",
    "python": "robot.configure_mecanum_calib(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_calib_skid_json",
    "python": "robot.configure_skid_calib(...)",
    "role": "statement",
    "chassis": "skid"
  },
  {
    "type": "bf_car_calibrate_color_white",
    "python": "robot.calibrate_color_white(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_calibrate_mpu6050",
    "python": "robot.calibrateMPU6050(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_clear_encoder_count",
    "python": "robot.clearEncoderCount(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_clear_oled_user_action",
    "python": "robot.clear_oled_user_action(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_2wd_dirs",
    "python": "robot.configDiffMotorDirs(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_4wd_dirs",
    "python": "robot.configAllMotorDirs(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_4wd_wiring",
    "python": "robot.config4wdWiring(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_chassis_geometry",
    "python": "robot.configChassisGeometry(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_diff_wiring",
    "python": "robot.configDiffWiring(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_config_drv8837_pins",
    "python": "robot.configDrv8837Pins(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_keys",
    "python": "robot.configKeys(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_motor_pins",
    "python": "robot.config_motor_pins(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_config_oled_keys",
    "python": "robot.config_oled_keys(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_diff_drive",
    "python": "robot.diffDrive(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_drive_heading",
    "python": "robot.drive_heading(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_spin",
    "python": "robot.diffSpin(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_spin_continuous",
    "python": "robot.diffSpinContinuous(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_stop",
    "python": "robot.diffStop(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_stop_mode",
    "python": "robot.setStopMode(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_straight",
    "python": "robot.diffStraight(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_straight_dist",
    "python": "robot.diffStraightDistance(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_diff_turn_to",
    "python": "robot.turn_to(...)",
    "role": "statement",
    "chassis": "diff"
  },
  {
    "type": "bf_car_drive_straight_heading",
    "python": "robot.drive_straight_heading(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_emergency_stop",
    "python": "robot.emergency_stop(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_enable_battery_guard",
    "python": "robot.enable_battery_guard(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_espnow_available",
    "python": "robot.espnowAvailable(...)",
    "role": "value"
  },
  {
    "type": "bf_car_espnow_broadcast_master_init",
    "python": "robot.espnowInitBroadcastMaster(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_espnow_broadcast_send",
    "python": "robot.espnowSendBroadcast(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_espnow_broadcast_slave_init",
    "python": "robot.espnowInitBroadcastSlave(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_espnow_init",
    "python": "robot.espnowInit(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_espnow_read",
    "python": "robot.espnowGetReceivedData(...)",
    "role": "value"
  },
  {
    "type": "bf_car_espnow_send_string",
    "python": "robot.espnowSend(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_freertos_create_mutex",
    "python": "robot.mutexCreate(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_freertos_create_task",
    "python": "(multi-line setup)",
    "role": "statement"
  },
  {
    "type": "bf_car_freertos_create_timer",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_freertos_delay",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_freertos_delete_task",
    "python": "robot.taskStopCurrent(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_freertos_get_tick",
    "python": "(stmt)",
    "role": "value"
  },
  {
    "type": "bf_car_freertos_give_mutex",
    "python": "robot.mutexGive(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_freertos_take_mutex",
    "python": "robot.mutexTake(...)",
    "role": "value"
  },
  {
    "type": "bf_car_freertos_timer_control",
    "python": "robot.timerControl(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_get_battery_voltage",
    "python": "robot.getBatteryVoltage(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_color_name",
    "python": "robot.get_color_name(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_color_param",
    "python": "robot.get_color_param(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_encoder_count",
    "python": "robot.getEncoderCount(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_gyro_scale",
    "python": "robot.getGyroScaleFactor(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_mpu6050_data",
    "python": "(stmt)",
    "role": "value"
  },
  {
    "type": "bf_car_get_mpu6050_yaw",
    "python": "robot.get_mpu6050_yaw(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_oled_color_target",
    "python": "robot.get_oled_color_target(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_oled_drive_param",
    "python": "robot.get_oled_drive_mode(...)",
    "role": "value"
  },
  {
    "type": "bf_car_get_oled_user_action",
    "python": "robot.get_oled_user_action(...)",
    "role": "value"
  },
  {
    "type": "bf_car_init",
    "python": "robot.init(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_init_chassis",
    "python": "robot.configChassisGeometry(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_init_color_sensor",
    "python": "robot.initColorSensor(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_init_motor",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_init_mpu6050",
    "python": "robot.initMPU6050(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_init_oled",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_install_drivers",
    "python": "(multi-line setup)",
    "role": "statement"
  },
  {
    "type": "bf_car_is_car_tilted",
    "python": "robot.is_car_tilted(...)",
    "role": "value"
  },
  {
    "type": "bf_car_is_color",
    "python": "robot.is_color(...)",
    "role": "value"
  },
  {
    "type": "bf_car_is_oled_user_action",
    "python": "robot.is_oled_user_action(...)",
    "role": "value"
  },
  {
    "type": "bf_car_key_is_event",
    "python": "robot.key_poll_event(...)",
    "role": "value"
  },
  {
    "type": "bf_car_key_pressed",
    "python": "robot.key_is_pressed(...)",
    "role": "value"
  },
  {
    "type": "bf_car_load_calib_file",
    "python": "robot.load_calibration(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_maze_approach_wall",
    "python": "robot.maze_approach_wall(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_calib_gyro",
    "python": "robot.maze_calibrate_gyro(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_drive",
    "python": "robot.maze_drive(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_drive_heading",
    "python": "robot.maze_drive_heading(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_get_yaw",
    "python": "robot.maze_get_yaw(...)",
    "role": "value",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_init",
    "python": "(multi-line setup)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_key_pressed",
    "python": "robot.key_is_pressed(...)",
    "role": "value",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_move",
    "python": "robot.maze_move(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_read_tof_stable",
    "python": "robot.maze_read_tof_stable(...)",
    "role": "value",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_reset_yaw",
    "python": "robot.maze_reset_yaw(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_snap_cardinal",
    "python": "robot.maze_snap_cardinal(...)",
    "role": "value",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_stop",
    "python": "robot.maze_stop(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_turn_by",
    "python": "robot.maze_turn_by(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_turn_strict",
    "python": "robot.maze_turn_strict(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_maze_turn_to",
    "python": "robot.maze_turn_to(...)",
    "role": "statement",
    "chassis": "maze"
  },
  {
    "type": "bf_car_mecanum_all_stop",
    "python": "robot.mecanumAllStop(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_mecanum_move",
    "python": "robot.mecanumMove(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_mecanum_move_dist",
    "python": "robot.mecanumMoveDistance(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_mecanum_set_accel",
    "python": "robot.setMecanumAccel(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_mecanum_spin",
    "python": "robot.mecanumSpin(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_mecanum_spin_continuous",
    "python": "robot.mecanumSpinContinuous(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_mecanum_vector",
    "python": "robot.mecanumVectorMove(...)",
    "role": "statement",
    "chassis": "mecanum"
  },
  {
    "type": "bf_car_motor_run_dist_open",
    "python": "robot.motorRunDistance(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_motor_run_open",
    "python": "robot.motorRunPct(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_motor_run_pid",
    "python": "robot.motorRunSpeedPID(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_motor_stop_open",
    "python": "robot.motorStop(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_oled_key",
    "python": "robot.oled_key(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_oled_rezero_yaw",
    "python": "robot.oled_rezero_yaw(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_play_preset_tone",
    "python": "robot.play_preset_tone(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_play_tone",
    "python": "robot.playTone(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_reset_yaw",
    "python": "robot.resetYaw(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_rgb_celebrate",
    "python": "robot.rgb_celebrate(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_rgb_preset",
    "python": "robot.set_preset(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_bar_meter",
    "python": "robot.ring_bar_meter(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_clear",
    "python": "robot.ring_clear(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_effect",
    "python": "robot.ring_effect(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_fill_preset",
    "python": "robot.ring_fill(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_fill_rgb",
    "python": "robot.ring_fill_rgb(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_init",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_rainbow_step",
    "python": "robot.ring_rainbow_step(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_set_angle",
    "python": "robot.ring_set_angle(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_set_brightness",
    "python": "robot.ring_set_brightness(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_set_half",
    "python": "robot.ring_set_half(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_set_pixel",
    "python": "robot.ring_set_pixel(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_set_sector",
    "python": "robot.ring_set_sector(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_ring_spinner_step",
    "python": "robot.ring_spinner_step(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_save_calib_file",
    "python": "robot.save_calibration(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_set_deadzone_comp",
    "python": "robot.setDeadzoneComp(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_set_gyro_scale",
    "python": "robot.setGyroScaleFactor(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_set_mpu6050_upside_down",
    "python": "robot.setMPU6050UpsideDown(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_set_oled_custom_line",
    "python": "robot.set_oled_custom_line(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_set_rgb_color",
    "python": "robot.set_rgb_color(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_set_smooth_drive",
    "python": "robot.set_smooth_drive(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_skid_drive",
    "python": "robot.skidDrive(...)",
    "role": "statement",
    "chassis": "skid"
  },
  {
    "type": "bf_car_skid_spin",
    "python": "robot.skidSpin(...)",
    "role": "statement",
    "chassis": "skid"
  },
  {
    "type": "bf_car_skid_spin_continuous",
    "python": "robot.skidSpinContinuous(...)",
    "role": "statement",
    "chassis": "skid"
  },
  {
    "type": "bf_car_skid_stop",
    "python": "robot.skidStop(...)",
    "role": "statement",
    "chassis": "skid"
  },
  {
    "type": "bf_car_skid_straight",
    "python": "robot.skidStraight(...)",
    "role": "statement",
    "chassis": "skid"
  },
  {
    "type": "bf_car_skid_straight_dist",
    "python": "robot.skidStraightDistance(...)",
    "role": "statement",
    "chassis": "skid"
  },
  {
    "type": "bf_car_spin_to_angle",
    "python": "robot.spin_to_angle(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_sync_color_to_rgb",
    "python": "robot.sync_color_to_rgb(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_sync_oled_auto",
    "python": "robot.sync_oled(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_sync_oled_manual",
    "python": "robot.sync_oled(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_teleop_pad_update",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_tof_change_addr",
    "python": "robot.tof_change_address(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_tof_init",
    "python": "(stmt)",
    "role": "statement"
  },
  {
    "type": "bf_car_tof_is_ready",
    "python": "robot.tof_is_ready(...)",
    "role": "value"
  },
  {
    "type": "bf_car_tof_is_valid",
    "python": "robot.tof_is_valid(...)",
    "role": "value"
  },
  {
    "type": "bf_car_tof_read_cm",
    "python": "robot.tof_read_cm(...)",
    "role": "value"
  },
  {
    "type": "bf_car_tof_read_continuous",
    "python": "robot.tof_read_continuous_mm(...)",
    "role": "value"
  },
  {
    "type": "bf_car_tof_read_lux",
    "python": "robot.tof_read_lux(...)",
    "role": "value"
  },
  {
    "type": "bf_car_tof_read_mm",
    "python": "robot.tof_read_mm(...)",
    "role": "value"
  },
  {
    "type": "bf_car_tof_set_offset",
    "python": "robot.tof_set_offset(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_tof_set_scaling",
    "python": "robot.tof_set_scaling(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_tof_start_continuous",
    "python": "robot.tof_start_continuous(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_tof_status_msg",
    "python": "robot.tof_status_message(...)",
    "role": "value"
  },
  {
    "type": "bf_car_tof_stop_continuous",
    "python": "robot.tof_stop_continuous(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_update_mpu6050",
    "python": "robot.updateMPU6050(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_wait_key_press",
    "python": "robot.wait_press(...)",
    "role": "statement"
  },
  {
    "type": "bf_car_setup",
    "python": "(结构块)",
    "role": "hat"
  },
  {
    "type": "bf_car_forever",
    "python": "while True:",
    "role": "hat"
  },
  {
    "type": "bf_car_sleep_ms",
    "python": "time.sleep_ms(MS)",
    "role": "stmt"
  }
];
  var BLOCK_META = {
  "bf_car_all_stop_open": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_any_key_pressed": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "value"
  },
  "bf_car_ble_stick_analog": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "value"
  },
  "bf_car_ble_stick_button": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "value"
  },
  "bf_car_ble_stick_connect_by_buttons": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_ble_stick_init": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_ble_stick_is_connected": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "value"
  },
  "bf_car_calib_color_json": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_calib_diff_json": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_calib_gyro_calc": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_calib_gyro_interactive": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_calib_maze_json": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_calib_mecanum_json": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_calib_skid_json": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_calibrate_color_white": {
    "note": "",
    "category": "07 · 颜色识别",
    "role": "statement"
  },
  "bf_car_calibrate_mpu6050": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_clear_encoder_count": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_clear_oled_user_action": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_config_2wd_dirs": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_4wd_dirs": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_4wd_wiring": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_chassis_geometry": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_diff_wiring": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_drv8837_pins": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_keys": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_motor_pins": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_config_oled_keys": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_diff_drive": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_drive_heading": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_spin": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_spin_continuous": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_stop": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_stop_mode": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_straight": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_straight_dist": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_diff_turn_to": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_drive_straight_heading": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_emergency_stop": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_enable_battery_guard": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_espnow_available": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "value"
  },
  "bf_car_espnow_broadcast_master_init": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_espnow_broadcast_send": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_espnow_broadcast_slave_init": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_espnow_init": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_espnow_read": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "value"
  },
  "bf_car_espnow_send_string": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_freertos_create_mutex": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_freertos_create_task": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_freertos_create_timer": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_freertos_delay": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_freertos_delete_task": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_freertos_get_tick": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "value"
  },
  "bf_car_freertos_give_mutex": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_freertos_take_mutex": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "value"
  },
  "bf_car_freertos_timer_control": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_get_battery_voltage": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "value"
  },
  "bf_car_get_color_name": {
    "note": "",
    "category": "07 · 颜色识别",
    "role": "value"
  },
  "bf_car_get_color_param": {
    "note": "",
    "category": "07 · 颜色识别",
    "role": "value"
  },
  "bf_car_get_encoder_count": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "value"
  },
  "bf_car_get_gyro_scale": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "value"
  },
  "bf_car_get_mpu6050_data": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "value"
  },
  "bf_car_get_mpu6050_yaw": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "value"
  },
  "bf_car_get_oled_color_target": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "value"
  },
  "bf_car_get_oled_drive_param": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "value"
  },
  "bf_car_get_oled_user_action": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "value"
  },
  "bf_car_init": {
    "note": "仅电机/麦轮/传感器场景；板载 RGB 或仅亮灯禁止使用（会卡 IMU 初始化）",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_init_chassis": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_init_color_sensor": {
    "note": "",
    "category": "07 · 颜色识别",
    "role": "statement"
  },
  "bf_car_init_motor": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_init_mpu6050": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_init_oled": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_install_drivers": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_is_car_tilted": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "value"
  },
  "bf_car_is_color": {
    "note": "",
    "category": "07 · 颜色识别",
    "role": "value"
  },
  "bf_car_is_oled_user_action": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "value"
  },
  "bf_car_key_is_event": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "value"
  },
  "bf_car_key_pressed": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "value"
  },
  "bf_car_load_calib_file": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_maze_approach_wall": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_calib_gyro": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_drive": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_drive_heading": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_get_yaw": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "value"
  },
  "bf_car_maze_init": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_key_pressed": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "value"
  },
  "bf_car_maze_move": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_read_tof_stable": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "value"
  },
  "bf_car_maze_reset_yaw": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_snap_cardinal": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "value"
  },
  "bf_car_maze_stop": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_turn_by": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_turn_strict": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_maze_turn_to": {
    "note": "",
    "category": "05 · 迷宫 DRV8837",
    "role": "statement"
  },
  "bf_car_mecanum_all_stop": {
    "note": "",
    "category": "04 · 麦轮全向",
    "role": "statement"
  },
  "bf_car_mecanum_move": {
    "note": "",
    "category": "04 · 麦轮全向",
    "role": "statement"
  },
  "bf_car_mecanum_move_dist": {
    "note": "",
    "category": "04 · 麦轮全向",
    "role": "statement"
  },
  "bf_car_mecanum_set_accel": {
    "note": "",
    "category": "04 · 麦轮全向",
    "role": "statement"
  },
  "bf_car_mecanum_spin": {
    "note": "",
    "category": "04 · 麦轮全向",
    "role": "statement"
  },
  "bf_car_mecanum_spin_continuous": {
    "note": "",
    "category": "04 · 麦轮全向",
    "role": "statement"
  },
  "bf_car_mecanum_vector": {
    "note": "",
    "category": "04 · 麦轮全向",
    "role": "statement"
  },
  "bf_car_motor_run_dist_open": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_motor_run_open": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_motor_run_pid": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_motor_stop_open": {
    "note": "",
    "category": "09 · 电机执行",
    "role": "statement"
  },
  "bf_car_oled_key": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_oled_rezero_yaw": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_play_preset_tone": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_play_tone": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_reset_yaw": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_rgb_celebrate": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_rgb_preset": {
    "note": "板载单颗状态灯；无需 bf_car_init",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_ring_bar_meter": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_clear": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_effect": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_fill_preset": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_fill_rgb": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_init": {
    "note": "外接灯环数据线；须先于 ring_fill",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_rainbow_step": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_set_angle": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_set_brightness": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_set_half": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_set_pixel": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_set_sector": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_ring_spinner_step": {
    "note": "",
    "category": "12 · RGB 灯环",
    "role": "statement"
  },
  "bf_car_save_calib_file": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_set_deadzone_comp": {
    "note": "",
    "category": "02 · 双轮差速",
    "role": "statement"
  },
  "bf_car_set_gyro_scale": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_set_mpu6050_upside_down": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_set_oled_custom_line": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_set_rgb_color": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_set_smooth_drive": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_skid_drive": {
    "note": "",
    "category": "03 · 四轮滑移",
    "role": "statement"
  },
  "bf_car_skid_spin": {
    "note": "",
    "category": "03 · 四轮滑移",
    "role": "statement"
  },
  "bf_car_skid_spin_continuous": {
    "note": "",
    "category": "03 · 四轮滑移",
    "role": "statement"
  },
  "bf_car_skid_stop": {
    "note": "",
    "category": "03 · 四轮滑移",
    "role": "statement"
  },
  "bf_car_skid_straight": {
    "note": "",
    "category": "03 · 四轮滑移",
    "role": "statement"
  },
  "bf_car_skid_straight_dist": {
    "note": "",
    "category": "03 · 四轮滑移",
    "role": "statement"
  },
  "bf_car_spin_to_angle": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_sync_color_to_rgb": {
    "note": "",
    "category": "07 · 颜色识别",
    "role": "statement"
  },
  "bf_car_sync_oled_auto": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_sync_oled_manual": {
    "note": "",
    "category": "10 · OLED 界面",
    "role": "statement"
  },
  "bf_car_teleop_pad_update": {
    "note": "",
    "category": "08 · 无线遥控",
    "role": "statement"
  },
  "bf_car_tof_change_addr": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "statement"
  },
  "bf_car_tof_init": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "statement"
  },
  "bf_car_tof_is_ready": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "value"
  },
  "bf_car_tof_is_valid": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "value"
  },
  "bf_car_tof_read_cm": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "value"
  },
  "bf_car_tof_read_continuous": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "value"
  },
  "bf_car_tof_read_lux": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "value"
  },
  "bf_car_tof_read_mm": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "value"
  },
  "bf_car_tof_set_offset": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "statement"
  },
  "bf_car_tof_set_scaling": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "statement"
  },
  "bf_car_tof_start_continuous": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "statement"
  },
  "bf_car_tof_status_msg": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "value"
  },
  "bf_car_tof_stop_continuous": {
    "note": "",
    "category": "11 · TOF 测距",
    "role": "statement"
  },
  "bf_car_update_mpu6050": {
    "note": "",
    "category": "06 · 陀螺仪姿态",
    "role": "statement"
  },
  "bf_car_wait_key_press": {
    "note": "",
    "category": "01 · 系统与板载",
    "role": "statement"
  },
  "bf_car_setup": {
    "note": "",
    "category": "程序结构",
    "role": "hat"
  },
  "bf_car_forever": {
    "note": "",
    "category": "程序结构",
    "role": "hat"
  },
  "bf_car_sleep_ms": {
    "note": "",
    "category": "程序结构",
    "role": "stmt"
  }
};
  var PLATFORM_CAPABILITIES = [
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
];

  global.BF = global.BF || {};
  global.BF.aiBlockRegistry = {
    carBlockTypes: CAR_BLOCK_TYPES,
    apiSurface: API_SURFACE,
    blockMeta: BLOCK_META,
    platformCapabilities: PLATFORM_CAPABILITIES,
    driverManifestPath: 'blocks/agent/driver-api.manifest.json',
    generatedAt: "2026-12-15"
  };
})(window);
