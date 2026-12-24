'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const runtime = require('../runtime');
const firmwareTools = require('../firmware-tools');

/** @returns {{ cmd: string, argsPrefix: string[] }[]} */
function mpremoteCandidates() {
  const list = [];
  const bundled = runtime.bundledMpremoteExe();
  const py = runtime.bundledPythonExe();
  if (bundled) list.push({ cmd: bundled, argsPrefix: [] });
  if (py) list.push({ cmd: py, argsPrefix: ['-m', 'mpremote'] });
  if (process.env.MPREMOTE_PATH) list.push({ cmd: process.env.MPREMOTE_PATH, argsPrefix: [] });
  list.push({ cmd: 'mpremote', argsPrefix: [] });
  if (process.platform === 'win32') {
    const home = os.homedir();
    ['Python311', 'Python312', 'Python313'].forEach((p) => {
      list.push({
        cmd: path.join(home, 'AppData', 'Local', 'Programs', 'Python', p, 'Scripts', 'mpremote.exe'),
        argsPrefix: []
      });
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
  const dbg = runtime.toolchainDebugInfo();
  for (const cand of mpremoteCandidates()) {
    const res = await execCapture(cand.cmd, [...cand.argsPrefix, 'version'], 15000);
    if (res.code === 0) {
      const ver = (res.out.match(/[\d.]+/) || ['?'])[0];
      const bundled = !!(bundledPy && (
        cand.cmd === bundledPy ||
        cand.cmd === runtime.bundledMpremoteExe()
      ));
      return {
        found: true,
        cmd: cand.cmd,
        argsPrefix: cand.argsPrefix,
        path: cand.cmd + (cand.argsPrefix.length ? ' ' + cand.argsPrefix.join(' ') : ''),
        version: ver,
        bundled,
        toolchain: dbg
      };
    }
  }
  return {
    found: false,
    path: null,
    version: null,
    bundled: false,
    bundledPythonMissing: !runtime.isBundledReady() && !bundledPy,
    toolchain: dbg
  };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

const UPLOAD_TROUBLESHOOT =
  '\n[排查] ① 关闭串口监视器 / Thonny，勿占用 COM 口；② RST 或重插 USB 后仅保留 BlockForge；\n' +
  '       ③ 若日志含 OSError: 84：多为板载 LittleFS 损坏或与 Flash 分区不匹配，\n' +
  '          在 firmware/tools 运行：flash_auto.py --full-erase --port COM4 --no-pause，再上传。\n';

async function uploadMain(payload, sendLog) {
  const port = payload.port;
  const entry = (payload.entry || 'main.py').replace(/^\//, '');
  if (!port) return { ok: false, error: '未选择串口', output: '' };

  const tmpDir = path.join(os.tmpdir(), 'blockforge-mpy');
  fs.mkdirSync(tmpDir, { recursive: true });
  const localFile = path.join(tmpDir, entry);
  const codeText = payload.code || '';
  fs.writeFileSync(localFile, codeText, 'utf8');

  let all = '';
  const collect = (t) => { all += t; if (sendLog) sendLog(t); };

  const codeBytes = Buffer.byteLength(codeText, 'utf8');
  collect('写入：' + localFile + ' → /' + entry + '\n端口：' + port + '\n');
  collect('本地 main.py：' + codeBytes + ' 字节（IPC → 临时文件 → upload_main.py）\n');
  collect('通道：Raw REPL 分块写入（不经过 mpremote cp）\n\n');

  const scriptLoc = firmwareTools.resolveToolScript('upload_main.py');
  if (!fs.existsSync(scriptLoc.script)) {
    return {
      ok: false,
      error: '未找到 upload_main.py',
      output: '请确认 firmware/tools/upload_main.py 存在。\n',
      streamed: true
    };
  }

  const up = await firmwareTools.runPython(
    'upload_main.py',
    ['--no-pause', '--port', port, '--file', localFile, '--remote', entry],
    collect,
    8 * 60 * 1000
  );

  if (!up.ok) {
    collect(UPLOAD_TROUBLESHOOT);
    const vfs84 = /OSError:\s*84|VFS_BAD|用户文件区不可写/.test(all);
    return {
      ok: false,
      error: vfs84
        ? 'main.py 未写入板子（用户区不可写 OSError:84）'
        : (up.error || '上传失败（Raw REPL）'),
      output: all,
      streamed: true,
      stage: vfs84 ? 'vfs' : 'upload'
    };
  }

  const verifyOk = /VERIFY_MATCH|读回校验通过|完全一致|与本地文件一致|SHA256 一致/.test(all);
  if (!verifyOk && up.ok) {
    collect('\n[!] 未看到读回校验通过标记，请把完整日志发给维护者。\n');
  }
  collect('\n[完成]\n');
  return { ok: true, output: all, streamed: true };
}

async function deviceHealthCheck(port, sendLog) {
  if (!port) return { ok: false, error: '未选择串口', output: '' };
  let all = '';
  const collect = (t) => { all += t; if (sendLog) sendLog(t); };
  const loc = firmwareTools.resolveToolScript('device_check.py');
  if (!fs.existsSync(loc.script)) {
    return { ok: false, error: '未找到 device_check.py', output: '' };
  }
  collect('\n=== 设备自检 @ ' + new Date().toLocaleTimeString() + ' ===\n');
  const res = await firmwareTools.runPython(
    'device_check.py',
    ['--no-pause', '--port', port],
    collect,
    3 * 60 * 1000
  );
  return { ok: res.ok, error: res.error, output: all, streamed: true };
}

/** 激活/读状态：与 device_check、upload 相同 Raw REPL，避免 mpremote 反复 soft-reset 损坏用户区 */
async function runBoardPy(port, pySource, sendLog, timeoutMs) {
  if (!port) return { ok: false, error: '未选择串口', output: '' };
  const loc = firmwareTools.resolveToolScript('run_board_script.py');
  if (!fs.existsSync(loc.script)) {
    return { ok: false, error: '未找到 run_board_script.py', output: '' };
  }
  const tmpDir = path.join(os.tmpdir(), 'blockforge-mpy');
  fs.mkdirSync(tmpDir, { recursive: true });
  const scriptPath = path.join(tmpDir, 'bf_board_script.py');
  fs.writeFileSync(scriptPath, pySource, 'utf8');

  let all = '';
  const collect = (t) => { all += t; if (sendLog) sendLog(t); };
  collect('[board] Raw REPL 执行（无 mpremote 复位）\n');
  const up = await firmwareTools.runPython(
    'run_board_script.py',
    ['--no-pause', '--port', port, '--file', scriptPath],
    collect,
    timeoutMs || 90000
  );
  return { ok: up.ok, error: up.error, output: all, code: up.ok ? 0 : 1 };
}

async function queryLicense(port, sendLog) {
  const lic = require('../license-device');
  const cfg = lic.readConfig();
  const py = lic.buildStatusScript(cfg);
  const res = await runBoardPy(port, py, sendLog, 90000);
  const parsed = lic.parseDeviceOutput(res.output);
  return {
    ok: !parsed.error && parsed.module,
    ...parsed,
    output: res.output
  };
}

async function applyLicense(port, licenseKey, sendLog) {
  const lic = require('../license-device');
  const key = String(licenseKey || '').trim();
  if (!key) return { ok: false, error: '激活码为空', output: '' };
  const cfg = lic.readConfig();
  const py = lic.buildApplyScript(cfg, key);
  const res = await runBoardPy(port, py, sendLog, 120000);
  const parsed = lic.parseDeviceOutput(res.output);
  const success = parsed.ok && parsed.activated === true;
  if (success) {
    return { ok: true, error: null, ...parsed, output: res.output };
  }
  const verify = await queryLicense(port, sendLog);
  const ok = verify.activated === true;
  return {
    ok,
    error: ok ? null : (parsed.error || verify.error || '激活失败，请核对 MAC 与激活码'),
    ...verify,
    module: verify.module || parsed.module,
    macText: verify.macText || parsed.macText,
    output: res.output + (verify.output ? '\n--- 读回状态 ---\n' + verify.output : '')
  };
}

module.exports = {
  detectMpremote,
  uploadMain,
  deviceHealthCheck,
  queryLicense,
  applyLicense
};