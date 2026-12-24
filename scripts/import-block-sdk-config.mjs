/**
 * 从伙伴交付源（或当前 car/*.js）导入 block-sdk.config.json
 * 仅保存对外 api + blockly/codegen 片段，不含 on-device .py
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { BLOCK_SDK_CONFIG, PRIMARY_MIXLY_PKG, BLOCKS_ROOT, BLOCKS_CAR_DIR } from './block-sdk-paths.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const configPath = BLOCK_SDK_CONFIG;
const vendorRoot = PRIMARY_MIXLY_PKG;

const CAT_ID = {
  ESP32S3R_01: '01-system',
  ESP32S3R_02: '02-diff',
  ESP32S3R_03: '03-skid',
  ESP32S3R_04: '04-mecanum',
  ESP32S3R_05: '05-maze',
  ESP32S3R_06: '06-imu',
  ESP32S3R_07: '07-color',
  ESP32S3R_08: '08-radio',
  ESP32S3R_09: '09-motor',
  ESP32S3R_10: '10-oled',
  ESP32S3R_11: '11-tof',
  ESP32S3R_12: '12-ring'
};

const CAT_NAMES = {
  ESP32S3R_01: '01 · 系统与板载',
  ESP32S3R_02: '02 · 双轮差速',
  ESP32S3R_03: '03 · 四轮滑移',
  ESP32S3R_04: '04 · 麦轮全向',
  ESP32S3R_05: '05 · 迷宫 DRV8837',
  ESP32S3R_06: '06 · 陀螺仪姿态',
  ESP32S3R_07: '07 · 颜色识别',
  ESP32S3R_08: '08 · 无线遥控',
  ESP32S3R_09: '09 · 电机执行',
  ESP32S3R_10: '10 · OLED 界面',
  ESP32S3R_11: '11 · TOF 测距',
  ESP32S3R_12: '12 · RGB 灯环'
};

function readSdkVersion() {
  const paths = [
    join(repo, 'firmware/SDK_VERSION.json'),
    join(repo, 'firmware/on-device/SDK_VERSION.json')
  ];
  for (const p of paths) {
    try {
      const j = JSON.parse(readFileSync(p, 'utf8'));
      if (j.version) return j.version;
    } catch {
      /* try next */
    }
  }
  return '0.0.0';
}

function parseToolbox(xml) {
  const toolbox = [];
  const typeToCategory = {};
  const re = /<category[^>]*id="(ESP32S3R_\d+)"[^>]*colour="([^"]*)"[^>]*>([\s\S]*?)<\/category>/g;
  let m;
  while ((m = re.exec(xml))) {
    const espId = m[1];
    const categoryId = CAT_ID[espId];
    if (!categoryId) continue;
    const items = [];
    const body = m[3];
    let lm;
    const labelRe = /<label text="([^"]*)"\s*\/>/g;
    while ((lm = labelRe.exec(body))) {
      const text = lm[1].replace(/[\u{1F300}-\u{1FAFF}]/gu, '').trim();
      items.push({ kind: 'label', text });
    }
    const blockRe = /type="(esp32s3robot_\w+)"/g;
    let bm;
    while ((bm = blockRe.exec(body))) {
      let t = bm[1].replace(/^esp32s3robot_/, 'bf_car_');
      if (t === 'bf_car_mecanum_vector_move') t = 'bf_car_mecanum_vector';
      items.push({ kind: 'block', type: t });
      typeToCategory[t] = categoryId;
    }
    toolbox.push({ categoryId, items });
  }
  return { toolbox, typeToCategory };
}

function splitBlockInits(blocksJs) {
  const map = {};
  const re = /Blockly\.Blocks\.(bf_car_\w+)\s*=\s*\{([\s\S]*?)\n    \};/g;
  let m;
  while ((m = re.exec(blocksJs))) {
    let chunk = m[2].trimEnd();
    // 伙伴/ gen-car-blocks 已含 init；勿再包一层（否则 gen:sdk-blocks 会 SyntaxError，工具箱 01–12 全空）
    if (!/init:\s*function\s*\(\)/.test(chunk)) {
      chunk = `init: function () {\n${chunk.trim()}\n    }`;
    }
    map[m[1]] = chunk;
  }
  return map;
}

function splitCodegen(genJs) {
  const map = {};
  const chunks = genJs.split(/gen\.forBlock\['(bf_car_\w+)'\]/);
  for (let i = 1; i < chunks.length; i += 2) {
    const type = chunks[i];
    let body = chunks[i + 1] || '';
    const end = body.indexOf('\n    };');
    if (end >= 0) body = body.slice(0, end);
    body = body.replace(/^\s*=\s*function\s*\(block\)\s*\{/, '').trim();
    map[type] = body;
  }
  return map;
}

function inferRole(codegen) {
  if (!codegen) return 'statement';
  if (/return\s*\[/.test(codegen) || /return value\(/.test(codegen)) return 'value';
  return 'statement';
}

function inferApi(codegen) {
  if (!codegen) return '(unknown)';
  const call = codegen.match(/call\('([^']+)'/);
  if (call) return 'robot.' + call[1] + '(...)';
  const val = codegen.match(/value\('([^']+)'/);
  if (val) return 'robot.' + val[1] + '(...)';
  const rob = codegen.match(/return\s*"robot\.([^"(]+)/);
  if (rob) return 'robot.' + rob[1] + '(...)';
  if (codegen.includes('install_drivers') || codegen.length > 400) return '(multi-line setup)';
  return '(stmt)';
}

function inferColour(blocklyInit) {
  const c = blocklyInit && blocklyInit.match(/setColour\(["']([^"']+)["']\)/);
  return c ? c[1] : '#4a90e2';
}

// 确保 car/*.js 与 mixly 同步
if (existsSync(vendorRoot)) {
  execSync('node scripts/gen-car-blocks.mjs', { cwd: repo, stdio: 'inherit' });
}

const blocksJs = readFileSync(join(BLOCKS_CAR_DIR, 'blocks-api.js'), 'utf8');
const genJs = readFileSync(join(BLOCKS_CAR_DIR, 'generators-api.js'), 'utf8');
const xml = existsSync(join(vendorRoot, 'yugege_esp32robot.xml'))
  ? readFileSync(join(vendorRoot, 'yugege_esp32robot.xml'), 'utf8')
  : '';

const blockInits = splitBlockInits(blocksJs);
const codegens = splitCodegen(genJs);
const { toolbox, typeToCategory } = xml ? parseToolbox(xml) : { toolbox: [], typeToCategory: {} };

const categories = Object.entries(CAT_NAMES).map(([esp, name]) => ({
  id: CAT_ID[esp],
  name,
  colour: toolbox.find((t) => t.categoryId === CAT_ID[esp]) ? undefined : '#4a90e2'
}));
categories.forEach((c) => {
  const tb = toolbox.find((t) => t.categoryId === c.id);
  if (tb && tb.items.length) {
    const blockType = tb.items.find((i) => i.kind === 'block');
    if (blockType) {
      const init = blockInits[blockType.type];
      if (init) c.colour = inferColour(init);
    }
  }
});
categories.forEach((c) => {
  if (!c.colour) c.colour = '#4a90e2';
});

const blocks = {};
for (const type of Object.keys(blockInits)) {
  const codegen = codegens[type] || '';
  blocks[type] = {
    type,
    role: inferRole(codegen),
    api: inferApi(codegen),
    colour: inferColour(blockInits[type]),
    categoryId: typeToCategory[type] || '01-system',
    blocklyInit: blockInits[type],
    codegen
  };
}

const config = {
  schemaVersion: 1,
  sdk: {
    version: readSdkVersion(),
    firmwareProfile: 'car-motor-v1',
    python: {
      importFrom: 'yugege_robot',
      importClass: 'YugegeRobot',
      instance: 'robot = YugegeRobot()'
    },
    notes: '库实现位于固件内，用户不可见；本 config 仅描述积木与 robot 公开 API。'
  },
  categories,
  toolbox,
  blocks
};

writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
console.log('Wrote', configPath, 'blocks:', Object.keys(blocks).length);