/**
 * BlockForge - 主进程
 * 负责：窗口、菜单、本地文件读写、调用 arduino-cli、串口
 */
'use strict';

const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const toolchain = require('./arduino-cli');
const serial = require('./serial');
const mpy = require('./transport/micropython');
const firmwareTools = require('./firmware-tools');
const aiProxy = require('./ai-proxy');

let mainWindow = null;

/* ---------------- 窗口 ---------------- */

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    title: 'BlockForge 积木工坊',
    backgroundColor: '#2fa4e0',
    frame: false,               // 无边框：去掉原生黑色标题栏，改自绘标题栏
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,   // 渲染进程拿不到 Node，全部走白名单 IPC
      nodeIntegration: false,
      sandbox: false            // preload 里要 require electron
    }
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));

  mainWindow.once('ready-to-show', () => mainWindow.show());

  // 外部链接用系统浏览器打开，不在应用内跳转
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

/* ---------------- 菜单 ---------------- */

function buildMenu() {
  const send = (channel, payload) => {
    if (mainWindow) mainWindow.webContents.send(channel, payload);
  };

  const template = [
    {
      label: '文件',
      submenu: [
        { label: '新建工程', accelerator: 'CmdOrCtrl+N', click: () => send('menu:action', 'new') },
        { label: '打开工程…', accelerator: 'CmdOrCtrl+O', click: () => send('menu:action', 'open') },
        { label: '保存', accelerator: 'CmdOrCtrl+S', click: () => send('menu:action', 'save') },
        { type: 'separator' },
        { label: '退出', role: 'quit' }
      ]
    },
    {
      label: '编辑',
      submenu: [
        { label: '撤销', accelerator: 'CmdOrCtrl+Z', click: () => send('menu:action', 'edit-undo') },
        { label: '重做', accelerator: process.platform === 'darwin' ? 'CmdOrCtrl+Shift+Z' : 'CmdOrCtrl+Y', click: () => send('menu:action', 'edit-redo') },
        { type: 'separator' },
        { label: '剪切', accelerator: 'CmdOrCtrl+X', click: () => send('menu:action', 'edit-cut') },
        { label: '复制', accelerator: 'CmdOrCtrl+C', click: () => send('menu:action', 'edit-copy') },
        { label: '粘贴', accelerator: 'CmdOrCtrl+V', click: () => send('menu:action', 'edit-paste') },
        { label: '全选', accelerator: 'CmdOrCtrl+A', click: () => send('menu:action', 'edit-select-all') }
      ]
    },
    {
      label: '设备',
      submenu: [
        { label: '刷新串口', click: () => send('menu:action', 'refresh-ports') },
        { type: 'separator' },
        { label: '初始化固件 (8M/16M 自动)', click: () => send('menu:action', 'init-firmware') },
        { label: '激活主控…', click: () => send('menu:action', 'license-refresh') },
        { type: 'separator' },
        { label: '编译', accelerator: 'F7', click: () => send('menu:action', 'verify') },
        { label: '上传', accelerator: 'F8', click: () => send('menu:action', 'upload') }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: 'arduino-cli 安装说明',
          click: () => shell.openExternal('https://arduino.github.io/arduino-cli/latest/installation/')
        },
        {
          label: '打开开发者工具',
          accelerator: 'F12',
          click: () => mainWindow && mainWindow.webContents.openDevTools()
        },
        {
          label: '关于',
          click: () => dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: '关于 BlockForge',
            message: 'BlockForge 积木工坊 ' + app.getVersion(),
            detail: 'ESP32-S3 竞赛小车 · MicroPython'
          })
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ---------------- 窗口控制（自绘标题栏） ---------------- */

ipcMain.on('window:minimize', () => { if (mainWindow) mainWindow.minimize(); });
ipcMain.on('window:toggle-maximize', () => {
  if (!mainWindow) return;
  if (mainWindow.isMaximized()) mainWindow.unmaximize();
  else mainWindow.maximize();
});
ipcMain.on('window:close', () => { if (mainWindow) mainWindow.close(); });

/* ---------------- 文件读写 ---------------- */

ipcMain.handle('project:save', async (event, content, forceDialog) => {
  try {
    let target = registry.currentPath;

    if (forceDialog || !target) {
      const result = await dialog.showSaveDialog(mainWindow, {
        title: '保存工程',
        defaultPath: registry.currentPath || '未命名.bfproj',
        filters: [{ name: 'BlockForge 工程', extensions: ['bfproj'] }]
      });
      if (result.canceled || !result.filePath) return { ok: false, canceled: true };
      target = result.filePath;
    }

    fs.writeFileSync(target, content, 'utf8');
    registry.currentPath = target;
    return { ok: true, path: target };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

ipcMain.handle('project:open', async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      title: '打开工程',
      properties: ['openFile'],
      filters: [{ name: 'BlockForge 工程', extensions: ['bfproj', 'json'] }]
    });
    if (result.canceled || !result.filePaths.length) return { ok: false, canceled: true };

    const target = result.filePaths[0];
    const content = fs.readFileSync(target, 'utf8');
    registry.currentPath = target;
    return { ok: true, path: target, content };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

// 记录当前工程路径，让 Ctrl+S 不用每次弹框
const registry = { currentPath: null };

/* ---------------- 积木包 ---------------- */

function packagesRoot() {
  const candidates = [
    path.join(process.cwd(), 'packages'),
    path.join(app.getAppPath(), 'packages'),
    path.join(app.getAppPath(), '..', 'packages')
  ];
  for (const p of candidates) {
    try { if (fs.existsSync(p)) return p; } catch (_) { /* noop */ }
  }
  return candidates[0];
}

ipcMain.handle('packages:list', async () => {
  try {
    const root = packagesRoot();
    if (!fs.existsSync(root)) return { ok: true, packages: [] };
    const names = fs.readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
    const list = [];
    for (const name of names) {
      try {
        const m = JSON.parse(fs.readFileSync(path.join(root, name, 'package.json'), 'utf8'));
        m.dir = name;
        list.push(m);
      } catch (_) { /* skip */ }
    }
    return { ok: true, packages: list };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

/* ---------------- 工具链 ---------------- */

ipcMain.handle('toolchain:detect', async () => {
  return await toolchain.detect();
});

ipcMain.handle('build:run', async (event, payload) => {
  // 上传前必须释放串口，否则 arduino-cli 打不开端口
  if (payload && payload.upload) {
    await serial.close();
  }
  const sendLog = (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('build:log', chunk);
    }
  };
  return await toolchain.run(payload, sendLog);
});

ipcMain.handle('device:health-check', async (event, port) => {
  await serial.close();
  await new Promise((r) => setTimeout(r, 350));
  const sendLog = (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('build:log', chunk);
    }
  };
  return mpy.deviceHealthCheck(port, sendLog);
});

ipcMain.handle('transport:detect', async () => {
  const runtime = require('./runtime');
  const mp = await mpy.detectMpremote();
  const ard = await toolchain.detect();
  return {
    mpremote: mp,
    arduinoCli: ard,
    firmwarePath: firmwareTools.firmwareRoot(),
    bundledToolchain: runtime.toolchainDebugInfo()
  };
});

ipcMain.handle('transport:upload', async (event, payload) => {
  await serial.close();
  await new Promise((r) => setTimeout(r, 450));
  const sendLog = (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('build:log', chunk);
    }
  };
  return mpy.uploadMain(payload, sendLog);
});

ipcMain.handle('firmware:init', async (event, port) => {
  await serial.close();
  const sendLog = (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('build:log', chunk);
    }
  };
  return firmwareTools.initFirmware(port, sendLog);
});

ipcMain.handle('device:license-status', async (event, port) => {
  await serial.close();
  const sendLog = (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('build:log', chunk);
    }
  };
  const res = await mpy.queryLicense(port, sendLog);
  await new Promise((r) => setTimeout(r, 550));
  return res;
});

ipcMain.handle('device:license-apply', async (event, payload) => {
  await serial.close();
  const sendLog = (chunk) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('build:log', chunk);
    }
  };
  const port = payload && payload.port;
  const key = payload && payload.licenseKey;
  const res = await mpy.applyLicense(port, key, sendLog);
  await new Promise((r) => setTimeout(r, 800));
  return res;
});

/* ---------------- 串口 ---------------- */

ipcMain.handle('serial:list', async () => {
  return await serial.list();
});

ipcMain.handle('serial:open', async (event, portPath, baudRate, options) => {
  return await serial.open(portPath, baudRate, (text) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('serial:data', text);
    }
  }, options || {});
});

ipcMain.handle('serial:close', async () => {
  return await serial.close();
});

ipcMain.handle('serial:write', async (event, text) => {
  return await serial.write(text);
});

aiProxy.register(ipcMain);

/* ---------------- 生命周期 ---------------- */

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    buildMenu();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
}
