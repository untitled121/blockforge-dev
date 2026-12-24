/**
 * 从 blocks/block-sdk.config.json 生成 IDE 积木 → blocks/car/
 */
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { execSync } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { BLOCK_SDK_CONFIG, BLOCKS_CAR_DIR } from './block-sdk-paths.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const configPath = BLOCK_SDK_CONFIG;
const outDir = BLOCKS_CAR_DIR;

const cfg = JSON.parse(readFileSync(configPath, 'utf8'));
mkdirSync(outDir, { recursive: true });

const types = Object.keys(cfg.blocks).sort();
const blockCount = types.length;

let blockBody = '';
types.forEach((type) => {
  const b = cfg.blocks[type];
  blockBody += `    Blockly.Blocks.${type} = {\n${b.blocklyInit}\n    };\n\n`;
});

const blocksOut = `/**
 * 自动生成：block-sdk.config.json → 勿手改。npm run gen:sdk-blocks
 * SDK ${cfg.sdk.version} — 用户仅见积木与 robot 调用，无 .py 源码
 */
(function (global) {
  'use strict';
${blockBody}
  global.BF = global.BF || {};
  global.BF.carApiBlockCount = ${blockCount};
  global.BF.blockSdkVersion = ${JSON.stringify(cfg.sdk.version)};
})(window);
`;

let genBody = '';
types.forEach((type) => {
  const b = cfg.blocks[type];
  genBody += `    gen.forBlock['${type}'] = function (block) {\n        ${b.codegen.replace(/\n/g, '\n        ')}\n    };\n\n`;
});

const genOut = `/**
 * 自动生成：block-sdk.config.json → 勿手改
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

const catMap = Object.fromEntries((cfg.categories || []).map((c) => [c.id, c]));

function catalogFromToolbox() {
  const cats = (cfg.toolbox || []).map((section) => {
    const meta = catMap[section.categoryId] || { name: section.categoryId, colour: '#4a90e2' };
    return {
      id: section.categoryId,
      name: meta.name,
      colour: meta.colour,
      contents: section.items.map((it) => {
        if (it.kind === 'label') return { kind: 'label', text: it.text };
        return { kind: 'block', type: it.type };
      })
    };
  });
  return cats;
}

const catalogCats = catalogFromToolbox();

const catalogOut = `/**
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

  var CAR_SDK_CATEGORIES = ${JSON.stringify(
    catalogCats.map((c) => ({ id: c.id, name: c.name, colour: c.colour, contents: c.contents })),
    null,
    2
  )};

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
  global.BF.blockSdkVersion = ${JSON.stringify(cfg.sdk.version)};
})(window);
`;

writeFileSync(join(outDir, 'blocks-api.js'), blocksOut, 'utf8');
writeFileSync(join(outDir, 'generators-api.js'), genOut, 'utf8');
writeFileSync(join(outDir, 'toolbox-categories.js'), catalogOut, 'utf8');

console.log('gen:sdk-blocks OK', blockCount, 'blocks, SDK', cfg.sdk.version);

try {
  execSync('node scripts/gen-ai-manifest.mjs', { cwd: repo, stdio: 'inherit' });
} catch (e) {
  console.warn('gen:ai-manifest skipped:', e.message);
}