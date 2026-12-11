'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const runtime = require('../runtime');

function mpremoteCandidates() {
  const list = [];
  const bundled = runtime.bundledMpremoteExe();
  if (bundled) list.push(bundled);
  if (process.env.MPREMOTE_PATH) list.push(process.env.MPREMOTE_PATH);
  list.push('mpremote');
  if (process.platform === 'win32') {
    const home = os.homedir();
    ['Python311', 'Python312', 'Python313'].forEach((p) => {
      list.push(path.join(home, 'AppData', 'Local', 'Programs', 'Python', p, 'Scripts', 'mpremote.exe'));
    });
  }
  return list;
}

function spawnOpts() {
  return { windowsHide: true, env: runtime.spawnEnv() };
}

function execCapture(cmd, args, timeoutMs) {
  return new Promise((resolve) => {
    let out = '';
    let child;
    try {
      child = spawn(cmd, args, spawnOpts());
    } catch (e) {
      return resolve({ code: -1, out: e.message });
    }
    const timer = setTimeout(() => {
      try { child.kill(); } catch (_) { /* noop */ }
      resolve({ code: -1, out: out + '\n[超时]' });
    }, timeoutMs || 60000);
    child.stdout.on('data', (d) => { out += d.toString(); });
    child.stderr.on('data', (d) => { out += d.toString(); });
    child.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out: e.message }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

async function detectMpremote() {
  const bundledPy = runtime.bundledPythonExe();
  for (const cmd of mpremoteCandidates()) {
    const res = await execCapture(cmd, ['version'], 8000);
    if (res.code === 0) {
      const ver = (res.out.match(/[\d.]+/) || ['?'])[0];
      return {
        found: true,
        path: cmd,
        version: ver,
        bundled: !!(bundledPy && runtime.bundledMpremoteExe() === cmd)
      };
    }
  }
  return {
    found: false,
    path: null,
    version: null,
    bundled: false,
    bundledPythonMissing: !runtime.isBundledReady() && !bundledPy
  };
}

function runStream(cmd, args, onData, timeoutMs) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, spawnOpts());
    let out = '';
    const push = (t) => { out += t; if (onData) onData(t); };
    const timer = setTimeout(() => {
      try { child.kill(); } catch (_) { /* noop */ }
      push('\n[执行超时]\n');
    }, timeoutMs || 120000);
    child.stdout.on('data', (d) => push(d.toString('utf8')));
    child.stderr.on('data', (d) => push(d.toString('utf8')));
    child.on('error', (e) => { clearTimeout(timer); push('\n' + e.message + '\n'); resolve({ code: -1, out }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, out }); });
  });
}

async function uploadMain(payload, sendLog) {
  const info = await detectMpremote();
  if (!info.found) {
    return {
      ok: false,
      error: '未找到 mpremote',
      output: '内置工具链未就绪。请在项目目录运行：npm run setup:toolchain\n' +
        '或设置 MPREMOTE_PATH / 系统安装 mpremote'
    };
  }

  const port = payload.port;
  const entry = (payload.entry || 'main.py').replace(/^\//, '');
  if (!port) return { ok: false, error: '未选择串口', output: '' };

  const tmpDir = path.join(os.tmpdir(), 'blockforge-mpy');
  fs.mkdirSync(tmpDir, { recursive: true });
  const localFile = path.join(tmpDir, entry);
  fs.writeFileSync(localFile, payload.code || '', 'utf8');

  let all = '';
  const collect = (t) => { all += t; if (sendLog) sendLog(t); };
  const remote = ':' + entry;

  collect('写入：' + localFile + ' → ' + remote + '\n端口：' + port + '\n\n');
  const cpArgs = ['connect', port, 'cp', localFile, remote];
  collect('> mpremote ' + cpArgs.join(' ') + '\n');
  const cpRes = await runStream(info.path, cpArgs, collect, 90000);
  if (cpRes.code !== 0) {
    return { ok: false, error: '上传失败', output: all };
  }

  collect('\n> mpremote connect ' + port + ' reset\n');
  const rstRes = await runStream(info.path, ['connect', port, 'reset'], collect, 45000);
  if (rstRes.code !== 0) {
    return { ok: false, error: '复位失败（文件可能已写入）', output: all };
  }

  collect('\n> mpremote connect ' + port + ' exec "import yugege_robot; print(\'[板端] yugege_robot 导入成功\')"\n');
  const chk = await runStream(
    info.path,
    ['connect', port, 'exec', 'import yugege_robot; print("[板端] yugege_robot 导入成功")'],
    collect,
    45000
  );
  if (chk.code !== 0 || /Traceback|Error|Exception/i.test(chk.out)) {
    collect('\n[!] 板端驱动可能未安装或 main.py 运行异常。\n' +
      '    请：① 串口监视器 115200 看 Traceback；② 点「初始化固件」或「同步驱动」。\n');
  } else {
    collect('\n[提示] 灯在板载 WS2812（GPIO48）。若未亮，请开串口监视器查看 main.py 报错。\n');
  }

  collect('\n[完成]\n');
  return { ok: true, output: all };
}

module.exports = { detectMpremote, uploadMain };