/**
 * 自动生成 Mixly 模块工具箱：yugege-maze-v2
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
    "moduleId": "yugege-maze-v2",
    "name": "Yugege Maze 迷宫导航",
    "colour": "#00897b",
    "contents": [
      {
        "kind": "category",
        "name": "Setup 硬件初始化",
        "colour": "#00897b",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_init_track"
          },
          {
            "kind": "block",
            "type": "yg_maze_init_track"
          },
          {
            "kind": "block",
            "type": "yg_maze_bind_imu"
          },
          {
            "kind": "block",
            "type": "yg_maze_deinit"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Params 参数与标定",
        "colour": "#00796b",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_init_default_params"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_straight_comp"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_heading_pid"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_turn_comp"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_turn_pd"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_antistall"
          },
          {
            "kind": "block",
            "type": "yg_maze_set_tof_stop"
          },
          {
            "kind": "block",
            "type": "yg_maze_load_calib"
          },
          {
            "kind": "block",
            "type": "yg_maze_save_calib"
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
            "type": "yg_maze_open_drive"
          },
          {
            "kind": "block",
            "type": "yg_maze_open_move"
          },
          {
            "kind": "block",
            "type": "yg_maze_stop"
          }
        ]
      },
      {
        "kind": "category",
        "name": "Yaw Loop 航向闭环",
        "colour": "#00acc1",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_drive_heading_time"
          },
          {
            "kind": "block",
            "type": "yg_maze_turn"
          },
          {
            "kind": "block",
            "type": "yg_maze_snap_cardinal"
          },
          {
            "kind": "block",
            "type": "yg_maze_step_heading"
          },
          {
            "kind": "block",
            "type": "yg_maze_reset_heading_i"
          }
        ]
      },
      {
        "kind": "category",
        "name": "TOF Nav 测距联动",
        "colour": "#5c6bc0",
        "contents": [
          {
            "kind": "block",
            "type": "yg_maze_drive_until_tof"
          },
          {
            "kind": "block",
            "type": "yg_maze_ensure_clearance"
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
            "type": "yg_maze_scan_deadzone"
          },
          {
            "kind": "block",
            "type": "yg_maze_test_track_open"
          }
        ]
      }
    ]
  }
];
  function buildNodes() {
    return nodes.map(function (n) {
      return cat(n.name, n.colour, mapContents(n.contents || []), 'blocklyTreeRow bf-cat-mod_' + "yugege-maze-v2");
    });
  }
  global.BF = global.BF || {};
  global.BF.mixlyModuleToolbox = global.BF.mixlyModuleToolbox || {};
  global.BF.mixlyModuleToolbox["yugege-maze-v2"] = buildNodes;
  global.BF.mixlyModuleBlockCount = global.BF.mixlyModuleBlockCount || {};
  global.BF.mixlyModuleBlockCount["yugege-maze-v2"] = 24;
})(window);
