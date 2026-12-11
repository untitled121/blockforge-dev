/**
 * Electron 冒烟测试
 * 用途：验证桌面端能真正启动、preload 注入成功、界面渲染正常、代码生成可用。
 * 运行：npx electron test/smoke-electron.js
 */
'use strict';

const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const result = { steps: [] };

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, '..', '..', 'src', 'main', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  win.webContents.on('console-message', (e, level, message) => {
    if (level >= 2) result.steps.push('  [console] ' + message);
  });

  try {
    await win.loadFile(path.join(__dirname, '..', '..', 'src', 'renderer', 'index.html'));
    result.steps.push('✓ 页面加载完成');
    await new Promise((r) => setTimeout(r, 3500));

    const probe = await win.webContents.executeJavaScript(`(function(){
      var code = (window.BF && BF.codeEditor && BF.codeEditor.getValue)
        ? BF.codeEditor.getValue() : (document.getElementById('codeEditor') || {}).value || '';
      return {
        hasBridge: typeof window.bridge === 'object' && window.bridge !== null,
        bridgeKeys: window.bridge ? Object.keys(window.bridge).join(',') : '',
        hasBlockly: typeof window.Blockly === 'object',
        blockCount: window.BF && BF.currentBoard ? 1 : 0,
        codeLines: code.split('\\n').length,
        hasDigitalWrite: code.indexOf('digitalWrite') >= 0,
        boardName: (document.getElementById('boardSelect')||{}).value,
        status: (document.getElementById('statusText')||{}).textContent,
        toolboxItems: document.querySelectorAll('.blocklyToolboxDiv .blocklyTreeRow').length,
        renderedBlocks: document.querySelectorAll('.blocklyDraggable').length
      };
    })()`);

    result.probe = probe;
    result.steps.push('✓ bridge 注入：' + probe.hasBridge + ' (' + probe.bridgeKeys + ')');
    result.steps.push('✓ 工作区积木数：' + probe.renderedBlocks + '，工具箱条目：' + probe.toolboxItems);
    result.steps.push('✓ 生成代码 ' + probe.codeLines + ' 行，含 digitalWrite：' + probe.hasDigitalWrite);

    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(__dirname, '..', '..', '..', 'shot-electron.png'), img.toPNG());
    result.steps.push('✓ 截图已保存 shot-electron.png');

    result.ok = probe.hasBridge && probe.hasDigitalWrite && probe.renderedBlocks > 0;
  } catch (err) {
    result.steps.push('✗ 异常：' + err.message);
    result.ok = false;
  }

  console.log('\n===== Electron 冒烟测试 =====');
  result.steps.forEach((s) => console.log(s));
  console.log('结果：' + (result.ok ? '通过' : '失败'));
  console.log('==============================\n');

  app.exit(result.ok ? 0 : 1);
});
