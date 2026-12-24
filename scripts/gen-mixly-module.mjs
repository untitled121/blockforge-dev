/**
 * 将 firmware/blocks/packages 下单个 Mixly 扩展转为 BlockForge 模块片段
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { BLOCKS_ROOT, BLOCKS_CAR_DIR } from './block-sdk-paths.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(BLOCKS_ROOT, 'modules.manifest.json'), 'utf8'));
const moduleId = process.argv[2];
const mod = manifest.modules.find((m) => m.id === moduleId);
if (!mod || mod.type !== 'mixly-package') {
  console.error('用法: node scripts/gen-mixly-module.mjs <module-id>');
  process.exit(1);
}

const pkgRoot = join(BLOCKS_ROOT, mod.packageDir, mod.mixlyFolder);
if (!existsSync(pkgRoot)) {
  console.error('包目录不存在，请先 npm run ingest:mixly-zips / npm run unpack:block-zips:', pkgRoot);
  process.exit(1);
}

const blockDir = join(pkgRoot, 'block');
const blockFile = readdirSync(blockDir).find((f) => f.endsWith('.js'));
const genFile = readdirSync(join(pkgRoot, 'generator')).find((f) => f.endsWith('.js'));
const xmlFile = join(pkgRoot, mod.xml);
const blockSrc = readFileSync(join(blockDir, blockFile), 'utf8');
const genSrc = readFileSync(join(pkgRoot, 'generator', genFile), 'utf8');
const xmlSrc = readFileSync(xmlFile, 'utf8');

function cleanLabel(s) {
  return s
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF}\uFE0F⭕]/gu, '')
    .replace(/【|】/g, '')
    .replace(/^\d+\.\s*/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function transformBlocks(src) {
  let s = src
    .replace(/\(\(\)\s*=>\s*\{[\s\S]*?goog\.require[\s\S]*?const B = Blockly\.Blocks;/m, '(function (global) {\n  \'use strict\';\n  var B = Blockly.Blocks;')
    .replace(/\}\)\(\);\s*$/m, '\n})(window);\n');
  if (!s.includes('var B = Blockly.Blocks')) {
    s = `(function (global) {\n  'use strict';\n  var B = Blockly.Blocks;\n${s}\n})(window);\n`;
  }
  s = s.replace(/\.setCheck\(Number\)/g, ".setCheck('Number')");
  s = s.replace(/\.setCheck\(String\)/g, ".setCheck('String')");
  s = s.replace(/\.setCheck\(Boolean\)/g, ".setCheck('Boolean')");
  s = s.replace(/\.setOutput\(true,\s*Boolean\)/g, ".setOutput(true, 'Boolean')");
  s = s.replace(/\.setOutput\(true,\s*Number\)/g, ".setOutput(true, 'Number')");
  s = s.replace(/\.setOutput\(true,\s*String\)/g, ".setOutput(true, 'String')");
  return s;
}

function transformGenerator(src) {
  let body = src
    .replace(/\(\(\)\s*=>\s*\{[\s\S]*?const P = Blockly\.Python;/m, '')
    .replace(/try \{[\s\S]*?ThirdParty[\s\S]*?\} catch \(e\) \{\s*\}/m, '')
    .replace(/\}\)\(\);\s*$/m, '');
  body = body.replace(/const P = Blockly\.Python;[\s\S]*?P\.forBlock = P\.forBlock \|\| \{\};/m, '');
  body = body.replace(/P\.forBlock\.(\w+)\s*=\s*function\s*\(\)\s*\{/g, "gen.forBlock['$1'] = function (block) {");
  body = body.replace(/P\.forBlock\.(\w+)\s*=\s*function\s*\(block\)\s*\{/g, "gen.forBlock['$1'] = function (block) {");
  body = body.replace(/\bP\.definitions_/g, 'gen.definitions_');
  body = body.replace(/P\.valueToCode\(([^,]+),\s*([^,]+),\s*P\.ORDER_ATOMIC\)/g, 'gen.valueToCode($1, $2, ATOMIC)');
  body = body.replace(/P\.valueToCode\(this,/g, 'gen.valueToCode(block,');
  body = body.replace(/P\.statementToCode\(this,/g, 'gen.statementToCode(block,');
  body = body.replace(/P\.ORDER_ATOMIC/g, 'ATOMIC');
  body = body.replace(/P\.INDENT/g, 'gen.INDENT');
  body = body.replace(/\bF\(this,/g, 'F(block,');
  body = body.replace(/\bV\(this,/g, 'V(block,');
  body = body.replace(/\bB\(this,/g, 'B(block,');
  body = body.replace(/\bthis\b/g, 'block');
  return body.trim();
}

function parseToolboxCategoryBody(body) {
  const contents = [];
  const catRe = /<category([^>]*)>([\s\S]*?)<\/category>/g;
  const blockRe = /type="([^"]+)"/g;
  const labelRe = /<label text="([^"]*)"\s*\/>/g;
  let stripped = body.replace(catRe, '');
  let m;
  while ((m = labelRe.exec(stripped))) {
    contents.push({ kind: 'label', text: cleanLabel(m[1]) });
  }
  while ((m = blockRe.exec(stripped))) {
    if (m[1] === 'math_number' || m[1].startsWith('variables_')) continue;
    contents.push({ kind: 'block', type: m[1] });
  }
  const catInner = /<category([^>]*)>([\s\S]*?)<\/category>/g;
  let cm;
  const subBodies = [];
  while ((cm = catInner.exec(body))) subBodies.push(cm);
  subBodies.forEach((cm) => {
    const attrs = cm[1];
    const idM = /id="([^"]*)"/.exec(attrs);
    const nameM = /name="([^"]*)"/.exec(attrs);
    const colourM = /colour="([^"]*)"/.exec(attrs);
    contents.push({
      kind: 'category',
      name: cleanLabel(nameM ? nameM[1] : idM ? idM[1] : '分类'),
      colour: colourM ? colourM[1] : '#4a90e2',
      contents: parseToolboxCategoryBody(cm[2])
    });
  });
  return contents;
}

function parseTopToolbox(xml) {
  const rootRe = /<category([^>]*)>([\s\S]*)<\/category>\s*$/m;
  const m = rootRe.exec(xml.trim());
  if (!m) return [];
  const topAttrs = m[1];
  const topName = /name="([^"]*)"/.exec(topAttrs);
  const topColour = /colour="([^"]*)"/.exec(topAttrs);
  const root = {
    moduleId: mod.id,
    name: cleanLabel(topName ? topName[1] : mod.label),
    colour: topColour ? topColour[1] : '#3f51b5',
    contents: parseToolboxCategoryBody(m[2])
  };
  return [root];
}

const outDir = join(BLOCKS_CAR_DIR, 'modules');
mkdirSync(outDir, { recursive: true });

const blocksOut = `/**
 * 自动生成 Mixly 模块：${mod.id} → npm run gen:block-modules
 */
${transformBlocks(blockSrc)}`;

const genBody = transformGenerator(genSrc);
const blockCount = (blockSrc.match(new RegExp(`B\\.${mod.blockPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g')) || []).length;
const genCount = (genBody.match(/gen\.forBlock\['/g) || []).length;

const genOut = `/**
 * 自动生成 Mixly 模块代码生成：${mod.id}
 */
(function (global) {
  'use strict';
  var gen = global.BF && global.BF.mpyGenerator;
  if (!gen) return;
  gen.definitions_ = gen.definitions_ || Object.create(null);
  var O = (global.Blockly && Blockly.Order) || {};
  var ATOMIC = O.ATOMIC != null ? O.ATOMIC : 0;

${genBody}
  global.BF = global.BF || {};
  global.BF.mixlyModuleGens = global.BF.mixlyModuleGens || {};
  global.BF.mixlyModuleGens[${JSON.stringify(mod.id)}] = ${genCount};
})(window);
`;

const toolboxNodes = parseTopToolbox(xmlSrc);
const toolboxOut = `/**
 * 自动生成 Mixly 模块工具箱：${mod.id}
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
  var nodes = ${JSON.stringify(toolboxNodes, null, 2)};
  function buildNodes() {
    return nodes.map(function (n) {
      return cat(n.name, n.colour, mapContents(n.contents || []), 'blocklyTreeRow bf-cat-mod_' + ${JSON.stringify(mod.id)});
    });
  }
  global.BF = global.BF || {};
  global.BF.mixlyModuleToolbox = global.BF.mixlyModuleToolbox || {};
  global.BF.mixlyModuleToolbox[${JSON.stringify(mod.id)}] = buildNodes;
  global.BF.mixlyModuleBlockCount = global.BF.mixlyModuleBlockCount || {};
  global.BF.mixlyModuleBlockCount[${JSON.stringify(mod.id)}] = ${blockCount};
})(window);
`;

const base = join(outDir, mod.id);
writeFileSync(base + '.blocks.js', blocksOut, 'utf8');
writeFileSync(base + '.generators.js', genOut, 'utf8');
writeFileSync(base + '.toolbox.js', toolboxOut, 'utf8');
console.log(mod.id, 'blocks~', blockCount, 'generators', genCount);