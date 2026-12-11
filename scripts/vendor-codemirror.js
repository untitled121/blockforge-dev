#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'node_modules', 'codemirror');
const dst = path.join(root, 'src', 'renderer', 'vendor', 'codemirror');

if (!fs.existsSync(src)) {
  console.error('请先执行 npm install（需要 codemirror 开发依赖）');
  process.exit(1);
}

function cp(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

cp(path.join(src, 'lib', 'codemirror.js'), path.join(dst, 'lib', 'codemirror.js'));
cp(path.join(src, 'lib', 'codemirror.css'), path.join(dst, 'lib', 'codemirror.css'));
cp(path.join(src, 'mode', 'python', 'python.js'), path.join(dst, 'mode', 'python', 'python.js'));
cp(path.join(src, 'mode', 'clike', 'clike.js'), path.join(dst, 'mode', 'clike', 'clike.js'));
cp(path.join(src, 'addon', 'edit', 'closebrackets.js'), path.join(dst, 'addon', 'edit', 'closebrackets.js'));
cp(path.join(src, 'addon', 'edit', 'matchbrackets.js'), path.join(dst, 'addon', 'edit', 'matchbrackets.js'));
cp(path.join(src, 'addon', 'selection', 'active-line.js'), path.join(dst, 'addon', 'selection', 'active-line.js'));
cp(path.join(src, 'theme', 'material-darker.css'), path.join(dst, 'theme', 'material-darker.css'));
console.log('已更新 src/renderer/vendor/codemirror');