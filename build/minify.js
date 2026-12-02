#!/usr/bin/env node
/**
 * 线上版代码压缩 / 混淆
 * ---------------------------------------------------------------
 * 目的：公网体验版必然要下发前端脚本，浏览器端代码不可能真正隐藏。
 *   这一步不追求「绝对保密」，只做两件实事：
 *     1. 去掉注释与空白，体积降下来，首屏更快
 *     2. 局部变量名混淆，让人打开开发者工具看到的不是可读源码
 *
 * 边界：
 *   - 只处理自有代码（app/toolbox/examples/blocks/generators/boards）
 *   - vendor/ 跳过：Blockly 本身已是压缩产物，且属 Apache-2.0 公开库，无需再处理
 *   - 源码本身是 IIFE 封装 + 全局命名空间（window.BF），顶层标识符不能被改名，
 *     因此 mangle 只作用于函数作用域（terser 默认行为），跨文件引用不受影响
 *
 * 用法：node build/minify.js [--dir dist]
 */
const fs = require('fs');
const path = require('path');
const { minify } = require('terser');

const ROOT = path.join(__dirname, '..');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const DIR = path.resolve(ROOT, arg('dir', 'dist'));

// 需要处理的自有代码（相对 dist 的路径前缀）
const TARGETS = [
  'app.js',
  'toolbox.js',
  'examples.js',
  'blocks/',
  'generators/',
  'boards/boards.js'
];

// 明确跳过
const SKIP = ['vendor/', 'vendor'];

function walk(dir, base, acc) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const rel = path.relative(base, full).split(path.sep).join('/');
    if (SKIP.some((s) => rel === s || rel.startsWith(s))) continue;
    if (e.isDirectory()) walk(full, base, acc);
    else acc.push({ full, rel });
  }
  return acc;
}

function isTarget(rel) {
  return rel.endsWith('.js') && TARGETS.some((t) => (t.endsWith('/') ? rel.startsWith(t) : rel === t));
}

(async () => {
  if (!fs.existsSync(DIR)) {
    console.error('✗ 目录不存在：' + DIR);
    process.exit(1);
  }

  const files = walk(DIR, DIR, []).filter((f) => isTarget(f.rel));
  if (!files.length) {
    console.error('✗ 没有匹配到待处理文件');
    process.exit(1);
  }

  let before = 0;
  let after = 0;

  for (const f of files) {
    const src = fs.readFileSync(f.full, 'utf8');
    const bytesIn = Buffer.byteLength(src);
    before += bytesIn;

    let out;
    try {
      const res = await minify(src, {
        compress: {
          passes: 2,
          drop_debugger: true,
          // 不删 console：线上排查还要用
          drop_console: false
        },
        mangle: {
          // 顶层标识符挂全局命名空间，必须保留
          toplevel: false,
          reserved: ['BF', 'Blockly', 'BF_BOARDS']
        },
        format: {
          comments: false
        }
      });
      out = res.code;
    } catch (e) {
      console.error('✗ 处理失败：' + f.rel + ' — ' + e.message);
      process.exit(1);
    }

    if (!out || !out.trim()) {
      console.error('✗ 输出为空（保留原文件）：' + f.rel);
      continue;
    }

    fs.writeFileSync(f.full, out, 'utf8');
    const bytesOut = Buffer.byteLength(out);
    after += bytesOut;
    console.log(
      '  ' + f.rel.padEnd(28) +
      String((bytesIn / 1024).toFixed(1)).padStart(7) + ' KB → ' +
      String((bytesOut / 1024).toFixed(1)).padStart(6) + ' KB'
    );
  }

  console.log('已压缩 ' + files.length + ' 个文件');
  console.log('  合计：' + (before / 1024).toFixed(1) + ' KB → ' + (after / 1024).toFixed(1) + ' KB' +
    '（-' + (100 - (after / before) * 100).toFixed(1) + '%）');
})();
