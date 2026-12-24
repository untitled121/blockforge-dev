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
