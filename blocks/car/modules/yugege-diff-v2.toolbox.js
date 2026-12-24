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
