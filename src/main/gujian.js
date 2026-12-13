'use strict';

const { spawn } = require('child_process');
const path = require('path');
const { app } = require('electron');
const runtime = require('./runtime');

function gujianRoot() {
  const candidates = [
    path.join(process.cwd(), 'GuJian'),
    path.join(process.resourcesPath, 'GuJian'),
    path.join(app.getAppPath(), 'GuJian'),
    path.join(app.getAppPath(), '..', 'GuJian')
  ];
  for (const p of candidates) {
    try {
      if (require('fs').existsSync(path.join(p, 'flash_auto.py'))) return p;
    } catch (_) { /* noop */ }
  }
  return candidates[0];
}

function pythonCmd() {
  return runtime.pythonCmd();
}

function runPython(scriptName, args, sendLog, timeoutMs) {
  return new Promise((resolve) => {
    const root = gujianRoot();
    const script = path.join(root, scriptName);
    const cmd = pythonCmd();
    const child = spawn(cmd, [script, ...args], {
      cwd: root,
      windowsHide: true,
      env: runtime.spawnEnv()
    });
    let out = '';
    const push = (t) => { out += t; if (sendLog) sendLog(t); };
    const timer = setTimeout(() => {
      try { child.kill(); } catch (_) { /* noop */ }
      push('\n[超时已终止]\n');
    }, timeoutMs || 15 * 60 * 1000);

    child.stdout.on('data', (d) => push(d.toString('utf8')));
    child.stderr.on('data', (d) => push(d.toString('utf8')));
    child.on('error', (e) => {
      clearTimeout(timer);
      resolve({ ok: false, error: e.message, output: out });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        ok: code === 0,
        error: code === 0 ? null : scriptName + ' 退出码 ' + code,
        output: out,
        gujianRoot: root
      });
    });
  });
}

async function initFirmware(port, sendLog) {
  const args = ['--no-pause'];
  if (port) args.push('--port', port);
  return runPython('flash_auto.py', args, sendLog, 20 * 60 * 1000);
}

async function syncDrivers(port, sendLog) {
  const args = ['--no-pause', '--force'];
  if (port) args.push('--port', port);
  return runPython('upload_drivers.py', args, sendLog, 10 * 60 * 1000);
}

module.exports = { gujianRoot, initFirmware, syncDrivers };