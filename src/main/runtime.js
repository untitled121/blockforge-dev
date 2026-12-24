'use strict';

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const TOOLCHAIN_ID = 'blockforge-bundled-python';

function runtimeRoots() {
  const roots = [];
  if (process.env.BF_RUNTIME_ROOT) roots.push(process.env.BF_RUNTIME_ROOT);

  let packaged = false;
  try {
    packaged = app.isPackaged;
  } catch (_) { /* 非 Electron */ }

  // 开发态优先用仓库内 vendor/runtime，避免误命中 Electron/Node 安装目录下的空路径
  if (!packaged) {
    roots.push(path.join(process.cwd(), 'vendor', 'runtime'));
    try {
      roots.push(path.join(app.getAppPath(), 'vendor', 'runtime'));
      roots.push(path.join(app.getAppPath(), '..', 'vendor', 'runtime'));
    } catch (_) { /* noop */ }
  }

  // electron-builder extraResources → <install>/resources/vendor/runtime
  if (process.resourcesPath) {
    roots.push(path.join(process.resourcesPath, 'vendor', 'runtime'));
  }
  if (process.execPath) {
    roots.push(path.join(path.dirname(process.execPath), 'resources', 'vendor', 'runtime'));
  }
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    roots.push(path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'resources', 'vendor', 'runtime'));
  }

  if (packaged) {
    roots.push(path.join(process.cwd(), 'vendor', 'runtime'));
    try {
      roots.push(path.join(app.getAppPath(), 'vendor', 'runtime'));
      roots.push(path.join(app.getAppPath(), '..', 'vendor', 'runtime'));
    } catch (_) { /* noop */ }
  }

  const seen = new Set();
  const out = [];
  for (const r of roots) {
    if (!r) continue;
    const n = path.normalize(r);
    if (seen.has(n)) continue;
    seen.add(n);
    out.push(n);
  }
  return out;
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

function isExistingExe(filePath) {
  if (!filePath || typeof filePath !== 'string') return false;
  if (!/[\\/]/.test(filePath)) return true;
  try {
    return fs.existsSync(filePath);
  } catch (_) {
    return false;
  }
}

/** 优先内置 Python，其次有效的 BF_PYTHON，最后系统 python */
function pythonCmd() {
  const bundled = bundledPythonExe();
  if (bundled) return bundled;
  const envPy = process.env.BF_PYTHON;
  if (envPy && isExistingExe(envPy)) return envPy;
  return 'python';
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
  return !!bundledPythonExe();
}

function toolchainDebugInfo() {
  const py = bundledPythonExe();
  const mp = bundledMpremoteExe();
  let packaged = false;
  try {
    packaged = app.isPackaged;
  } catch (_) { /* noop */ }
  return {
    packaged,
    bundledReady: !!py,
    pythonExe: py,
    mpremoteExe: mp,
    searchRoots: runtimeRoots()
  };
}

module.exports = {
  TOOLCHAIN_ID,
  runtimeRoots,
  bundledPythonExe,
  bundledMpremoteExe,
  pythonCmd,
  spawnEnv,
  readManifest,
  isBundledReady,
  toolchainDebugInfo
};