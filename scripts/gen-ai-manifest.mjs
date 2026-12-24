/**
 * 从 blocks/block-sdk.config.json 生成：
 *   - blocks/agent/driver-api.manifest.json
 *   - blocks/ai/driver-api-manifest.js + block-registry.js
 *
 * npm run gen:ai-manifest  （gen:sdk-blocks 结束时会自动调用）
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { BLOCK_SDK_CONFIG, BLOCKS_ROOT, BLOCKS_AI_DIR } from './block-sdk-paths.mjs';

const cfg = JSON.parse(readFileSync(BLOCK_SDK_CONFIG, 'utf8'));

const AGENT_DIR = join(BLOCKS_ROOT, 'agent');
const AI_DIR = BLOCKS_AI_DIR;

/** 能力分组（Agent 先选型再选积木）；requiresInit 表示是否需要 bf_car_init */
const CAPABILITIES = [
  {
    id: 'onboard_rgb',
    title: '板载状态 RGB（单颗）',
    python: 'robot.set_preset / robot.set_rgb_color',
    blockTypes: ['bf_car_rgb_preset', 'bf_car_set_rgb_color', 'bf_car_rgb_celebrate'],
    requiresInit: false,
    note: '不是外接灯环；亮灯勿用 bf_car_init'
  },
  {
    id: 'ring_ws2812',
    title: '外接 WS2812 圆环',
    python: 'robot.init_ring 后 ring_*',
    blockTypes: ['bf_car_ring_init', 'bf_car_ring_fill_preset', 'bf_car_ring_fill_rgb'],
    requiresInit: false,
    note: '须 init_ring；与 set_preset 不同'
  },
  {
    id: 'chassis',
    title: '底盘 / 电机 / 麦轮等',
    python: 'robot.init 后各底盘块',
    blockTypes: ['bf_car_init', 'bf_car_mecanum_vector', 'bf_car_mecanum_all_stop'],
    requiresInit: true,
    note: '需要 bf_car_setup 内 bf_car_init'
  }
];

const AGENT_NOTES = {
  bf_car_init:
    '仅电机/麦轮/传感器场景；板载 RGB 或仅亮灯禁止使用（会卡 IMU 初始化）',
  bf_car_rgb_preset: '板载单颗状态灯；无需 bf_car_init',
  bf_car_ring_init: '外接灯环数据线；须先于 ring_fill'
};

const SHELL_BLOCKS = [
  { type: 'bf_car_setup', api: '(结构块)', role: 'hat', categoryId: 'program', label: '启动时执行一次' },
  { type: 'bf_car_forever', api: 'while True:', role: 'hat', categoryId: 'program', label: '重复执行' },
  { type: 'bf_car_sleep_ms', api: 'time.sleep_ms(MS)', role: 'stmt', categoryId: 'program', label: '延时(毫秒)' }
];

function extractTooltip(blocklyInit) {
  if (!blocklyInit) return '';
  const m = String(blocklyInit).match(/setTooltip\(\s*["']((?:\\.|[^"'])*)["']\s*\)/);
  return m ? m[1].replace(/\\n/g, ' ').replace(/\\"/g, '"') : '';
}

function extractFirstLabel(blocklyInit) {
  if (!blocklyInit) return '';
  const m = String(blocklyInit).match(/appendField\(\s*["']([^"']+)["']/);
  return m ? m[1] : '';
}

function categoryName(categoryId) {
  const c = (cfg.categories || []).find((x) => x.id === categoryId);
  return c ? c.name : categoryId || '';
}

const blockEntries = [];
const apiSurface = [];

Object.keys(cfg.blocks || {})
  .sort()
  .forEach((type) => {
    const b = cfg.blocks[type];
    const entry = {
      type,
      api: b.api || '',
      role: b.role || 'stmt',
      categoryId: b.categoryId || '',
      categoryName: categoryName(b.categoryId),
      label: extractFirstLabel(b.blocklyInit),
      tooltip: extractTooltip(b.blocklyInit),
      agentNote: b.agentNote || AGENT_NOTES[type] || ''
    };
    blockEntries.push(entry);
    apiSurface.push({
      type,
      python: b.api || '(stmt)',
      role: b.role || 'stmt',
      chassis: type.includes('mecanum_') ? 'mecanum' : type.includes('diff_') ? 'diff' : type.includes('skid_') ? 'skid' : type.includes('maze_') ? 'maze' : undefined
    });
  });

SHELL_BLOCKS.forEach((s) => {
  if (!blockEntries.find((e) => e.type === s.type)) {
    blockEntries.push({ ...s, tooltip: '', agentNote: '', categoryName: '程序结构' });
    apiSurface.push({ type: s.type, python: s.api, role: s.role });
  }
});

const driverManifest = {
  schemaVersion: 1,
  kind: 'driver',
  generatedFrom: 'blocks/block-sdk.config.json',
  sdk: cfg.sdk || {},
  capabilities: CAPABILITIES,
  categories: cfg.categories || [],
  blocks: blockEntries,
  agentRules: [
    '驱动类：用 workspace 积木 JSON，Python 由 IDE 生成',
    '板载 RGB：bf_car_forever + bf_car_rgb_preset，禁止 bf_car_init',
    '用户说「不调用库」：输出 {"code":"..."} 裸机脚本，勿用 yugege 积木',
    '工具类（激活/烧录）见 agent/tool-api.manifest.json'
  ]
};

mkdirSync(AGENT_DIR, { recursive: true });
writeFileSync(
  join(AGENT_DIR, 'driver-api.manifest.json'),
  JSON.stringify(driverManifest, null, 2),
  'utf8'
);

const types = blockEntries.map((e) => e.type);
const blockMeta = {};
blockEntries.forEach((e) => {
  if (e.agentNote || e.label) {
    blockMeta[e.type] = {
      note: e.agentNote || '',
      category: e.categoryName,
      role: e.role
    };
  }
});

function jsModule(varName, payload) {
  return `/**
 * 自动生成：block-sdk.config.json → npm run gen:ai-manifest
 */
(function (global) {
  'use strict';
  var DATA = ${JSON.stringify(payload, null, 2)};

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
    return lines.join('\\n');
  }

  global.BF = global.BF || {};
  global.BF.${varName} = {
    data: DATA,
    formatForPrompt: formatForPrompt
  };
})(window);
`;
}

writeFileSync(join(AI_DIR, 'driver-api-manifest.js'), jsModule('aiDriverManifest', driverManifest), 'utf8');

const registryOut = `/**
 * 自动生成：与 driver-api.manifest 同源。npm run gen:ai-manifest
 */
(function (global) {
  'use strict';

  var CAR_BLOCK_TYPES = ${JSON.stringify(types, null, 2)};
  var API_SURFACE = ${JSON.stringify(apiSurface, null, 2)};
  var BLOCK_META = ${JSON.stringify(blockMeta, null, 2)};
  var PLATFORM_CAPABILITIES = ${JSON.stringify(CAPABILITIES, null, 2)};

  global.BF = global.BF || {};
  global.BF.aiBlockRegistry = {
    carBlockTypes: CAR_BLOCK_TYPES,
    apiSurface: API_SURFACE,
    blockMeta: BLOCK_META,
    platformCapabilities: PLATFORM_CAPABILITIES,
    driverManifestPath: 'blocks/agent/driver-api.manifest.json',
    generatedAt: ${JSON.stringify(new Date().toISOString().slice(0, 10))}
  };
})(window);
`;

writeFileSync(join(AI_DIR, 'block-registry.js'), registryOut, 'utf8');

console.log(
  'gen:ai-manifest OK',
  blockEntries.length,
  'blocks → agent/driver-api.manifest.json + ai/driver-api-manifest.js'
);