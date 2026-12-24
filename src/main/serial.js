/**
 * BlockForge - 串口封装
 * ---------------------------------------------------------------
 * serialport 是原生模块，必须针对 Electron 的 Node ABI 重新编译。
 * 为了不让"没装成串口"阻断整个程序，这里做软加载：
 *   装了就全功能；没装就返回明确的安装提示，不影响积木编辑与代码生成。
 */
'use strict';

let SerialPortClass = null;
let loadError = null;

try {
  // 兼容 serialport v10 / v12 两种导出形式
  const mod = require('serialport');
  SerialPortClass = mod.SerialPort || (mod.default && mod.default.SerialPort) || mod;
} catch (err) {
  loadError = err;
}

let current = null;

function unavailable() {
  return {
    ok: false,
    error: '串口模块未就绪。请在项目目录执行：npm install serialport && npx electron-rebuild'
  };
}

async function list() {
  if (!SerialPortClass || typeof SerialPortClass.list !== 'function') return [];
  try {
    const ports = await SerialPortClass.list();
    return ports.map((p) => ({
      path: p.path,
      label: p.friendlyName ? p.path + ' · ' + p.friendlyName : p.path,
      manufacturer: p.manufacturer || ''
    }));
  } catch (e) {
    return [];
  }
}

function close() {
  return new Promise((resolve) => {
    if (!current) return resolve({ ok: true });
    const port = current;
    current = null;
    try {
      if (port.isOpen) {
        port.close(() => resolve({ ok: true }));
      } else {
        resolve({ ok: true });
      }
    } catch (e) {
      resolve({ ok: true });
    }
  });
}

function open(portPath, baudRate, onData, options) {
  return new Promise((resolve) => {
    if (!SerialPortClass) return resolve(unavailable());
    const skipHwReset = !!(options && options.skipHwReset);

    close().then(() => {
      try {
        const port = new SerialPortClass({
          path: portPath,
          baudRate: baudRate || 115200,
          autoOpen: false
        });

        port.open((err) => {
          if (err) return resolve({ ok: false, error: err.message });
          current = port;

          port.on('data', (buf) => {
            if (onData) onData(buf.toString('utf8'));
          });
          port.on('error', (e) => {
            if (onData) onData('\n[串口错误] ' + e.message + '\n');
          });
          port.on('close', () => {
            if (onData) onData('\n[串口已断开]\n');
          });

          try {
            if (skipHwReset) {
              port.set({ dtr: false, rts: false });
            } else {
              port.set({ dtr: false, rts: true });
              setTimeout(function () {
                try { port.set({ dtr: false, rts: false }); } catch (_) { /* noop */ }
              }, 120);
            }
          } catch (_) { /* noop */ }

          resolve({ ok: true });
        });
      } catch (e) {
        resolve({ ok: false, error: e.message });
      }
    });
  });
}

function write(text) {
  return new Promise((resolve) => {
    if (!current || !current.isOpen) return resolve({ ok: false, error: '串口未打开' });
    current.write(text, (err) => {
      if (err) return resolve({ ok: false, error: err.message });
      resolve({ ok: true });
    });
  });
}

function isOpen() {
  return !!(current && current.isOpen);
}

/** 向 MicroPython 发送多轮 Ctrl+C（监视器已连接时用，等同 Thonny 停止） */
function interrupt() {
  return new Promise((resolve) => {
    if (!current || !current.isOpen) {
      return resolve({ ok: false, error: '串口未打开' });
    }
    const port = current;
    const chunk = Buffer.from([0x0d, 0x03, 0x03]);
    let round = 0;
    const maxRounds = 8;

    function fail(err) {
      resolve({ ok: false, error: err && err.message ? err.message : String(err) });
    }

    function next() {
      if (round >= maxRounds) {
        port.write(Buffer.from([0x0d, 0x02]), (err) => {
          if (err) return fail(err);
          resolve({ ok: true, via: 'serial' });
        });
        return;
      }
      round += 1;
      port.write(chunk, (err) => {
        if (err) return fail(err);
        setTimeout(next, 85);
      });
    }
    next();
  });
}

/** DTR 脉冲硬复位（与打开监视器时的复位类似，用于 Ctrl+C 无效时） */
function hardResetPulse() {
  return new Promise((resolve) => {
    if (!current || !current.isOpen) {
      return resolve({ ok: false, error: '串口未打开' });
    }
    try {
      current.set({ dtr: false, rts: false });
      setTimeout(() => {
        try { current.set({ dtr: true, rts: true }); } catch (e) {
          return resolve({ ok: false, error: e.message });
        }
        setTimeout(() => {
          try { current.set({ dtr: false, rts: false }); } catch (e) {
            return resolve({ ok: false, error: e.message });
          }
          resolve({ ok: true });
        }, 55);
      }, 55);
    } catch (e) {
      resolve({ ok: false, error: e.message });
    }
  });
}

module.exports = { list, open, close, write, interrupt, hardResetPulse, isOpen, loadError };