#!/usr/bin/env node
'use strict';

/**
 * 下载 Windows 嵌入式 Python，并 pip 安装 mpremote / esptool / pyserial。
 * 产物目录：vendor/runtime/python（随 electron-builder 打进离线安装包）
 */
const child_process = require('child_process');
const fs = require('fs');
const https = require('https');
const http = require('http');
const path = require('path');
const { URL } = require('url');

const ROOT = path.join(__dirname, '..');
const RUNTIME_ROOT = path.join(ROOT, 'vendor', 'runtime');
const PYTHON_DIR = path.join(RUNTIME_ROOT, 'python');
const PYTHON_VERSION = '3.12.7';
const MANIFEST_PATH = path.join(RUNTIME_ROOT, 'manifest.json');

const PACKAGES = ['mpremote', 'esptool', 'pyserial'];

function log(msg) {
  process.stdout.write(msg + '\n');
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const go = (u) => {
      const lib = u.startsWith('https') ? https : http;
      lib.get(u, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return go(new URL(res.headers.location, u).toString());
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error('HTTP ' + res.statusCode + ' for ' + u));
        }
        res.pipe(file);
        file.on('finish', () => file.close(() => resolve(dest)));
      }).on('error', reject);
    };
    go(url);
  });
}

function run(cmd, args, opts) {
  return new Promise((resolve, reject) => {
    const child = child_process.spawn(cmd, args, {
      stdio: 'inherit',
      windowsHide: true,
      ...opts
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(cmd + ' exit ' + code));
    });
  });
}

function enableSitePackages(pythonDir) {
  const pth = fs.readdirSync(pythonDir).find((n) => n.endsWith('._pth'));
  if (!pth) throw new Error('未找到 python*._pth');
  const pthPath = path.join(pythonDir, pth);
  let text = fs.readFileSync(pthPath, 'utf8');
  const siteLine = 'Lib\\site-packages';
  if (!text.includes(siteLine)) {
    text = text.replace(/\r?\n?$/, '') + '\r\nLib\\site-packages\r\n';
  }
  text = text.replace(/#\s*import site/, 'import site');
  if (!/^import site/m.test(text)) text += 'import site\r\n';
  fs.writeFileSync(pthPath, text, 'utf8');
  const siteDir = path.join(pythonDir, 'Lib', 'site-packages');
  fs.mkdirSync(siteDir, { recursive: true });
}

async function main() {
  if (process.platform !== 'win32') {
    log('[setup-toolchain] 当前脚本仅自动安装 Windows 嵌入式 Python。');
    log('其它平台请设置 BF_PYTHON 指向已装好 mpremote/esptool 的 Python。');
    process.exit(0);
  }

  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const m = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      const pyExe = path.join(PYTHON_DIR, 'python.exe');
      const mpr = path.join(PYTHON_DIR, 'Scripts', 'mpremote.exe');
      if (m.pythonVersion === PYTHON_VERSION && fs.existsSync(pyExe) && fs.existsSync(mpr)) {
        log('[setup-toolchain] 内置工具链已就绪，跳过。');
        return;
      }
    } catch (_) { /* 重新安装 */ }
  }

  const mirror = process.env.PYTHON_EMBED_MIRROR
    || 'https://npmmirror.com/mirrors/python/' + PYTHON_VERSION + '/';
  const zipName = 'python-' + PYTHON_VERSION + '-embed-amd64.zip';
  const zipUrl = mirror + zipName;
  const altUrl = 'https://www.python.org/ftp/python/' + PYTHON_VERSION + '/' + zipName;

  fs.mkdirSync(RUNTIME_ROOT, { recursive: true });
  const zipPath = path.join(RUNTIME_ROOT, zipName);

  log('[1/4] 下载嵌入式 Python ' + PYTHON_VERSION + ' …');
  try {
    await download(zipUrl, zipPath);
  } catch (e) {
    log('镜像失败，尝试 python.org … (' + e.message + ')');
    await download(altUrl, zipPath);
  }

  log('[2/4] 解压到 vendor/runtime/python …');
  if (fs.existsSync(PYTHON_DIR)) {
    fs.rmSync(PYTHON_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(PYTHON_DIR, { recursive: true });
  await run('powershell', [
    '-NoProfile', '-Command',
    "Expand-Archive -LiteralPath '" + zipPath.replace(/'/g, "''") + "' -DestinationPath '" +
      PYTHON_DIR.replace(/'/g, "''") + "' -Force"
  ], { cwd: ROOT });
  enableSitePackages(PYTHON_DIR);

  const pyExe = path.join(PYTHON_DIR, 'python.exe');
  const getPip = path.join(RUNTIME_ROOT, 'get-pip.py');
  log('[3/4] 安装 pip …');
  await download('https://bootstrap.pypa.io/get-pip.py', getPip);
  await run(pyExe, [getPip, '--no-warn-script-location'], { cwd: PYTHON_DIR });

  log('[4/4] 安装 mpremote / esptool / pyserial …');
  const pipExe = path.join(PYTHON_DIR, 'Scripts', 'pip.exe');
  await run(pipExe, ['install', '--no-warn-script-location', 'setuptools', 'wheel'], { cwd: PYTHON_DIR });
  await run(pipExe, [
    'install', '--no-warn-script-location',
    'mpremote', 'pyserial', 'esptool>=4.7,<5'
  ], { cwd: PYTHON_DIR });

  const manifest = {
    id: 'blockforge-bundled-python',
    pythonVersion: PYTHON_VERSION,
    packages: PACKAGES,
    installedAt: new Date().toISOString()
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  try { fs.unlinkSync(zipPath); } catch (_) { /* noop */ }
  try { fs.unlinkSync(getPip); } catch (_) { /* noop */ }

  log('');
  log('内置工具链安装完成：' + PYTHON_DIR);
  log('请重新启动 BlockForge（npm start）。');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});