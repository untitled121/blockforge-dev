/**
 * 把 boards/*.json 汇总成前端可直接 <script> 加载的 boards.js
 * 用法：node build/gen-boards.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'boards');

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
const boards = files.map((f) => {
  const data = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (!data.id || !data.name) {
    throw new Error('板卡描述缺少必要字段（id/name）：' + f);
  }
  const rt = data.runtime || (data.fqbn ? 'arduino' : '');
  if (rt === 'arduino' && !data.fqbn) {
    throw new Error('Arduino 板卡缺少 fqbn：' + f);
  }
  if (rt === 'micropython' && !data.firmwareProfile) {
    throw new Error('MicroPython 板卡缺少 firmwareProfile：' + f);
  }
  return data;
});

boards.sort(function (a, b) {
  if (a.id === 'esp32s3-car') return -1;
  if (b.id === 'esp32s3-car') return 1;
  return String(a.name).localeCompare(String(b.name), 'zh-CN');
});

const header = '/* 本文件由 build/gen-boards.js 自动生成，请勿手改。\n' +
  ' * 新增板卡：在 boards/ 下放一个 json，然后执行 npm run gen:boards\n' +
  ' */\n';

fs.writeFileSync(
  path.join(dir, 'boards.js'),
  header + 'window.BF_BOARDS = ' + JSON.stringify(boards, null, 2) + ';\n',
  'utf8'
);

console.log('已生成 boards.js，共 ' + boards.length + ' 块板卡：' +
  boards.map((b) => b.id).join(', '));
