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

let mainWindow = null;

/* ---------------- 窗口 ---------------- */

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    title: 'BlockForge 积木工坊',
    backgroundColor: '#f7f9fb',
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
        { label: '撤销', role: 'undo' },
        { label: '重做', role: 'redo' },
        { type: 'separator' },
        { label: '剪切', role: 'cut' },
        { label: '复制', role: 'copy' },
        { label: '粘贴', role: 'paste' }
      ]
    },
    {
      label: '设备',
      submenu: [
        { label: '刷新串口', click: () => send('menu:action', 'refresh-ports') },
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
            detail: '图形化嵌入式编程工具\n' +
                    '积木引擎：Blockly (Apache-2.0)\n' +
                    '编译后端：arduino-cli'
          })
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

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

/* ---------------- 串口 ---------------- */

ipcMain.handle('serial:list', async () => {
  return await serial.list();
});

ipcMain.handle('serial:open', async (event, portPath, baudRate) => {
  return await serial.open(portPath, baudRate, (text) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('serial:data', text);
    }
  });
});

ipcMain.handle('serial:close', async () => {
  return await serial.close();
});

ipcMain.handle('serial:write', async (event, text) => {
  return await serial.write(text);
});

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
