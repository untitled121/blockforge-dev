#!/usr/bin/env node
/**
 * import-mixly.js — 把 Mixly 第三方积木包（宇哥哥 yugege）适配并导入 BlockForge。
 *
 * 用法：node build/import-mixly.js <解压后的 Mixly 包目录>
 * 输入：<dir>/yugege_{base,diff,maze,mecanum}/  (config.json + *.xml + block/*.js + generator/*.js + lib/)
 * 输出：packages/yugege_<name>/ 下的 blocks.js / generator.js / lib/ / package.json
 *
 * 以后 Mixly 库更新时，重跑本脚本即可重新生成 packages/ 内容（流程化）。
 */
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2] || 'D:/25991/mixly/_mixly_analysis';
const DST = path.join(__dirname, '..', 'packages');
const PKGS = ['base', 'diff', 'maze', 'mecanum'];

/* ---------- 适配 ---------- */

function adaptBlock(src) {
  let s = src.replace(/[ \t]*goog\.require\([^)]*\);\r?\n/g, '');
  // Mixly 把 Number/String/Boolean 当作类型常量使用，但在标准 JS 里它们是原生构造函数，
  // 必须还原成字符串字面量，否则 Blockly 的 setCheck/setOutput 类型检查会全部失败
  // （表现为 flyout 里积木显示不全、无法拖拽连接、代码生成错乱）。
  s = s.replace(/\.setCheck\(Number\)/g, ".setCheck('Number')");
  s = s.replace(/\.setCheck\(String\)/g, ".setCheck('String')");
  s = s.replace(/\.setCheck\(Boolean\)/g, ".setCheck('Boolean')");
  s = s.replace(/\.setOutput\(true,\s*Number\)/g, ".setOutput(true, 'Number')");
  s = s.replace(/\.setOutput\(true,\s*Boolean\)/g, ".setOutput(true, 'Boolean')");
  s = s.replace(/\.setOutput\(true,\s*String\)/g, ".setOutput(true, 'String')");
  return s;
}

function adaptGenerator(src) {
  let s = src.replace(/[ \t]*goog\.require\([^)]*\);\r?\n/g, '');
  s = s.replace(
    /\r?\n[ \t]*if \(typeof goog !== 'undefined' && goog\.require\) \{\s*\r?\n[ \t]*try \{ goog\.require\('path'\); \} catch \(e\) \{\}\s*\r?\n[ \t]*\}/,
    ''
  );
  s = s.replace(/(\r?\n[ \t]*try \{\s*\r?\n(?:.*\r?\n)*?[ \t]*\} catch \(e\) \{\})/, '');
  // 若有 RTOS 后台任务计数器 _taskSeq，注入重置钩子，避免函数名跨多次生成累加
  if (s.includes('_taskSeq')) {
    s = s.replace(/\}\)\(\);\s*$/, "    P.resetTaskSeq = function () { _taskSeq = 0; };\n})();");
  }
  return s;
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const sp = path.join(src, e.name);
    const dp = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(sp, dp);
    else fs.copyFileSync(sp, dp);
  }
}

/* ---------- XML 工具箱解析 ---------- */

function toNum(s) {
  const t = String(s).trim();
  if (t !== '' && !isNaN(Number(t))) return Number(t);
  return s;
}

function parseToolbox(xml) {
  const x = String(xml).replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->/g, '');

  // 1) 收集 category 开闭事件，栈配对构建树
  const events = [];
  const openRe = /<category\s+id="([^"]+)"\s+name="([^"]+)"\s+colour="([^"]+)"\s*>/g;
  const closeRe = /<\/category>/g;
  let m;
  while ((m = openRe.exec(x))) events.push({ pos: m.index, endPos: m.index + m[0].length, type: 'open', id: m[1], name: m[2], colour: m[3] });
  while ((m = closeRe.exec(x))) events.push({ pos: m.index, type: 'close' });
  events.sort((a, b) => a.pos - b.pos);

  const roots = [];
  const stack = [];
  for (const ev of events) {
    if (ev.type === 'open') {
      const node = { id: ev.id, name: ev.name, colour: ev.colour, start: ev.endPos, end: 0, subCats: [], items: [] };
      if (stack.length === 0) roots.push(node);
      else stack[stack.length - 1].subCats.push(node);
      stack.push(node);
    } else {
      stack.pop().end = ev.pos;
    }
  }

  // 2) 解析每个 category 的直接 block/label（跳过嵌套 category）
  function parseItems(node) {
    const inner = x.slice(node.start, node.end).replace(/<category[\s\S]*?<\/category>/g, '');
    const out = [];
    const itemRe = /<block\s+type="([^"]+)"\s*\/>|<block\s+type="([^"]+)"\s*>([\s\S]*?)<\/block>|<label\s+text="([^"]*)"\s*\/>/g;
    let m;
    while ((m = itemRe.exec(inner))) {
      if (m[4] !== undefined) {
        out.push({ kind: 'label', text: m[4] });
      } else if (m[1] !== undefined) {
        out.push({ kind: 'block', type: m[1], fields: {}, inputs: {} });
      } else {
        const body = m[3] || '';
        const fields = {};
        const inputs = {};
        // value + shadow（可含 field）
        const valueRe = /<value\s+name="([^"]+)">\s*<shadow\s+type="([^"]+)">([\s\S]*?)<\/shadow>\s*<\/value>/g;
        let vm;
        while ((vm = valueRe.exec(body))) {
          const sf = {};
          const sfRe = /<field\s+name="([^"]+)">([^<]*)<\/field>/g;
          let sm;
          while ((sm = sfRe.exec(vm[3]))) sf[sm[1]] = vm[2] === 'math_number' ? toNum(sm[2]) : sm[2];
          inputs[vm[1]] = { shadow: { type: vm[2], fields: sf } };
        }
        // block 直接 field（dropdown/text 等，保留字符串）
        const body2 = body.replace(valueRe, '');
        const fieldRe = /<field\s+name="([^"]+)">([^<]*)<\/field>/g;
        while ((vm = fieldRe.exec(body2))) fields[vm[1]] = vm[2];
        out.push({ kind: 'block', type: m[2], fields: fields, inputs: inputs });
      }
    }
    node.items = out;
    for (const sc of node.subCats) parseItems(sc);
  }

  roots.forEach(parseItems);
  return roots;
}

/* 主分类 + 子分类 → 扁平化（子分类提升为顶层） */
function flatten(roots) {
  const out = [];
  for (const r of roots) {
    if (r.subCats.length) {
      for (const sc of r.subCats) out.push({ id: sc.id, name: sc.name, colour: sc.colour, contents: sc.items });
    } else {
      out.push({ id: r.id, name: r.name, colour: r.colour, contents: r.items });
    }
  }
  return out;
}

/* ---------- 主流程 ---------- */

for (const p of PKGS) {
  const name = 'yugege_' + p;
  const srcDir = path.join(SRC, name);
  if (!fs.existsSync(srcDir)) { console.warn('跳过（不存在）: ' + srcDir); continue; }

  const cfg = JSON.parse(fs.readFileSync(path.join(srcDir, 'config.json'), 'utf8'));
  const xml = fs.readFileSync(path.join(srcDir, name + '.xml'), 'utf8');

  const blockSrc = fs.readFileSync(path.join(srcDir, 'block', name + '.js'), 'utf8');
  const genSrc = fs.readFileSync(path.join(srcDir, 'generator', name + '.js'), 'utf8');

  const dstDir = path.join(DST, name);
  fs.mkdirSync(dstDir, { recursive: true });

  fs.writeFileSync(path.join(dstDir, 'blocks.js'), adaptBlock(blockSrc));
  fs.writeFileSync(path.join(dstDir, 'generator.js'), adaptGenerator(genSrc));
  copyDir(path.join(srcDir, 'lib'), path.join(dstDir, 'lib'));

  // 同时把驱动库复制到 GuJian/drivers（「同步驱动」会递归上传到板子），跳过 boot.py 保留固件自带
  const driversDir = path.join(DST, '..', 'GuJian', 'drivers');
  fs.mkdirSync(driversDir, { recursive: true });
  for (const e of fs.readdirSync(path.join(srcDir, 'lib'), { withFileTypes: true })) {
    if (e.name === 'boot.py') continue;
    const sp = path.join(srcDir, 'lib', e.name);
    const dp = path.join(driversDir, e.name);
    if (e.isDirectory()) copyDir(sp, dp);
    else fs.copyFileSync(sp, dp);
  }

  const categories = flatten(parseToolbox(xml));

  const manifest = {
    name: cfg.name,
    title: cfg.title,
    version: cfg.version,
    author: cfg.author,
    description: cfg.description,
    blocks: 'blocks.js',
    generator: 'generator.js',
    lib: 'lib',
    categories: categories
  };
  fs.writeFileSync(path.join(dstDir, 'package.json'), JSON.stringify(manifest, null, 2) + '\n');

  const blockCount = categories.reduce((n, c) => n + c.contents.filter((i) => i.kind === 'block').length, 0);
  console.log(`✓ ${name}: ${categories.length} 个分类 / ${blockCount} 个积木`);
}
console.log('DONE');
