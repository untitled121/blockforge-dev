#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const py = path.join(ROOT, 'vendor', 'runtime', 'python', 'python.exe');
const mp = path.join(ROOT, 'vendor', 'runtime', 'python', 'Scripts', 'mpremote.exe');
const flash = path.join(ROOT, 'firmware', 'tools', 'flash_auto.py');

const FW16_CANDIDATES = ['firmware_16.bin', 'firmware_sc.bin', 'firmware_N8R16.bin'];
const FW8_CANDIDATES = ['firmware_8.bin', 'firmware_sc_8.bin', 'firmware_N8R8.bin'];

function firstExisting(names) {
  for (const n of names) {
    const p = path.join(ROOT, 'firmware', n);
    if (fs.existsSync(p)) return n;
  }
  return null;
}

const missing = [];
if (!fs.existsSync(py)) missing.push('vendor/runtime/python/python.exe（先 npm run setup:toolchain）');
if (!fs.existsSync(mp)) missing.push('vendor/runtime/python/Scripts/mpremote.exe');
if (!firstExisting(FW16_CANDIDATES)) {
  missing.push('firmware/firmware_16.bin（或兼容名 firmware_sc.bin）');
}
if (!firstExisting(FW8_CANDIDATES)) {
  missing.push('firmware/firmware_8.bin（或兼容名 firmware_sc_8.bin）');
}
if (!fs.existsSync(flash)) missing.push('firmware/tools/flash_auto.py');

if (missing.length) {
  console.error('[dist] 打包前检查未通过：');
  missing.forEach((m) => console.error('  - ' + m));
  process.exit(1);
}
console.log('[dist] 离线安装包依赖已就绪（内置 Python + firmware/）');