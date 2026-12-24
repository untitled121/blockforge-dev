'use strict';

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');
const runtime = require('./runtime');

/** @returns {string} 仓库内 firmware/ 根目录（固件镜像、烧录脚本、积木源） */
function firmwareRoot() {
  const candidates = [
    path.join(process.cwd(), 'firmware'),
    path.join(app.getAppPath(), 'firmware'),
    path.join(app.getAppPath(), '..', 'firmware'),
    path.join(process.resourcesPath || '', 'firmware')
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(path.join(p, 'tools', 'flash_auto.py'))) return p;
      if (fs.existsSync(path.join(p, 'flash_auto.py'))) return p;
    } catch (_) { /* noop */ }
  }
  return path.join(process.cwd(), 'firmware');
}

function resolveToolScript(scriptName) {
  const root = firmwareRoot();
  const inTools = path.join(root, 'tools', scriptName);
  if (fs.existsSync(inTools)) {
    return { root, script: inTools, cwd: path.join(root, 'tools') };
  }
  return { root, script: path.join(root, scriptName), cwd: root };
}

function pythonCmd() {
  return runtime.pythonCmd();
}

function runPython(scriptName, args, sendLog, timeoutMs) {
  return new Promise((resolve) => {
    const loc = resolveToolScript(scriptName);
    const bundled = runtime.bundledPythonExe();
    let packaged = false;
    try {
      packaged = require('electron').app.isPackaged;
    } catch (_) { /* noop */ }
    if (packaged && !bundled) {
      const msg =
        '安装包未找到内置 Python（resources/vendor/runtime/python）。\n' +
        '请确认安装目录完整，或关闭杀毒软件后重装；勿只复制单个 exe。\n' +
        '搜索路径：' + runtime.runtimeRoots().join('; ') + '\n';
      if (sendLog) sendLog(msg);
      return resolve({ ok: false, error: '内置工具链未安装', output: msg });
    }
    const cmd = pythonCmd();
    if (/[\\/]/.test(cmd) && !fs.existsSync(cmd)) {
      const msg =
        '未找到 Python：' + cmd + '\n' +
        '请在项目根目录执行：npm run setup:toolchain\n' +
        '或安装系统 Python 3.12+ 并加入 PATH；勿设置指向不存在路径的 BF_PYTHON。\n';
      if (sendLog) sendLog(msg);
      return resolve({ ok: false, error: 'Python 未就绪', output: msg });
    }
    const env = runtime.spawnEnv();
    env.PYTHONUNBUFFERED = '1';
    if (loc.cwd) {
      env.PYTHONPATH = loc.cwd + (env.PYTHONPATH ? path.delimiter + env.PYTHONPATH : '');
    }
    const child = spawn(cmd, ['-u', loc.script, ...args], {
      cwd: loc.cwd,
      windowsHide: true,
      env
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
      let msg = e.message || String(e);
      if (msg.includes('ENOENT') && /[\\/]/.test(cmd)) {
        msg +=
          '\n\n若尚未安装内置工具链，请在项目根执行：npm run setup:toolchain\n' +
          '若设置了 BF_PYTHON，请改为有效路径或删除该环境变量后重启 BlockForge。\n';
        push(msg);
      }
      resolve({ ok: false, error: msg, output: out });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        ok: code === 0,
        error: code === 0 ? null : scriptName + ' 退出码 ' + code,
        output: out,
        firmwarePath: loc.root
      });
    });
  });
}

async function initFirmware(port, sendLog) {
  const args = ['--no-pause'];
  if (port) args.push('--port', port);
  return runPython('flash_auto.py', args, sendLog, 20 * 60 * 1000);
}

module.exports = {
  firmwareRoot,
  initFirmware,
  runPython,
  resolveToolScript
};