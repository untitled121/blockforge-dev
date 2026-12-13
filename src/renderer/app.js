/**
 * BlockForge - 编辑器主控
 * ---------------------------------------------------------------
 * 职责：把「画布 → 生成器 → 编译链路 → 串口」串起来。
 *
 * 重要设计：本文件不直接依赖 Electron。
 *   - 有 window.bridge 时（Electron 外壳）走真实文件/编译/串口
 *   - 没有时（直接用浏览器打开）降级为本地存储 + 下载导出
 * 这样界面部分可以脱离桌面壳独立调试，省掉大量打包往返。
 */
(function () {
  'use strict';

  var BF = window.BF = window.BF || {};
  var bridge = window.bridge || null;

  var BOARDS = window.BF_BOARDS || [];
  var PROFILES = window.BF_PROFILES || {};
  var AUTOSAVE_KEY = 'blockforge.autosave.v2';
  var LEGACY_AUTOSAVE_KEY = 'blockforge.autosave.v1';
  var SIDE_WIDTH_KEY = 'blockforge.sideWidth.v1';
  var CODE_SYNC_MODE_KEY = 'blockforge.codeSyncMode.v1';
  var DEFAULT_BOARD_ID = 'esp32s3-car';

  function loadCodeSyncMode() {
    try {
      var v = localStorage.getItem(CODE_SYNC_MODE_KEY);
      if (v === 'manual' || v === 'auto') return v;
    } catch (e) { /* ignore */ }
    return 'auto';
  }

  var state = {
    board: null,
    workspace: null,
    serialOpen: false,
    serialPort: '',
    compiling: false,
    projectPath: null,
    codeDirty: false,
    codeComposing: false,
    codeSyncMode: loadCodeSyncMode(),
    codeEditorFocused: false,
    lastEditorMode: null
  };

  /* ================= 应用内对话框（替代原生 confirm/alert） =================
   * 为什么不用原生 confirm/alert：Electron 下原生对话框是 OS 级模态窗口，会让
   * 整个窗口失焦；关闭后 Chromium 的焦点态不同步，导致代码区「有光标却打不进字」
   * （真实键盘依赖 OS 焦点路由，JS 的 field.focus() 无法修复 OS 焦点）。
   * 应用内 DOM 弹窗全程不离开页面，焦点完全可控。
   */
  function showDialog(options) {
    options = options || {};
    var overlay = document.createElement('div');
    overlay.className = 'bf-dialog-overlay';
    overlay.setAttribute('role', 'alertdialog');

    var box = document.createElement('div');
    box.className = 'bf-dialog';

    var msg = document.createElement('div');
    msg.className = 'bf-dialog-msg';
    msg.textContent = options.message || '';

    var actions = document.createElement('div');
    actions.className = 'bf-dialog-actions';

    var okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'bf-dialog-btn bf-dialog-primary' + (options.danger ? ' bf-dialog-danger' : '');
    okBtn.textContent = options.confirmText || '确定';

    var cancelBtn = null;

    function close() {
      document.removeEventListener('keydown', onKey, true);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }
    function confirm() { close(); if (options.onOk) options.onOk(true); }
    function cancel() { close(); if (options.onCancel) options.onCancel(false); }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); }
      else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); confirm(); }
    }

    okBtn.addEventListener('click', confirm);

    if (options.onCancel) {
      cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'bf-dialog-btn';
      cancelBtn.textContent = options.cancelText || '取消';
      cancelBtn.addEventListener('click', cancel);
      actions.appendChild(cancelBtn);
    }
    actions.appendChild(okBtn);

    box.appendChild(msg);
    box.appendChild(actions);
    overlay.appendChild(box);
    document.body.appendChild(overlay);

    (cancelBtn || okBtn).focus();
    document.addEventListener('keydown', onKey, true);
  }

  function bfConfirm(message, onOk, onCancel, options) {
    showDialog(Object.assign({
      message: message,
      onOk: onOk,
      onCancel: onCancel || function () {}
    }, options || {}));
  }

  function bfAlert(message, onOk) {
    showDialog({ message: message, confirmText: '知道了', onOk: onOk || function () {} });
  }

  /* ================= DOM ================= */
  var $ = function (id) { return document.getElementById(id); };
  var el = {
    boardSelect: $('boardSelect'),
    boardLabel: $('boardLabel'),
    portSelect: $('portSelect'),
    btnRefreshPorts: $('btnRefreshPorts'),
    exampleSelect: $('exampleSelect'),
    btnNew: $('btnNew'),
    btnOpen: $('btnOpen'),
    btnSave: $('btnSave'),
    btnVerify: $('btnVerify'),
    btnUpload: $('btnUpload'),
    btnInitFirmware: $('btnInitFirmware'),
    btnSyncDrivers: $('btnSyncDrivers'),
    btnSyncFromBlocks: $('btnSyncFromBlocks'),
    codeSyncModeSelect: $('codeSyncModeSelect'),
    codeEditor: $('codeEditor'),
    codeEditorWrap: $('codeEditorWrap'),
    workspaceShell: $('workspaceShell'),
    sidePanel: $('sidePanel'),
    panelResizer: $('panelResizer'),
    codeStats: $('codeStats'),
    btnCopyCode: $('btnCopyCode'),
    logView: $('logView'),
    btnClearLog: $('btnClearLog'),
    serialView: $('serialView'),
    serialBaud: $('serialBaud'),
    btnSerialToggle: $('btnSerialToggle'),
    btnSerialClear: $('btnSerialClear'),
    serialInput: $('serialInput'),
    serialAutoScroll: $('serialAutoScroll'),
    statusText: $('statusText'),
    toolchainInfo: $('toolchainInfo'),
    btnWinMin: $('btnWinMin'),
    btnWinMax: $('btnWinMax'),
    btnWinClose: $('btnWinClose')
  };

  /* ================= 工具函数 ================= */

  function setStatus(text, kind) {
    el.statusText.textContent = text;
    el.statusText.className = kind || '';
  }

  function log(text) {
    el.logView.textContent += (el.logView.textContent ? '\n' : '') + text;
    el.logView.scrollTop = el.logView.scrollHeight;
  }

  function boardById(id) {
    for (var i = 0; i < BOARDS.length; i++) if (BOARDS[i].id === id) return BOARDS[i];
    return BOARDS[0] || null;
  }

  function boardRuntime(board) {
    if (!board) return 'arduino';
    if (board.runtime) return board.runtime;
    return board.fqbn ? 'arduino' : 'micropython';
  }

  function isMicroPythonBoard(board) {
    return boardRuntime(board || state.board) === 'micropython';
  }

  function profileForBoard(board) {
    if (!board || !board.firmwareProfile) return null;
    return PROFILES[board.firmwareProfile] || null;
  }

  function defaultBoard() {
    return boardById(DEFAULT_BOARD_ID) || BOARDS[0] || null;
  }

  function setEditorText(text, options) {
    var t = text != null ? String(text) : '';
    if (BF.codeEditor && BF.codeEditor.setValue) {
      BF.codeEditor.setValue(t, options || {});
      return;
    }
    if (el.codeEditor && el.codeEditor.value !== t) {
      el.codeEditor.value = t;
    }
  }

  function getEditorText() {
    if (BF.codeEditor && BF.codeEditor.getValue) return BF.codeEditor.getValue();
    if (el.codeEditor) return el.codeEditor.value;
    return '';
  }

  function markEditorDirty(dirty) {
    state.codeDirty = !!dirty;
    if (BF.codeEditor && BF.codeEditor.setDirtyClass) {
      BF.codeEditor.setDirtyClass(state.codeDirty);
    }
  }

  function refreshEditorLayout() {
    if (BF.codeEditor && BF.codeEditor.refreshLayout) {
      BF.codeEditor.refreshLayout();
    }
  }

  function activityBegin(kind, title) {
    if (BF.activity && BF.activity.begin) BF.activity.begin(kind, title);
  }

  function activityFeed(chunk) {
    if (BF.activity && BF.activity.feed) BF.activity.feed(chunk);
  }

  function activityEnd(ok, message) {
    if (BF.activity && BF.activity.end) BF.activity.end(ok, message);
  }

  function appendBuildLog(line) {
    el.logView.textContent += line;
    el.logView.scrollTop = el.logView.scrollHeight;
    activityFeed(line);
  }

  function mpyCodeFromBlocks() {
    if (BF.mpyGenerator && state.workspace && BF.mpyGenerator.workspaceToCode) {
      try {
        return BF.mpyGenerator.workspaceToCode(state.workspace);
      } catch (err) {
        return '# 代码生成失败：' + err.message + '\n# 请检查是否有未支持的积木或缺少「重复执行」帽子块';
      }
    }
    return '# MicroPython 生成器未加载\n';
  }

  function codeFromBlocks() {
    if (isMicroPythonBoard()) return mpyCodeFromBlocks();
    return currentCodeFromBlocks();
  }

  function getActiveCodeText() {
    var sync = BF.codeSync;
    var gen = codeFromBlocks();
    if (sync && sync.resolveActiveCode) {
      return sync.resolveActiveCode(state, getEditorText(), gen);
    }
    if (state.codeDirty) return getEditorText();
    return gen;
  }

  function editorModeForBoard() {
    return isMicroPythonBoard() ? 'python' : 'text/x-c++src';
  }

  function codeEditorHasFocus() {
    return !!(BF.codeEditor && BF.codeEditor.hasFocus && BF.codeEditor.hasFocus());
  }

  function isCodeEditContext() {
    if (codeEditorHasFocus()) return true;
    if (BF.codeEditor && BF.codeEditor.isActiveTarget && document.activeElement &&
        BF.codeEditor.isActiveTarget(document.activeElement)) {
      return true;
    }
    var codePane = document.querySelector('.tab-pane[data-pane="code"]');
    if (codePane && codePane.classList.contains('active') && state.codeDirty) {
      return true;
    }
    return false;
  }

  function blocklyKeyTarget() {
    return document.querySelector('#blocklyDiv .injectionDiv') || document.getElementById('blocklyDiv');
  }

  function forwardEditKeyToBlockly(kind) {
    var key = kind === 'edit-cut' ? 'x' : kind === 'edit-copy' ? 'c' : kind === 'edit-paste' ? 'v' : '';
    if (!key) return;
    var target = blocklyKeyTarget();
    if (!target) return;
    target.dispatchEvent(new KeyboardEvent('keydown', {
      key: key,
      code: 'Key' + key.toUpperCase(),
      ctrlKey: true,
      metaKey: false,
      bubbles: true,
      cancelable: true
    }));
  }

  function handleEditMenuAction(action) {
    var ed = BF.codeEditor;
    if (isCodeEditContext() && ed) {
      if (action === 'edit-undo' && ed.undo) { ed.undo(); return; }
      if (action === 'edit-redo' && ed.redo) { ed.redo(); return; }
      if (action === 'edit-cut' && ed.cut) { ed.cut(); return; }
      if (action === 'edit-copy' && ed.copy) { ed.copy(); return; }
      if (action === 'edit-paste' && ed.paste) { ed.paste(); return; }
      if (action === 'edit-select-all' && ed.selectAll) { ed.selectAll(); return; }
    }
    if (action === 'edit-undo' && state.workspace && state.workspace.undo) {
      state.workspace.undo(false);
      return;
    }
    if (action === 'edit-redo' && state.workspace && state.workspace.undo) {
      state.workspace.undo(true);
      return;
    }
    if (action === 'edit-cut' || action === 'edit-copy' || action === 'edit-paste') {
      forwardEditKeyToBlockly(action);
    }
  }

  function canSyncCodeFromBlocks(force) {
    var sync = BF.codeSync;
    if (sync && sync.canPushBlocksToEditor) {
      return sync.canPushBlocksToEditor(state, !!force);
    }
    if (force) return true;
    if (state.codeSyncMode === 'manual') return false;
    if (state.codeDirty || state.codeComposing) return false;
    return true;
  }

  function reconcileCodeDirtyWithBlocks() {
    var sync = BF.codeSync;
    var gen = codeFromBlocks();
    var ed = getEditorText();
    if (sync && sync.shouldClearDirty && sync.shouldClearDirty(state, ed, gen)) {
      markEditorDirty(false);
    }
  }

  function syncCodeFromBlocks(options) {
    options = options || {};
    if (!options.force) {
      reconcileCodeDirtyWithBlocks();
    }
    if (!canSyncCodeFromBlocks(options.force)) return;
    var next = codeFromBlocks();
    if (getEditorText() === next && !options.force) return;
    var hadEditorFocus = codeEditorHasFocus();
    setEditorText(next, {
      preserveSelection: hadEditorFocus,
      force: !!options.force,
      clearHistory: !!options.clearHistory
    });
  }

  function updateCodePanelMode() {
    var mpy = isMicroPythonBoard();
    var mode = editorModeForBoard();
    if (BF.codeEditor && BF.codeEditor.setMode && mode !== state.lastEditorMode) {
      try {
        BF.codeEditor.setMode(mode);
      } catch (e) { /* ignore */ }
      state.lastEditorMode = mode;
      refreshEditorLayout();
    }
    if (el.btnVerify) el.btnVerify.style.display = mpy ? 'none' : '';
    if (el.btnInitFirmware) el.btnInitFirmware.style.display = mpy ? '' : 'none';
    if (el.btnSyncDrivers) el.btnSyncDrivers.style.display = mpy ? '' : 'none';
    if (el.btnUpload) el.btnUpload.textContent = '上传';
  }

  function download(filename, content) {
    var blob = new Blob([content], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  /* ================= 代码生成 ================= */

  var codeTimer = null;

  function currentCodeFromBlocks() {
    try {
      return BF.generator.workspaceToCode(state.workspace);
    } catch (err) {
      return '// 代码生成失败：' + err.message + '\n// 请检查是否有积木连接不完整';
    }
  }

  function currentCode() {
    return getActiveCodeText();
  }

  /* 板卡能力检查：某些积木只在特定芯片上成立（如 WiFi 只有 ESP32 有）。
   * 不做拦截，只做提示——用户可能只是临时切板卡对照，直接阻止反而碍事。 */
  var CAP_RULES = [
    { re: /^(bf_wifi_|bf_http_)/, cap: 'wifi', label: '网络' }
  ];

  function unsupportedFeatures(workspace, board) {
    var feats = (board && board.features) || [];
    var miss = [];
    if (!workspace) return miss;
    workspace.getAllBlocks(false).forEach(function (b) {
      CAP_RULES.forEach(function (r) {
        if (r.re.test(b.type) && feats.indexOf(r.cap) < 0 && miss.indexOf(r.label) < 0) {
          miss.push(r.label);
        }
      });
    });
    return miss;
  }

  /* ================= 编译前检查（preflight） =================
   * 目的：把"人能一眼看懂的原因"挡在编译器前面。
   * arduino-cli 的报错是 C++ 语法级的，普通人根本看不出
   * "Uno 上用了 WiFi 积木"这种问题，所以这里先自己查一遍。
   * level=error 会拦截编译，warn 只提示。
   */
  function generatorForBoard(board) {
    if (boardRuntime(board) === 'micropython' && BF.mpyGenerator) return BF.mpyGenerator;
    return BF.generator;
  }

  function preflight(workspace, board) {
    var issues = [];
    if (!workspace) return issues;

    var blocks = workspace.getAllBlocks(false);
    var feats = (board && board.features) || [];
    var isMpy = boardRuntime(board) === 'micropython';
    var gen = generatorForBoard(board);

    function add(level, msg) { issues.push({ level: level, msg: msg }); }
    function has(type) {
      var found = false;
      blocks.forEach(function (b) { if (b.type === type) found = true; });
      return found;
    }
    function anyType(re) {
      var found = false;
      blocks.forEach(function (b) { if (re.test(b.type)) found = true; });
      return found;
    }

    // 1) 程序结构
    if (isMpy) {
      if (!has('bf_car_forever')) add('warn', '建议添加「重复执行」帽子块，否则循环体为空。');
      if (anyType(/^bf_car_line_/) && !has('bf_car_line_init')) {
        add('warn', '用了寻迹积木但没有「初始化五路灰度寻迹」，探头可能读不到值。');
      }
    } else {
      if (!has('bf_setup')) add('warn', '没有"初始化 setup"积木：引脚模式和串口不会被配置。');
      if (!has('bf_loop')) add('warn', '没有"重复执行 loop"积木：程序只会执行一次。');
    }

    // 2) 生成器是否覆盖了所有用到的积木
    var unknown = [];
    var reg = (gen && gen.forBlock) || {};
    blocks.forEach(function (b) {
      if (!reg[b.type] && unknown.indexOf(b.type) < 0) unknown.push(b.type);
    });
    if (unknown.length) {
      add('error', '这些积木没有代码生成规则，无法编译：' + unknown.join('、'));
    }

    // 3) 板卡能力是否匹配
    var miss = unsupportedFeatures(workspace, board);
    if (miss.length) {
      add('error', (board && board.name ? board.name : '当前板卡') +
        ' 不支持 ' + miss.join('/') + '，请切换到 ESP32 系列。');
    }

    if (isMpy) return issues;

    // 4) 同一引脚被设成互斥的模式
    var modeMap = {};
    blocks.forEach(function (b) {
      if (b.type !== 'bf_pin_mode') return;
      var pin = b.getFieldValue('PIN');
      var mode = b.getFieldValue('MODE');
      if (!pin) return;
      var isOut = mode === 'OUTPUT';
      if (modeMap[pin] && modeMap[pin].isOut !== isOut) {
        add('error', '引脚 ' + pin + ' 同时被设成 ' + modeMap[pin].mode + ' 和 ' + mode +
          '，输入/输出不能混用。');
      }
      modeMap[pin] = { mode: mode, isOut: isOut };
    });

    // 5) 网络/MQTT 的前置条件
    var usesNetwork = anyType(/^(bf_wifi_|bf_http_|bf_mqtt_)/);
    var hasWifiConnect = has('bf_wifi_connect');
    var usesMqtt = anyType(/^bf_mqtt_/);

    if (usesNetwork && !hasWifiConnect) {
      add('warn', '用了网络积木，但没有"连接 WiFi"积木，设备可能上不了网。');
    }
    if (usesMqtt && !has('bf_mqtt_connect')) {
      add('warn', '用了 MQTT 积木，但没有"连接 MQTT 服务器"积木。');
    }
    if (usesMqtt && !anyType(/^bf_mqtt_loop$/) && !has('bf_mqtt_connected')) {
      add('warn', '"MQTT 维持在线"没放进 loop，订阅的消息不会到达。');
    }

    return issues;
  }

  function reportIssues(issues) {
    var errors = 0;
    issues.forEach(function (it) {
      if (it.level === 'error') errors++;
      log((it.level === 'error' ? '[✗ 阻断] ' : '[! 提醒] ') + it.msg);
    });
    return errors;
  }

  function updateCodeStats() {
    var code = getActiveCodeText();
    var bytes = new Blob([code]).size;
    var lines = code.split('\n').length;
    var syncHint = state.codeSyncMode === 'manual' ? ' · 积木→代码：手动' : ' · 积木→代码：自动';
    if (state.codeDirty) syncHint += ' · 已手改（上传/编译以此为准）';
    var stats = lines + ' 行 · ' + bytes + ' 字节' + syncHint;

    if (!isMicroPythonBoard()) {
      var miss = unsupportedFeatures(state.workspace, state.board);
      if (miss.length) {
        stats += ' · ⚠ ' + (state.board.name || '当前板卡') + ' 不支持' + miss.join('/');
        el.codeStats.classList.add('is-busy');
      } else {
        el.codeStats.classList.remove('is-busy');
      }
    } else {
      el.codeStats.classList.remove('is-busy');
    }

    el.codeStats.textContent = stats;
  }

  function refreshCode(options) {
    syncCodeFromBlocks(options || {});
    updateCodeStats();
    updateCodePanelMode();
  }

  function scheduleRefresh() {
    clearTimeout(codeTimer);
    codeTimer = setTimeout(function () {
      syncCodeFromBlocks();
      updateCodeStats();
      autosave();
    }, 150);
  }

  /* ================= 项目序列化 ================= */

  function migrateAutosaveBoardId(id) {
    if (id === DEFAULT_BOARD_ID) return id;
    return DEFAULT_BOARD_ID;
  }

  function serialize() {
    return {
      format: 'blockforge-project',
      version: 2,
      board: state.board ? state.board.id : DEFAULT_BOARD_ID,
      workspace: Blockly.serialization.workspaces.save(state.workspace),
      code: getActiveCodeText(),
      codeDirty: !!state.codeDirty,
      codeSyncMode: state.codeSyncMode || 'auto',
      savedAt: new Date().toISOString()
    };
  }

  function deserialize(data) {
    if (!data || data.format !== 'blockforge-project') {
      throw new Error('不是有效的 BlockForge 工程文件');
    }
    if ((!data.version || data.version < 2) && data.board) {
      data.board = migrateAutosaveBoardId(data.board);
    }

    var savedCode = (data.version >= 2 && typeof data.code === 'string') ? data.code : null;
    var savedDirty = (data.version >= 2) ? !!data.codeDirty : false;
    if (data.version >= 2 && (data.codeSyncMode === 'manual' || data.codeSyncMode === 'auto')) {
      state.codeSyncMode = data.codeSyncMode;
      applyCodeSyncModeUi();
    }

    var b = boardById(data.board) || defaultBoard();
    if (data.board && data.board !== b.id) {
      data.board = b.id;
    }
    if (b && b.id !== (state.board && state.board.id)) {
      // 必须重建工具箱：否则从 Uno 工程切回来时，
      // 左侧仍是上一块板卡的类别（Uno 上会出现本不该有的“网络 WiFi”）
      applyBoard(b, true);
      el.boardSelect.value = b.id;
    }
    Blockly.serialization.workspaces.load(data.workspace || {}, state.workspace);

    if (savedCode !== null) {
      state.codeDirty = savedDirty;
      markEditorDirty(savedDirty);
      if (savedDirty) {
        setEditorText(savedCode, { focus: false });
      } else {
        syncCodeFromBlocks({ force: state.codeSyncMode !== 'manual' });
      }
      updateCodeStats();
      updateCodePanelMode();
    } else {
      state.codeDirty = false;
      markEditorDirty(false);
      refreshCode();
    }
  }

  function autosave() {
    try {
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(serialize()));
    } catch (e) { /* 存储满或隐私模式，忽略 */ }
  }

  /* ================= 板卡 ================= */

  function updateBoardLabel() {
    if (el.boardLabel && state.board) {
      el.boardLabel.textContent = state.board.name.replace(/\s*\(MicroPython\)\s*$/, '');
    }
  }

  function applyBoard(board, rebuildToolbox) {
    state.board = board || defaultBoard();
    BF.currentBoard = state.board;
    state.codeDirty = false;
    markEditorDirty(false);
    updateBoardLabel();
    if (el.boardSelect && state.board) el.boardSelect.value = state.board.id;

    if (state.workspace && rebuildToolbox !== false) {
      state.workspace.updateToolbox(BF.buildToolbox(board));
    }
    refreshPinFields();
    refreshCode();
    updateCodePanelMode();
    detectToolchain();
  }

  /** 板卡切换后，把已放置在画布上的引脚下拉项换成新板卡的引脚 */
  function refreshPinFields() {
    if (!state.workspace) return;
    state.workspace.getAllBlocks(false).forEach(function (block) {
      block.inputList.forEach(function (input) {
        input.fieldRow.forEach(function (field) {
          if (field && field.bfPinKind) {
            var options = BF.pinMenu(field.bfPinKind);
            field.menuGenerator_ = options;
            field.generatedOptions_ = null;
            if (typeof field.forceRerender === 'function') field.forceRerender();
          }
        });
      });
    });
  }

  /* ================= 工作区 ================= */

  var EXAMPLES = window.BF_EXAMPLES || [];

  /** 载入内置示例；silent=true 时不弹确认（用于首次启动） */
  function loadExampleById(id, silent) {
    var ex = null, i;
    for (i = 0; i < EXAMPLES.length; i++) if (EXAMPLES[i].id === id) ex = EXAMPLES[i];
    if (!ex) return false;

    function apply() {
      var b = boardById(ex.board);
      if (b && b.id !== state.board.id) {
        applyBoard(b, true);
        el.boardSelect.value = b.id;
      }

      state.workspace.clear();
      Blockly.serialization.workspaces.load(ex.workspace, state.workspace);
      state.projectPath = null;
      refreshCode();
      autosave();
      Blockly.svgResize(state.workspace);

      setStatus('已载入示例：' + ex.name, 'is-ok');
      if (ex.note) log('[示例] ' + ex.name + ' —— ' + ex.note);
    }

    if (silent || !state.workspace.getAllBlocks(false).length) {
      apply();
    } else {
      bfConfirm('载入示例会替换当前画布内容，确定吗？', function (ok) {
        if (ok) apply();
        else el.exampleSelect.value = '';
      });
    }
    return true;
  }

  function initWorkspace() {
    var options = {
      toolbox: BF.buildToolbox(state.board),
      media: 'vendor/media/',      // 缩放/垃圾桶图标，缺了会显示成白方块
      grid: { spacing: 24, length: 3, colour: '#e6ecf3', snap: true },
      zoom: { controls: true, wheel: true, startScale: 0.85, maxScale: 2.2, minScale: 0.35 },
      move: { scrollbars: true, drag: true, wheel: true },
      trashcan: true,
      renderer: 'zelos',
      sounds: false
    };

    try {
      state.workspace = Blockly.inject('blocklyDiv', options);
    } catch (e) {
      options.renderer = 'geras';
      state.workspace = Blockly.inject('blocklyDiv', options);
    }

    state.workspace.addChangeListener(function (event) {
      if (event.isUiEvent) return;
      scheduleRefresh();
    });

    window.addEventListener('resize', function () {
      Blockly.svgResize(state.workspace);
      refreshEditorLayout();
    });
  }

  function restoreOrExample() {
    var raw = null;
    try {
      raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) raw = localStorage.getItem(LEGACY_AUTOSAVE_KEY);
    } catch (e) { }
    if (raw) {
      try {
        deserialize(JSON.parse(raw));
        autosave();
        try { localStorage.removeItem(LEGACY_AUTOSAVE_KEY); } catch (e2) { }
        if (isMicroPythonBoard()) {
          setStatus('已恢复上次工程（竞赛小车）', 'is-ok');
        } else {
          setStatus('已恢复上次工程（' + (state.board && state.board.name) + '）', 'is-ok');
        }
        return;
      } catch (e) {
        log('恢复自动保存失败：' + e.message);
      }
    }
    // 首次启动：保持默认竞赛小车板，不自动载入 Arduino 示例
    applyBoard(defaultBoard(), true);
    el.boardSelect.value = state.board.id;
    refreshCode();
    setStatus('竞赛小车 · 拖积木或在右侧编辑 Python 后上传', 'is-ok');
  }

  /* ================= 文件操作 ================= */

  async function saveProject(forceDialog) {
    var data = serialize();
    var text = JSON.stringify(data, null, 2);

    if (bridge && bridge.project) {
      var res = await bridge.project.save(text, !!forceDialog || !state.projectPath);
      if (res && res.ok) {
        state.projectPath = res.path;
        setStatus('已保存：' + res.path, 'is-ok');
      } else if (res && res.error) {
        setStatus('保存失败：' + res.error, 'is-err');
      }
      return;
    }

    download('blockforge-project.bfproj', text);
    setStatus('已导出工程文件', 'is-ok');
  }

  async function openProject() {
    if (bridge && bridge.project) {
      var res = await bridge.project.open();
      if (!res || !res.ok) {
        if (res && res.error) setStatus('打开失败：' + res.error, 'is-err');
        return;
      }
      try {
        deserialize(JSON.parse(res.content));
        state.projectPath = res.path;
        setStatus('已打开：' + res.path, 'is-ok');
      } catch (e) {
        setStatus('文件格式错误：' + e.message, 'is-err');
      }
      return;
    }

    // 浏览器模式：用隐藏的 input 选择文件
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = '.bfproj,.json';
    input.onchange = function () {
      var file = input.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          deserialize(JSON.parse(reader.result));
          setStatus('已打开：' + file.name, 'is-ok');
        } catch (e) {
          setStatus('文件格式错误：' + e.message, 'is-err');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  async function newProject() {
    if (state.workspace.getAllBlocks(false).length) {
      var ok = await new Promise(function (resolve) {
        bfConfirm('新建会清空当前画布，确定吗？', function (r) { resolve(r); });
      });
      if (!ok) return;
    }
    state.workspace.clear();
    state.projectPath = null;
    state.codeDirty = false;
    var car = defaultBoard();
    if (car && (!state.board || state.board.id !== car.id)) {
      applyBoard(car, true);
      el.boardSelect.value = car.id;
    }
    markEditorDirty(false);
    refreshCode();
    autosave();
    setStatus('已新建空白工程', 'is-ok');
  }

  /* ================= 编译 / 上传 ================= */

  async function runFirmwareAction(kind) {
    if (!bridge || !bridge.firmware) {
      setStatus('请使用桌面客户端', 'is-err');
      return;
    }
    var port = el.portSelect.value;
    if (!port) {
      setStatus('请先选择 UART 串口（CH340 一侧）', 'is-err');
      return;
    }
    var msg = kind === 'init'
      ? '将全片擦除并烧录 GuJian 固件，并预装 drivers。\n请关闭 Thonny，确认继续？'
      : '将覆盖板载底层驱动（chassis.py 等），不修改 main.py。\n确认继续？';
    var ok = await new Promise(function (resolve) {
      bfConfirm(msg, function (r) { resolve(r); });
    });
    if (!ok) return;

    state.compiling = true;
    setBusyButtons(true);
    setStatus(kind === 'init' ? '正在初始化固件…' : '正在同步驱动…', 'is-busy');
    var actKind = kind === 'init' ? 'firmware-init' : 'firmware-sync';
    activityBegin(actKind, kind === 'init' ? '正在初始化固件' : '正在同步底层驱动');
    log('=== ' + (kind === 'init' ? '初始化固件' : '同步驱动') + ' @ ' + new Date().toLocaleTimeString() + ' ===');

    try {
      var res = kind === 'init'
        ? await bridge.firmware.init(port)
        : await bridge.firmware.syncDrivers(port);
      if (res.output) {
        log(res.output);
        activityFeed(res.output);
      }
      var okMsg = kind === 'init' ? '固件流程已结束，可尝试上传 main.py' : '驱动已同步到板载';
      setStatus(res.ok ? '操作完成' : (res.error || '失败'), res.ok ? 'is-ok' : 'is-err');
      activityEnd(!!res.ok, res.ok ? okMsg : (res.error || '请查看完整日志'));
    } catch (e) {
      setStatus(e.message, 'is-err');
      activityEnd(false, e.message);
    } finally {
      state.compiling = false;
      setBusyButtons(false);
    }
  }

  function setBusyButtons(disabled) {
    el.btnVerify.disabled = disabled;
    el.btnUpload.disabled = disabled;
    if (el.btnInitFirmware) el.btnInitFirmware.disabled = disabled;
    if (el.btnSyncDrivers) el.btnSyncDrivers.disabled = disabled;
  }

  async function runBuild(upload) {
    if (state.compiling) return;

    if (!bridge) {
      setStatus('浏览器模式无法上传，请使用桌面客户端', 'is-err');
      return;
    }

    var port = el.portSelect.value;
    if (upload && !port) {
      setStatus('请先选择串口', 'is-err');
      return;
    }

    if (isMicroPythonBoard()) {
      if (!upload) {
        setStatus('MicroPython 板卡请直接点「上传」', 'is-ok');
        return;
      }
      if (!bridge.transport) {
        setStatus('需要更新桌面端（transport 模块）', 'is-err');
        return;
      }
      var codeM = getActiveCodeText();
      if (!codeM.trim()) {
        setStatus('代码为空', 'is-err');
        return;
      }
      state.compiling = true;
      setBusyButtons(true);
      setStatus('正在上传 main.py…', 'is-busy');
      activityBegin('upload', '正在上传 main.py');
      log('=== 上传 MicroPython @ ' + new Date().toLocaleTimeString() + ' ===');
      try {
        var entry = (state.board.upload && state.board.upload.entry) || 'main.py';
        var resM = await bridge.transport.upload({
          code: codeM,
          port: port,
          entry: entry
        });
        if (resM.output) {
          log(resM.output);
          activityFeed(resM.output);
        }
        setStatus(resM.ok ? '上传成功' : (resM.error || '上传失败'), resM.ok ? 'is-ok' : 'is-err');
        activityEnd(!!resM.ok, resM.ok ? '设备已复位并开始运行脚本' : (resM.error || '上传失败'));
      } catch (err) {
        setStatus(err.message, 'is-err');
        activityEnd(false, err.message);
      } finally {
        state.compiling = false;
        setBusyButtons(false);
      }
      return;
    }

    if (!bridge.build) return;

    var code = getActiveCodeText();
    if (/代码生成失败/.test(code)) {
      setStatus('代码有错误，已中止', 'is-err');
      return;
    }

    var issues = preflight(state.workspace, state.board);
    if (issues.length) {
      log('--- 编译前检查 ---');
      var errors = reportIssues(issues);
      if (errors) {
        setStatus('编译前检查发现 ' + errors + ' 个致命问题，已中止', 'is-err');
        return;
      }
    }

    state.compiling = true;
    setBusyButtons(true);
    setStatus(upload ? '正在编译并上传…' : '正在编译…', 'is-busy');
    activityBegin('build', upload ? '正在编译并上传' : '正在编译');
    log('=== ' + (upload ? '编译并上传' : '编译') + ' @ ' + new Date().toLocaleTimeString() + ' ===');

    try {
      var res = await bridge.build.run({
        code: code,
        boardId: state.board.id,
        fqbn: state.board.fqbn,
        port: port,
        upload: !!upload
      });
      if (res.output) {
        log(res.output);
        activityFeed(res.output);
      }
      if (res.ok) {
        setStatus(upload ? '上传成功，设备已开始运行' : '编译通过', 'is-ok');
        activityEnd(true, upload ? '编译上传完成' : '编译通过');
      } else {
        setStatus((upload ? '上传失败：' : '编译失败：') + (res.error || '未知错误'), 'is-err');
        activityEnd(false, res.error || '请查看完整日志');
      }
    } catch (err) {
      setStatus('调用编译器出错：' + err.message, 'is-err');
      activityEnd(false, err.message);
    } finally {
      state.compiling = false;
      setBusyButtons(false);
    }
  }

  /* ================= 串口 ================= */

  async function refreshPorts() {
    if (!bridge || !bridge.serial) {
      el.toolchainInfo.textContent = '浏览器模式（无串口）';
      return;
    }
    try {
      var ports = await bridge.serial.list();
      var keep = el.portSelect.value;
      el.portSelect.innerHTML = '<option value="">未连接</option>';
      (ports || []).forEach(function (p) {
        var opt = document.createElement('option');
        opt.value = p.path;
        opt.textContent = p.label || p.path;
        el.portSelect.appendChild(opt);
      });
      if (keep) el.portSelect.value = keep;
    } catch (e) {
      log('枚举串口失败：' + e.message);
    }
  }

  async function toggleSerial() {
    if (!bridge || !bridge.serial) {
      setStatus('浏览器模式不支持串口，请用桌面端', 'is-err');
      return;
    }

    if (state.serialOpen) {
      await bridge.serial.close();
      state.serialOpen = false;
      el.btnSerialToggle.textContent = '打开串口';
      el.serialInput.disabled = true;
      setStatus('串口已关闭', 'is-ok');
      return;
    }

    var port = el.portSelect.value;
    if (!port) { setStatus('请先选择串口', 'is-err'); return; }

    var baud = parseInt(el.serialBaud.value, 10) || 115200;
    var res = await bridge.serial.open(port, baud);
    if (res && res.ok) {
      state.serialOpen = true;
      state.serialPort = port;
      el.btnSerialToggle.textContent = '关闭串口';
      el.serialInput.disabled = false;
      appendSerial(
        '── 已连接 ' + port + ' · ' + baud + ' ──\n' +
        '提示：只有代码里写了 print() 才会有文字；打开串口时会自动复位板子以刷新输出。\n' +
        '若仍空白，请在上传前打开串口，或给循环里加 print。\n\n'
      );
      setStatus('串口已打开：' + port, 'is-ok');
    } else {
      setStatus('打开串口失败：' + ((res && res.error) || '未知'), 'is-err');
    }
  }

  function appendSerial(text) {
    el.serialView.textContent += text;
    if (el.serialAutoScroll.checked) {
      el.serialView.scrollTop = el.serialView.scrollHeight;
    }
  }

  /* ================= 工具链 ================= */

  async function detectToolchain() {
    if (!bridge) {
      el.toolchainInfo.textContent = '浏览器调试模式';
      el.btnVerify.disabled = true;
      el.btnUpload.disabled = true;
      return;
    }
    if (isMicroPythonBoard()) {
      el.btnVerify.disabled = true;
      el.btnUpload.disabled = false;
      if (!bridge.transport) {
        el.toolchainInfo.textContent = 'MicroPython 板卡 · 请用完整桌面客户端';
        el.toolchainInfo.className = 'muted is-err';
        return;
      }
      var tr = await bridge.transport.detect();
      var mp = tr.mpremote;
      var gj = tr.gujianPath || 'GuJian';
      if (mp && mp.found) {
        var tag = mp.bundled ? '内置' : '系统';
        el.toolchainInfo.textContent = tag + ' mpremote ' + mp.version + ' · ' + gj;
        el.toolchainInfo.className = 'muted is-ok';
        el.toolchainInfo.style.cursor = '';
        el.toolchainInfo.onclick = null;
      } else {
        el.toolchainInfo.textContent = '内置工具链未安装 · 见 setup-windows.md';
        el.toolchainInfo.className = 'muted is-err';
        el.toolchainInfo.style.cursor = 'pointer';
        el.toolchainInfo.onclick = function () {
          bfAlert('离线版需内置 Python 工具链（mpremote / esptool / pyserial）。\n\n' +
                '开发者在项目根目录执行一次：\n  npm run setup:toolchain\n\n' +
                '完成后重启 BlockForge。\n' +
                '最终用户应使用已打包的安装程序，无需 pip。');
        };
      }
      return;
    }

    if (!bridge.toolchain) return;
    var info = await bridge.toolchain.detect();
    if (info && info.found) {
      el.toolchainInfo.textContent = 'arduino-cli ' + info.version;
      el.toolchainInfo.className = 'muted is-ok';
      el.toolchainInfo.onclick = null;
    } else {
      el.toolchainInfo.textContent = 'Arduino 板需 arduino-cli（小车请换 ESP32-S3 竞赛小车板）';
      el.toolchainInfo.className = 'muted is-err';
      el.toolchainInfo.style.cursor = 'pointer';
      el.toolchainInfo.onclick = function () {
        bfAlert('当前是 Arduino/C++ 板卡模式，需要安装 arduino-cli。\n\n' +
              '若做 ESP32-S3 竞赛小车：请在顶栏「板卡」中选择\n「ESP32-S3 竞赛小车 (MicroPython)」，无需 arduino-cli。');
      };
    }
  }

  /* ================= 分栏宽度 ================= */

  function applySideWidth(px) {
    if (!el.workspaceShell) return;
    var maxW = Math.max(320, Math.floor(window.innerWidth * 0.72));
    var w = Math.max(280, Math.min(maxW, px));
    el.workspaceShell.style.setProperty('--side-width', w + 'px');
    try { localStorage.setItem(SIDE_WIDTH_KEY, String(w)); } catch (e) { /* ignore */ }
    if (state.workspace) Blockly.svgResize(state.workspace);
    refreshEditorLayout();
  }

  function restoreSideWidth() {
    var px = 420;
    try {
      var raw = localStorage.getItem(SIDE_WIDTH_KEY);
      if (raw) px = parseInt(raw, 10) || px;
    } catch (e) { /* ignore */ }
    applySideWidth(px);
  }

  function bindPanelResize() {
    if (!el.panelResizer || !el.workspaceShell || !el.sidePanel) return;
    var dragging = false;
    var startX = 0;
    var startW = 0;

    el.panelResizer.addEventListener('mousedown', function (e) {
      dragging = true;
      startX = e.clientX;
      startW = el.sidePanel.getBoundingClientRect().width;
      el.workspaceShell.classList.add('is-resizing');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      var dx = startX - e.clientX;
      applySideWidth(startW + dx);
    });

    document.addEventListener('mouseup', function () {
      if (!dragging) return;
      dragging = false;
      el.workspaceShell.classList.remove('is-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    });
  }

  function pauseBlockCodeSync() {
    clearTimeout(codeTimer);
  }

  function applyCodeSyncModeUi() {
    if (el.codeSyncModeSelect) {
      el.codeSyncModeSelect.value = state.codeSyncMode === 'manual' ? 'manual' : 'auto';
    }
    try {
      localStorage.setItem(CODE_SYNC_MODE_KEY, state.codeSyncMode);
    } catch (e) { /* ignore */ }
    if (el.btnSyncFromBlocks) {
      el.btnSyncFromBlocks.style.display = state.codeSyncMode === 'manual' ? '' : '';
    }
    updateCodeStats();
  }

  function setCodeSyncMode(mode) {
    state.codeSyncMode = (mode === 'manual') ? 'manual' : 'auto';
    applyCodeSyncModeUi();
    autosave();
  }

  function onEditorDirty() {
    markEditorDirty(true);
    updateCodeStats();
    autosave();
  }

  function initCodeEditor() {
    if (!el.codeEditor || !el.codeEditorWrap) return;

    var hooks = {
      onEngage: function () {
        state.codeEditorFocused = true;
        pauseBlockCodeSync();
      },
      onDirty: onEditorDirty,
      onSave: function () { saveProject(false); },
      onFocus: function () {
        state.codeEditorFocused = true;
        pauseBlockCodeSync();
      },
      onBlur: function () {
        state.codeEditorFocused = false;
      },
      onComposeStart: function () {
        state.codeComposing = true;
        pauseBlockCodeSync();
      },
      onComposeEnd: function () {
        state.codeComposing = false;
        updateCodeStats();
      }
    };

    if (BF.codeEditor && typeof BF.codeEditor.init === 'function') {
      BF.codeEditor.init(el.codeEditor, el.codeEditorWrap, hooks);
    }
    refreshEditorLayout();
  }

  /* ================= UI 绑定 ================= */

  function bindTabs() {
    var tabs = document.querySelectorAll('.tab');
    var panes = document.querySelectorAll('.tab-pane');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        panes.forEach(function (p) { p.classList.remove('active'); });
        tab.classList.add('active');
        document.querySelector('[data-pane="' + tab.dataset.tab + '"]').classList.add('active');
        if (tab.dataset.tab === 'code') {
          Blockly.svgResize(state.workspace);
          refreshCode();
          refreshEditorLayout();
        }
      });
    });
  }

  function bindUI() {
    // 板卡列表
    BOARDS.forEach(function (b) {
      var opt = document.createElement('option');
      opt.value = b.id;
      opt.textContent = b.name;
      el.boardSelect.appendChild(opt);
    });

    if (BOARDS.length > 1) {
      el.boardSelect.addEventListener('change', function () {
        var b = boardById(el.boardSelect.value);
        if (!b) return;
        applyBoard(b, true);
        setStatus('已切换到 ' + b.name + '，请核对引脚编号', 'is-ok');
      });
    }

    // 示例下拉：选项来自 examples.js，主程序不写死任何示例
    EXAMPLES.forEach(function (ex) {
      var opt = document.createElement('option');
      opt.value = ex.id;
      opt.textContent = ex.name;
      el.exampleSelect.appendChild(opt);
    });

    el.exampleSelect.addEventListener('change', function () {
      if (!el.exampleSelect.value) return;
      loadExampleById(el.exampleSelect.value, false);
    });

    el.btnNew.addEventListener('click', newProject);    el.btnOpen.addEventListener('click', openProject);
    el.btnSave.addEventListener('click', function () { saveProject(false); });

    // 自绘标题栏：窗口控制按钮
    if (el.btnWinMin) el.btnWinMin.addEventListener('click', function () { if (bridge && bridge.window) bridge.window.minimize(); });
    if (el.btnWinMax) el.btnWinMax.addEventListener('click', function () { if (bridge && bridge.window) bridge.window.toggleMaximize(); });
    if (el.btnWinClose) el.btnWinClose.addEventListener('click', function () { if (bridge && bridge.window) bridge.window.close(); });

    el.btnVerify.addEventListener('click', function () { runBuild(false); });
    el.btnUpload.addEventListener('click', function () { runBuild(true); });
    if (el.btnInitFirmware) {
      el.btnInitFirmware.addEventListener('click', function () { runFirmwareAction('init'); });
    }
    if (el.btnSyncDrivers) {
      el.btnSyncDrivers.addEventListener('click', function () { runFirmwareAction('sync'); });
    }
    if (el.codeSyncModeSelect) {
      applyCodeSyncModeUi();
      el.codeSyncModeSelect.addEventListener('change', function () {
        setCodeSyncMode(el.codeSyncModeSelect.value);
        setStatus(
          state.codeSyncMode === 'manual'
            ? '已切换：改积木后请点「从积木刷新」更新代码'
            : '已切换：积木变更将自动更新代码区',
          'is-ok'
        );
      });
    }

    if (el.btnSyncFromBlocks) {
      el.btnSyncFromBlocks.title = '用当前积木重新生成代码（会覆盖手改内容）';
      el.btnSyncFromBlocks.setAttribute('type', 'button');
      el.btnSyncFromBlocks.addEventListener('click', function () {
        function doRefresh() {
          state.codeDirty = false;
          markEditorDirty(false);
          syncCodeFromBlocks({ force: true, clearHistory: true });
          if (BF.codeEditor && BF.codeEditor.resyncInput) BF.codeEditor.resyncInput();
          updateCodeStats();
          updateCodePanelMode();
          if (BF.codeEditor && BF.codeEditor.resyncFocus) BF.codeEditor.resyncFocus();
          setStatus('已从积木刷新代码', 'is-ok');
        }
        if (!state.codeDirty) {
          doRefresh();
          return;
        }
        bfConfirm('将覆盖手改内容，确定？', function (ok) {
          if (ok) doRefresh();
          else if (BF.codeEditor && BF.codeEditor.resyncFocus) BF.codeEditor.resyncFocus();
        });
      });
    }

    el.btnRefreshPorts.addEventListener('click', refreshPorts);
    el.btnSerialToggle.addEventListener('click', toggleSerial);
    el.btnSerialClear.addEventListener('click', function () { el.serialView.textContent = ''; });
    el.btnClearLog.addEventListener('click', function () { el.logView.textContent = ''; });

    el.btnCopyCode.addEventListener('click', function () {
      navigator.clipboard.writeText(getActiveCodeText() || '');
      setStatus('代码已复制到剪贴板', 'is-ok');
    });

    el.serialInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && state.serialOpen && bridge) {
        bridge.serial.write(el.serialInput.value + '\n');
        appendSerial('> ' + el.serialInput.value + '\n');
        el.serialInput.value = '';
      }
    });

    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (codeEditorHasFocus()) {
        if (e.key === 's' || e.key === 'S') {
          e.preventDefault();
          saveProject(e.shiftKey);
        }
        return;
      }
      if (e.key === 's' || e.key === 'S') { e.preventDefault(); saveProject(e.shiftKey); }
      else if (e.key === 'o' || e.key === 'O') { e.preventDefault(); openProject(); }
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); newProject(); }
    });

    if (bridge) {
      bridge.onSerialData(function (text) { appendSerial(text); });

      // 原生菜单（F7 编译 / F8 上传 / Ctrl+S 等）转成界面动作
      if (bridge.onMenuAction) {
        bridge.onMenuAction(function (action) {
          if (action === 'new') newProject();
          else if (action === 'open') openProject();
          else if (action === 'save') saveProject(false);
          else if (action === 'verify') runBuild(false);
          else if (action === 'upload') runBuild(true);
          else if (action === 'refresh-ports') refreshPorts();
          else if (action === 'init-firmware') runFirmwareAction('init');
          else if (action === 'sync-drivers') runFirmwareAction('sync');
          else if (action && action.indexOf('edit-') === 0) handleEditMenuAction(action);
        });
      }

      if (bridge.onBuildLog) {
        bridge.onBuildLog(function (line) {
          appendBuildLog(line);
        });
      }
    }
  }

  /* ================= 启动 ================= */

  async function boot() {
    if (!BOARDS.length) {
      document.body.innerHTML = '<p style="padding:40px">未找到板卡描述文件 boards/boards.js，请检查目录结构。</p>';
      return;
    }

    state.board = defaultBoard();

    // 先加载可配置积木包，再初始化工具箱（包分类会注入 BF.packageCategories）
    try {
      if (BF.loadPackages) await BF.loadPackages();
    } catch (e) {
      console.error('积木包加载失败：', e);
    }

    bindTabs();
    initWorkspace();
    initCodeEditor();
    if (BF.activity && BF.activity.bind) BF.activity.bind();
    restoreSideWidth();
    bindPanelResize();
    bindUI();
    applyCodeSyncModeUi();
    el.boardSelect.value = state.board.id;
    BF.currentBoard = state.board;
    applyBoard(state.board, true);
    updateCodePanelMode();

    restoreOrExample();
    detectToolchain();
    refreshPorts();

    setInterval(function () {
      if (bridge && bridge.serial) refreshPorts();
    }, 5000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  // 对外暴露，便于自动化测试与后续扩展包复用同一套能力检查
  BF.unsupportedFeatures = unsupportedFeatures;
  BF.preflight = preflight;
  // 对当前画布做一次检查（自动化测试用，也可给未来的"问题面板"复用）
  BF.diagnose = function () { return preflight(state.workspace, state.board); };
})();
