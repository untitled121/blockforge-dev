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

function open(portPath, baudRate, onData) {
  return new Promise((resolve) => {
    if (!SerialPortClass) return resolve(unavailable());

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

          // 打开监视器时触发一次硬件复位，便于看到 main.py 启动时的 print（CH340/CP2102 常见接法）
          try {
            port.set({ dtr: false, rts: true });
            setTimeout(function () {
              try { port.set({ dtr: false, rts: false }); } catch (_) { /* noop */ }
            }, 120);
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

module.exports = { list, open, close, write, loadError };
