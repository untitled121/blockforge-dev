/**
 * 自动生成：firmware/blocks/modules.manifest.json → npm run gen:block-modules
 */
(function (global) {
  'use strict';
  var manifest = {
  "kits": [
    {
      "id": "competition-2.2",
      "label": "竞赛一体包（推荐）",
      "description": "157 块 · 01–12 分类 · 板载 YugegeRobot",
      "modules": [
        "esp32robot-unified"
      ],
      "firmwareProfile": "car-motor-v1",
      "includesLineBlocks": true
    },
    {
      "id": "modular-base-diff",
      "label": "模块化 · 基础 + 差速",
      "description": "Mixly v2 同款组合 · DiffCar + yg_base 外设",
      "modules": [
        "yugege-base-v2",
        "yugege-diff-v2"
      ],
      "firmwareProfile": "car-modular-v2",
      "includesLineBlocks": true
    },
    {
      "id": "modular-base-mecanum",
      "label": "模块化 · 基础 + 麦轮",
      "modules": [
        "yugege-base-v2",
        "yugege-mecanum-v2"
      ],
      "firmwareProfile": "car-modular-v2",
      "includesLineBlocks": true
    },
    {
      "id": "modular-base-maze",
      "label": "模块化 · 基础 + 迷宫",
      "modules": [
        "yugege-base-v2",
        "yugege-maze-v2"
      ],
      "firmwareProfile": "car-modular-v2",
      "includesLineBlocks": true
    }
  ],
  "exclusiveGroups": {
    "chassis": [
      "yugege-diff-v2",
      "yugege-mecanum-v2",
      "yugege-maze-v2"
    ]
  },
  "modules": [
    {
      "id": "esp32robot-unified",
      "type": "builtin",
      "label": "竞赛一体 SDK 2.2",
      "role": "preset"
    },
    {
      "id": "yugege-base-v2",
      "type": "mixly-package",
      "label": "Base 核心外设",
      "role": "foundation"
    },
    {
      "id": "yugege-diff-v2",
      "type": "mixly-package",
      "label": "Diff 双轮差速",
      "role": "chassis"
    },
    {
      "id": "yugege-mecanum-v2",
      "type": "mixly-package",
      "label": "Mecanum 麦轮",
      "role": "chassis"
    },
    {
      "id": "yugege-maze-v2",
      "type": "mixly-package",
      "label": "Maze 迷宫 DRV8837",
      "role": "chassis"
    }
  ]
};

  var STORAGE_KEY = 'bf.carBlockKit';

  function getStoredKitId(boardId) {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.boardId === boardId && o.kitId) return o.kitId;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function resolveKit(board) {
    var kits = manifest.kits || [];
    var def = (board && board.defaultBlockKit) || (kits[0] && kits[0].id) || 'competition-2.2';
    var id = (board && board.id && getStoredKitId(board.id)) || def;
    var kit = kits.find(function (k) { return k.id === id; });
    return kit || kits[0];
  }

  function setActiveKit(boardId, kitId) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ boardId: boardId, kitId: kitId }));
    } catch (e) { /* ignore */ }
  }

  function buildModularToolbox(kit) {
    var nodes = [];
    (kit.modules || []).forEach(function (mid) {
      if (mid === 'esp32robot-unified') return;
      var fn = global.BF.mixlyModuleToolbox && global.BF.mixlyModuleToolbox[mid];
      if (fn) nodes = nodes.concat(fn());
    });
    return nodes;
  }

  global.BF = global.BF || {};
  global.BF.CAR_BLOCK_KITS = manifest;
  global.BF.CAR_MODULE_SCRIPTS = [
  "car/modules/yugege-base-v2.blocks.js",
  "car/modules/yugege-base-v2.generators.js",
  "car/modules/yugege-base-v2.toolbox.js",
  "car/modules/yugege-diff-v2.blocks.js",
  "car/modules/yugege-diff-v2.generators.js",
  "car/modules/yugege-diff-v2.toolbox.js",
  "car/modules/yugege-mecanum-v2.blocks.js",
  "car/modules/yugege-mecanum-v2.generators.js",
  "car/modules/yugege-mecanum-v2.toolbox.js",
  "car/modules/yugege-maze-v2.blocks.js",
  "car/modules/yugege-maze-v2.generators.js",
  "car/modules/yugege-maze-v2.toolbox.js"
];
  global.BF.resolveCarBlockKit = resolveKit;
  global.BF.setCarBlockKit = setActiveKit;
  global.BF.buildModularToolbox = buildModularToolbox;
})(window);
