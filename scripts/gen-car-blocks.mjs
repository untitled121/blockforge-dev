/**
 * 从 firmware/blocks/packages/... 生成 car/*.js（开发用；发布以 block-sdk.config 为准）。
 * 运行：npm run gen:car-blocks
 *
 * 输出 src/renderer/car/blocks-api.js
 *      src/renderer/car/generators-api.js
 *      src/renderer/car/toolbox-categories.js
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { PRIMARY_MIXLY_PKG, BLOCKS_CAR_DIR } from './block-sdk-paths.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendorRoot = PRIMARY_MIXLY_PKG;
const outDir = BLOCKS_CAR_DIR;
mkdirSync(outDir, { recursive: true });

const blockSrc = readFileSync(join(vendorRoot, 'block', 'yugege_esp32robot.js'), 'utf8');
const genSrc = readFileSync(join(vendorRoot, 'generator', 'yugege_esp32robot.js'), 'utf8');
const xmlSrc = readFileSync(join(vendorRoot, 'yugege_esp32robot.xml'), 'utf8');

const TYPE_ALIAS = { mecanum_vector_move: 'mecanum_vector' };

const CAR_CATEGORY_NAMES = {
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

function vendorTypeToBf(type) {
  let s = type.replace(/^esp32s3robot_/, '');
  if (TYPE_ALIAS[s]) s = TYPE_ALIAS[s];
  return 'bf_car_' + s;
}

function cleanLabel(s) {
  return s
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF}\uFE0F⭕]/gu, '')
    .replace(/【|】/g, '')
    .replace(/^\d+\.\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

let blocks = blockSrc
  .replace(/\(\(\)\s*=>\s*\{[\s\S]*?goog\.require[\s\S]*?\n\n/m, '')
  .replace(/Blockly\.Blocks\.esp32s3robot_/g, 'Blockly.Blocks.bf_car_');

blocks = blocks.replace(/\.appendField\("([^"]*)"/g, (_, t) => {
  return '.appendField("' + cleanLabel(t).replace(/"/g, '\\"') + '"';
});
blocks = blocks.replace(/\.appendField\('([^']*)'/g, (_, t) => {
  return ".appendField('" + cleanLabel(t).replace(/'/g, "\\'") + "'";
});
blocks = blocks.replace(/\.setTooltip\("([^"]*)"/g, (_, t) => {
  return '.setTooltip("' + cleanLabel(t).replace(/"/g, '\\"') + '"';
});

blocks = blocks.replace(/Blockly\.Blocks\.bf_car_mecanum_vector_move/g, 'Blockly.Blocks.bf_car_mecanum_vector');
blocks = blocks.replace(/esp32s3robot_mecanum_vector_move/g, 'bf_car_mecanum_vector');
blocks = blocks.replace(/type:\s*"esp32s3robot_/g, 'type: "bf_car_');
blocks = blocks.replace(/type:\s*"bf_car_mecanum_vector_move"/g, 'type: "bf_car_mecanum_vector"');

blocks = blocks.replace(/\.setCheck\(Number\)/g, ".setCheck('Number')");
blocks = blocks.replace(/\.setCheck\(String\)/g, ".setCheck('String')");
blocks = blocks.replace(/\.setCheck\(Boolean\)/g, ".setCheck('Boolean')");
blocks = blocks.replace(/\.setOutput\(true,\s*Boolean\)/g, ".setOutput(true, 'Boolean')");
blocks = blocks.replace(/\.setOutput\(true,\s*Number\)/g, ".setOutput(true, 'Number')");
blocks = blocks.replace(/\.setOutput\(true,\s*String\)/g, ".setOutput(true, 'String')");

const blockCount = (blocks.match(/Blockly\.Blocks\.bf_car_/g) || []).length;
const blockOut = `/**
 * 自动生成：小车 SDK 全量积木（${blockCount} 块）。勿手改 → npm run gen:car-blocks
 */
(function (global) {
  'use strict';
${blocks.replace(/^\}\)\(\);\s*$/m, '')}
  global.BF = global.BF || {};
  global.BF.carApiBlockCount = ${blockCount};
})(window);
`;

let genBody = genSrc
  .replace(/[\s\S]*const P = Blockly\.Python;/m, '')
  .replace(/\}\)\(\);\s*$/m, '');

genBody = genBody.replace(/const V = function \(block, name, def\) \{[\s\S]*?branchOf[\s\S]*?\};/m, '');
genBody = genBody.replace(/P\.forBlock\.esp32s3robot_(\w+)\s*=\s*function\s*\(\)\s*\{/g, "gen.forBlock['bf_car_$1'] = function (block) {");
genBody = genBody.replace(/P\.forBlock\.esp32s3robot_mecanum_vector_move/g, "gen.forBlock['bf_car_mecanum_vector_move']");
genBody = genBody.replace(/P\.valueToCode\(([^,]+),\s*([^,]+),\s*P\.ORDER_ATOMIC\)/g, 'gen.valueToCode($1, $2, NONE)');
genBody = genBody.replace(/P\.ORDER_ATOMIC/g, 'ATOMIC');
genBody = genBody.replace(/P\.statementToCode\(/g, 'gen.statementToCode(');
genBody = genBody.replace(/P\.INDENT/g, 'gen.INDENT');
genBody = genBody.replace(/return initSetup\([^,]+,\s*([\s\S]*?)\);\s*(\n|\r\n)/g, 'return $1;\n');
genBody = genBody.replace(/\bimp\(\);\s*/g, '');
genBody = genBody.replace(/\bbleImp\(\);\s*/g, '');
genBody = genBody.replace(/\bimpTime\(\);\s*/g, '');
genBody = genBody.replace(/P\.definitions_\[[^\]]+\]\s*=[^;]+;/g, '');
genBody = genBody.replace(/\bV\(this,/g, 'V(block,');
genBody = genBody.replace(/\bF\(this,/g, 'F(block,');
genBody = genBody.replace(/\bB\(this,/g, 'B(block,');
genBody = genBody.replace(/gen\.statementToCode\(this,/g, 'gen.statementToCode(block,');
genBody = genBody.replace(/gen\.valueToCode\(this,/g, 'gen.valueToCode(block,');
genBody = genBody.replace(/gen\.forBlock\['bf_car_mecanum_vector_move'\]/g, "gen.forBlock['bf_car_mecanum_vector']");

const genOut = `/**
 * 自动生成：小车 SDK 代码生成。勿手改 → npm run gen:car-blocks
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  var O = (global.Blockly && Blockly.Order) || {};
  var NONE = O.NONE != null ? O.NONE : 99;
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

  function V(block, name, def) {
    var code = gen.valueToCode(block, name, NONE);
    return code || String(def === undefined ? 0 : def);
  }
  function F(block, name, def) {
    var val = block.getFieldValue(name);
    return val != null && val !== '' ? val : String(def === undefined ? '' : def);
  }
  function B(block, name) {
    var v = String(block.getFieldValue(name));
    return (v === 'TRUE' || v === 'true' || v === '1') ? 'True' : 'False';
  }
  function call(method, args) {
    return 'robot.' + method + '(' + args.join(', ') + ')\\n';
  }
  function value(method, args) {
    return ['robot.' + method + '(' + args.join(', ') + ')', ATOMIC];
  }
  function branchOf(block, name) {
    var code = gen.statementToCode(block, name);
    return code && code.trim() ? code : gen.INDENT + 'pass\\n';
  }

${genBody}
})(window);
`;

function parseToolboxFromXml(xml) {
  const categories = [];
  const catRe = /<category[^>]*id="(ESP32S3R_\d+)"[^>]*colour="([^"]*)"[^>]*>([\s\S]*?)<\/category>/g;
  let m;
  while ((m = catRe.exec(xml))) {
    const id = m[1];
    const name = CAR_CATEGORY_NAMES[id] || id;
    const colour = m[2];
    const body = m[3];
    const contents = [];
    const labelRe = /<label text="([^"]*)"\s*\/>/g;
    let lm;
    while ((lm = labelRe.exec(body))) {
      contents.push({ kind: 'label', text: cleanLabel(lm[1]) });
    }
    const blockRe = /type="(esp32s3robot_\w+)"/g;
    let bm;
    while ((bm = blockRe.exec(body))) {
      contents.push({ kind: 'block', type: vendorTypeToBf(bm[1]) });
    }
    if (contents.length) categories.push({ id: id, name: name, colour: colour, contents: contents });
  }
  return categories;
}

const sdkCategories = parseToolboxFromXml(xmlSrc);

const catalogOut = `/**
 * 自动生成：小车 SDK 十二类（数据 + 转为工具箱 category）。勿手改 → npm run gen:car-blocks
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

  var CAR_SDK_CATEGORIES = ${JSON.stringify(sdkCategories, null, 2)};

  /** 返回 12 个与左侧栏同级的 SDK 分类节点（不含程序壳 / 寻迹 / 控制逻辑） */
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
})(window);
`;

writeFileSync(join(outDir, 'blocks-api.js'), blockOut, 'utf8');
writeFileSync(join(outDir, 'generators-api.js'), genOut, 'utf8');
writeFileSync(join(outDir, 'toolbox-categories.js'), catalogOut, 'utf8');

console.log('gen-car-blocks OK');
console.log('  blocks-api:', blockCount);
console.log('  generators-api:', (genBody.match(/gen\.forBlock\['bf_car_/g) || []).length);
console.log('  categories:', sdkCategories.length);