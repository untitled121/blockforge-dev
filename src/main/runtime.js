'use strict';

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const TOOLCHAIN_ID = 'blockforge-bundled-python';

function runtimeRoots() {
  const roots = [];
  if (process.env.BF_RUNTIME_ROOT) roots.push(process.env.BF_RUNTIME_ROOT);
  roots.push(path.join(process.cwd(), 'vendor', 'runtime'));
  try {
    // 打包版：extraResources 位于 process.resourcesPath/vendor/runtime（首选）
    roots.push(path.join(process.resourcesPath, 'vendor', 'runtime'));
    roots.push(path.join(app.getAppPath(), 'vendor', 'runtime'));
    roots.push(path.join(app.getAppPath(), '..', 'vendor', 'runtime'));
  } catch (_) { /* noop — 非 Electron 环境 */ }
  return roots;
}

function pythonHome(root) {
  if (process.platform === 'win32') {
    return path.join(root, 'python');
  }
  return path.join(root, 'python');
}

function bundledPythonExe() {
  for (const root of runtimeRoots()) {
    const exe = path.join(pythonHome(root), 'python.exe');
    if (fs.existsSync(exe)) return exe;
    const unix = path.join(pythonHome(root), 'bin', 'python3');
    if (fs.existsSync(unix)) return unix;
  }
  return null;
}

function bundledMpremoteExe() {
  const py = bundledPythonExe();
  if (!py) return null;
  const dir = path.dirname(py);
  if (process.platform === 'win32') {
    const exe = path.join(dir, 'Scripts', 'mpremote.exe');
    if (fs.existsSync(exe)) return exe;
  }
  const unix = path.join(dir, 'bin', 'mpremote');
  if (fs.existsSync(unix)) return unix;
  return null;
}

/** 优先内置 Python，其次 BF_PYTHON，最后系统 python */
function pythonCmd() {
  return process.env.BF_PYTHON || bundledPythonExe() || 'python';
}

function spawnEnv() {
  const base = { ...process.env, PYTHONIOENCODING: 'utf-8' };
  const py = bundledPythonExe();
  if (!py) return base;
  const home = path.dirname(py);
  const extra = process.platform === 'win32'
    ? [path.join(home, 'Scripts'), home]
    : [path.join(home, 'bin'), home];
  const prefix = extra.join(path.delimiter);
  base.PATH = prefix + (base.PATH ? path.delimiter + base.PATH : '');
  base.BF_BUNDLED_PYTHON = py;
  return base;
}

function readManifest() {
  for (const root of runtimeRoots()) {
    const f = path.join(root, 'manifest.json');
    try {
      if (fs.existsSync(f)) {
        return { ...JSON.parse(fs.readFileSync(f, 'utf8')), root };
      }
    } catch (_) { /* noop */ }
  }
  return null;
}

function isBundledReady() {
  const py = bundledPythonExe();
  if (!py) return false;
  const mp = bundledMpremoteExe();
  if (mp) return true;
  return false;
}

module.exports = {
  TOOLCHAIN_ID,
  runtimeRoots,
  bundledPythonExe,
  bundledMpremoteExe,
  pythonCmd,
  spawnEnv,
  readManifest,
  isBundledReady
};