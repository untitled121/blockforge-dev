/**
 * 自动生成：block-sdk.config.json → 勿手改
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

  var CAR_SDK_CATEGORIES = [
  {
    "id": "01-system",
    "name": "01 · 系统与板载",
    "colour": "#4a90e2",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_install_drivers"
      },
      {
        "kind": "block",
        "type": "bf_car_init"
      },
      {
        "kind": "block",
        "type": "bf_car_config_chassis_geometry"
      },
      {
        "kind": "block",
        "type": "bf_car_config_diff_wiring"
      },
      {
        "kind": "block",
        "type": "bf_car_config_4wd_wiring"
      },
      {
        "kind": "block",
        "type": "bf_car_config_drv8837_pins"
      },
      {
        "kind": "block",
        "type": "bf_car_config_2wd_dirs"
      },
      {
        "kind": "block",
        "type": "bf_car_config_4wd_dirs"
      },
      {
        "kind": "block",
        "type": "bf_car_config_motor_pins"
      },
      {
        "kind": "block",
        "type": "bf_car_calib_mecanum_json"
      },
      {
        "kind": "block",
        "type": "bf_car_calib_diff_json"
      },
      {
        "kind": "block",
        "type": "bf_car_calib_skid_json"
      },
      {
        "kind": "block",
        "type": "bf_car_calib_maze_json"
      },
      {
        "kind": "block",
        "type": "bf_car_calib_color_json"
      },
      {
        "kind": "block",
        "type": "bf_car_load_calib_file"
      },
      {
        "kind": "block",
        "type": "bf_car_save_calib_file"
      },
      {
        "kind": "block",
        "type": "bf_car_set_smooth_drive"
      },
      {
        "kind": "block",
        "type": "bf_car_emergency_stop"
      },
      {
        "kind": "block",
        "type": "bf_car_config_keys"
      },
      {
        "kind": "block",
        "type": "bf_car_key_is_event"
      },
      {
        "kind": "block",
        "type": "bf_car_key_pressed"
      },
      {
        "kind": "block",
        "type": "bf_car_any_key_pressed"
      },
      {
        "kind": "block",
        "type": "bf_car_wait_key_press"
      },
      {
        "kind": "block",
        "type": "bf_car_rgb_preset"
      },
      {
        "kind": "block",
        "type": "bf_car_set_rgb_color"
      },
      {
        "kind": "block",
        "type": "bf_car_rgb_celebrate"
      },
      {
        "kind": "block",
        "type": "bf_car_play_preset_tone"
      },
      {
        "kind": "block",
        "type": "bf_car_play_tone"
      },
      {
        "kind": "block",
        "type": "bf_car_get_battery_voltage"
      },
      {
        "kind": "block",
        "type": "bf_car_enable_battery_guard"
      }
    ]
  },
  {
    "id": "02-diff",
    "name": "02 · 双轮差速",
    "colour": "#4caf50",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_diff_straight"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_straight_dist"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_drive"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_spin"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_spin_continuous"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_stop"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_stop_mode"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_drive_heading"
      },
      {
        "kind": "block",
        "type": "bf_car_diff_turn_to"
      },
      {
        "kind": "block",
        "type": "bf_car_set_deadzone_comp"
      },
      {
        "kind": "block",
        "type": "bf_car_init_chassis"
      }
    ]
  },
  {
    "id": "03-skid",
    "name": "03 · 四轮滑移",
    "colour": "#ff9800",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_skid_straight"
      },
      {
        "kind": "block",
        "type": "bf_car_skid_straight_dist"
      },
      {
        "kind": "block",
        "type": "bf_car_skid_drive"
      },
      {
        "kind": "block",
        "type": "bf_car_skid_spin"
      },
      {
        "kind": "block",
        "type": "bf_car_skid_spin_continuous"
      },
      {
        "kind": "block",
        "type": "bf_car_skid_stop"
      }
    ]
  },
  {
    "id": "04-mecanum",
    "name": "04 · 麦轮全向",
    "colour": "#00bcd4",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_mecanum_move"
      },
      {
        "kind": "block",
        "type": "bf_car_mecanum_move_dist"
      },
      {
        "kind": "block",
        "type": "bf_car_mecanum_spin"
      },
      {
        "kind": "block",
        "type": "bf_car_mecanum_spin_continuous"
      },
      {
        "kind": "block",
        "type": "bf_car_mecanum_all_stop"
      },
      {
        "kind": "block",
        "type": "bf_car_mecanum_vector"
      },
      {
        "kind": "block",
        "type": "bf_car_mecanum_set_accel"
      }
    ]
  },
  {
    "id": "05-maze",
    "name": "05 · 迷宫 DRV8837",
    "colour": "#00897b",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_maze_init"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_calib_gyro"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_reset_yaw"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_get_yaw"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_turn_to"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_turn_strict"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_turn_by"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_snap_cardinal"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_drive_heading"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_approach_wall"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_read_tof_stable"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_move"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_drive"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_stop"
      },
      {
        "kind": "block",
        "type": "bf_car_maze_key_pressed"
      }
    ]
  },
  {
    "id": "06-imu",
    "name": "06 · 陀螺仪姿态",
    "colour": "#9c27b0",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_init_mpu6050"
      },
      {
        "kind": "block",
        "type": "bf_car_update_mpu6050"
      },
      {
        "kind": "block",
        "type": "bf_car_calibrate_mpu6050"
      },
      {
        "kind": "block",
        "type": "bf_car_set_mpu6050_upside_down"
      },
      {
        "kind": "block",
        "type": "bf_car_set_gyro_scale"
      },
      {
        "kind": "block",
        "type": "bf_car_get_gyro_scale"
      },
      {
        "kind": "block",
        "type": "bf_car_calib_gyro_interactive"
      },
      {
        "kind": "block",
        "type": "bf_car_calib_gyro_calc"
      },
      {
        "kind": "block",
        "type": "bf_car_get_mpu6050_yaw"
      },
      {
        "kind": "block",
        "type": "bf_car_get_mpu6050_data"
      },
      {
        "kind": "block",
        "type": "bf_car_is_car_tilted"
      },
      {
        "kind": "block",
        "type": "bf_car_reset_yaw"
      },
      {
        "kind": "block",
        "type": "bf_car_spin_to_angle"
      },
      {
        "kind": "block",
        "type": "bf_car_drive_straight_heading"
      }
    ]
  },
  {
    "id": "07-color",
    "name": "07 · 颜色识别",
    "colour": "#e91e63",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_init_color_sensor"
      },
      {
        "kind": "block",
        "type": "bf_car_calibrate_color_white"
      },
      {
        "kind": "block",
        "type": "bf_car_is_color"
      },
      {
        "kind": "block",
        "type": "bf_car_get_color_name"
      },
      {
        "kind": "block",
        "type": "bf_car_get_color_param"
      },
      {
        "kind": "block",
        "type": "bf_car_sync_color_to_rgb"
      }
    ]
  },
  {
    "id": "08-radio",
    "name": "08 · 无线遥控",
    "colour": "#2196f3",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_teleop_pad_update"
      },
      {
        "kind": "block",
        "type": "bf_car_ble_stick_init"
      },
      {
        "kind": "block",
        "type": "bf_car_ble_stick_connect_by_buttons"
      },
      {
        "kind": "block",
        "type": "bf_car_ble_stick_is_connected"
      },
      {
        "kind": "block",
        "type": "bf_car_ble_stick_button"
      },
      {
        "kind": "block",
        "type": "bf_car_ble_stick_analog"
      },
      {
        "kind": "block",
        "type": "bf_car_espnow_init"
      },
      {
        "kind": "block",
        "type": "bf_car_espnow_send_string"
      },
      {
        "kind": "block",
        "type": "bf_car_espnow_available"
      },
      {
        "kind": "block",
        "type": "bf_car_espnow_read"
      },
      {
        "kind": "block",
        "type": "bf_car_espnow_broadcast_master_init"
      },
      {
        "kind": "block",
        "type": "bf_car_espnow_broadcast_send"
      },
      {
        "kind": "block",
        "type": "bf_car_espnow_broadcast_slave_init"
      }
    ]
  },
  {
    "id": "09-motor",
    "name": "09 · 电机执行",
    "colour": "#607d8b",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_motor_run_open"
      },
      {
        "kind": "block",
        "type": "bf_car_motor_run_pid"
      },
      {
        "kind": "block",
        "type": "bf_car_motor_run_dist_open"
      },
      {
        "kind": "block",
        "type": "bf_car_motor_stop_open"
      },
      {
        "kind": "block",
        "type": "bf_car_all_stop_open"
      },
      {
        "kind": "block",
        "type": "bf_car_get_encoder_count"
      },
      {
        "kind": "block",
        "type": "bf_car_clear_encoder_count"
      },
      {
        "kind": "block",
        "type": "bf_car_init_motor"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_create_task"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_delete_task"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_delay"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_get_tick"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_create_mutex"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_take_mutex"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_give_mutex"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_create_timer"
      },
      {
        "kind": "block",
        "type": "bf_car_freertos_timer_control"
      }
    ]
  },
  {
    "id": "10-oled",
    "name": "10 · OLED 界面",
    "colour": "#009688",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_init_oled"
      },
      {
        "kind": "block",
        "type": "bf_car_config_oled_keys"
      },
      {
        "kind": "block",
        "type": "bf_car_oled_key"
      },
      {
        "kind": "block",
        "type": "bf_car_sync_oled_auto"
      },
      {
        "kind": "block",
        "type": "bf_car_sync_oled_manual"
      },
      {
        "kind": "block",
        "type": "bf_car_oled_rezero_yaw"
      },
      {
        "kind": "block",
        "type": "bf_car_is_oled_user_action"
      },
      {
        "kind": "block",
        "type": "bf_car_get_oled_user_action"
      },
      {
        "kind": "block",
        "type": "bf_car_clear_oled_user_action"
      },
      {
        "kind": "block",
        "type": "bf_car_get_oled_drive_param"
      },
      {
        "kind": "block",
        "type": "bf_car_get_oled_color_target"
      },
      {
        "kind": "block",
        "type": "bf_car_set_oled_custom_line"
      }
    ]
  },
  {
    "id": "11-tof",
    "name": "11 · TOF 测距",
    "colour": "#ff5722",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_tof_init"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_change_addr"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_set_scaling"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_set_offset"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_read_mm"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_read_cm"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_start_continuous"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_is_ready"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_read_continuous"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_stop_continuous"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_is_valid"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_status_msg"
      },
      {
        "kind": "block",
        "type": "bf_car_tof_read_lux"
      }
    ]
  },
  {
    "id": "12-ring",
    "name": "12 · RGB 灯环",
    "colour": "#ec407a",
    "contents": [
      {
        "kind": "block",
        "type": "bf_car_ring_init"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_set_brightness"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_clear"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_fill_preset"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_fill_rgb"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_set_pixel"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_set_sector"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_set_angle"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_set_half"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_bar_meter"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_effect"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_spinner_step"
      },
      {
        "kind": "block",
        "type": "bf_car_ring_rainbow_step"
      }
    ]
  }
];

  function buildCarSdkCategoryNodes() {
    return CAR_SDK_CATEGORIES.map(function (c, i) {
      var rowClass = 'blocklyTreeRow bf-cat-car_sdk_' + String(i + 1).padStart(2, '0');
      return cat(c.name, c.colour, c.contents.map(function (it) {
        if (it.kind === 'label') return lbl(it.text);
        return blk(it.type);
      }), rowClass);
    });
  }

  global.BF = global.BF || {};
  global.BF.CAR_SDK_CATEGORIES = CAR_SDK_CATEGORIES;
  global.BF.buildCarSdkCategoryNodes = buildCarSdkCategoryNodes;
  global.BF.blockSdkVersion = "2.2.0";
})(window);
