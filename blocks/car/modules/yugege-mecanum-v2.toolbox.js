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
