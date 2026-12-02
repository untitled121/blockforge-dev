/**
 * BlockForge - arduino-cli 封装
 * ---------------------------------------------------------------
 * 为什么用外部 CLI 而不是内嵌编译器：
 *   1. 工具链体积几百 MB，内嵌会让安装包爆炸
 *   2. 换芯片只需换 core，不用改本程序
 *   3. arduino-cli 是 GPL-3.0，独立进程调用不传染本项目代码；
 *      若将来随包分发，需同时提供其源码（这条务必记住）
 */
'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

let cached = null; // { found, path, version }

/** 常见安装位置，按优先级排列 */
function candidates() {
  const list = [];
  if (process.env.ARDUINO_CLI_PATH) list.push(process.env.ARDUINO_CLI_PATH);
  list.push('arduino-cli');

  if (process.platform === 'win32') {
    const home = os.homedir();
    list.push(path.join(home, 'AppData', 'Local', 'Arduino15', 'arduino-cli.exe'));
    list.push(path.join(home, 'AppData', 'Local', 'Programs', 'Arduino CLI', 'arduino-cli.exe'));
    list.push('C:\\Program Files\\Arduino CLI\\arduino-cli.exe');
    list.push('C:\\Program Files (x86)\\Arduino CLI\\arduino-cli.exe');
    list.push('C:\\arduino-cli\\arduino-cli.exe');
  } else if (process.platform === 'darwin') {
    list.push('/usr/local/bin/arduino-cli');
    list.push('/opt/homebrew/bin/arduino-cli');
  } else {
    list.push('/usr/local/bin/arduino-cli');
    list.push('/usr/bin/arduino-cli');
  }
  return list;
}

function execCapture(cmd, args, timeoutMs) {
  return new Promise((resolve) => {
    let out = '';
    let child;
    try {
      child = spawn(cmd, args, { windowsHide: true });
    } catch (e) {
      return resolve({ code: -1, out: e.message });
    }
    const timer = setTimeout(() => {
      try { child.kill(); } catch (e) { }
      resolve({ code: -1, out: out + '\n[超时]' });
    }, timeoutMs || 15000);

    child.stdout.on('data', (d) => { out += d.toString(); });
    child.stderr.on('data', (d) => { out += d.toString(); });
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out: e.message }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

/** 检测 arduino-cli 是否可用 */
async function detect() {
  if (cached) return cached;

  for (const cmd of candidates()) {
    const res = await execCapture(cmd, ['version', '--format', 'json'], 8000);
    if (res.code === 0) {
      let version = '';
      try {
        version = JSON.parse(res.out).VersionString || '';
      } catch (e) {
        version = (res.out.match(/Version:\s*([\d.]+)/) || [])[1] || '';
      }
      cached = { found: true, path: cmd, version: version };
      return cached;
    }
  }

  cached = { found: false, path: null, version: null };
  return cached;
}

/** 流式执行，边跑边把输出推给界面 */
function runStream(cmd, args, onData, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { windowsHide: true });
    let out = '';

    const push = (t) => { out += t; if (onData) onData(t); };

    const timer = setTimeout(() => {
      try { child.kill(); } catch (e) { }
      push('\n[执行超时，已终止]\n');
    }, timeoutMs);

    child.stdout.on('data', (d) => push(d.toString('utf8')));
    child.stderr.on('data', (d) => push(d.toString('utf8')));
    child.on('error', (e) => { clearTimeout(timer); push('\n[无法启动] ' + e.message + '\n'); resolve({ code: -1, out }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

/** 准备临时 sketch 目录 */
function prepareSketch(code) {
  const root = path.join(os.tmpdir(), 'blockforge-build');
  const sketchDir = path.join(root, 'BlockForgeSketch');
  const buildDir = path.join(root, 'build');

  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(sketchDir, { recursive: true });
  fs.mkdirSync(buildDir, { recursive: true });

  // arduino-cli 要求 .ino 文件名与所在文件夹同名
  fs.writeFileSync(path.join(sketchDir, 'BlockForgeSketch.ino'), code, 'utf8');
  return { sketchDir, buildDir };
}

/** 编译 / 上传 */
async function run(payload, sendLog) {
  const info = await detect();
  if (!info.found) {
    return {
      ok: false,
      error: '未找到 arduino-cli',
      output: '请在系统中安装 arduino-cli，或设置环境变量 ARDUINO_CLI_PATH 指向其可执行文件。'
    };
  }

  const { code, fqbn, port, upload } = payload;
  if (!fqbn) return { ok: false, error: '板卡未指定 FQBN', output: '' };

  const { sketchDir, buildDir } = prepareSketch(code);
  let allOutput = '';

  const collect = (t) => { allOutput += t; if (sendLog) sendLog(t); };

  collect('工作目录：' + sketchDir + '\n');
  collect('目标板卡：' + fqbn + '\n\n');

  // 1) 编译
  const compileArgs = [
    'compile',
    '--fqbn', fqbn,
    '--output-dir', buildDir,
    '--warnings', 'default',
    sketchDir
  ];
  collect('> arduino-cli ' + compileArgs.join(' ') + '\n');
  const compileRes = await runStream(info.path, compileArgs, collect, 8 * 60 * 1000);

  if (compileRes.code !== 0) {
    return { ok: false, error: '编译失败', output: allOutput };
  }
  collect('\n[编译成功]\n');

  // 2) 上传（可选）
  if (upload) {
    if (!port) return { ok: false, error: '未选择串口', output: allOutput };

    const uploadArgs = [
      'upload',
      '-p', port,
      '--fqbn', fqbn,
      '--input-dir', buildDir,
      sketchDir
    ];
    collect('\n> arduino-cli ' + uploadArgs.join(' ') + '\n');
    const upRes = await runStream(info.path, uploadArgs, collect, 5 * 60 * 1000);

    if (upRes.code !== 0) {
      return { ok: false, error: '上传失败（检查串口是否被占用、板卡是否进入下载模式）', output: allOutput };
    }
    collect('\n[上传成功]\n');
  }

  return { ok: true, output: allOutput };
}

module.exports = { detect, run };
