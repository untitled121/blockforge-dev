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
  var AUTOSAVE_KEY = 'blockforge.autosave.v1';

  var state = {
    board: null,
    workspace: null,
    serialOpen: false,
    serialPort: '',
    compiling: false,
    projectPath: null
  };

  /* ================= DOM ================= */
  var $ = function (id) { return document.getElementById(id); };
  var el = {
    boardSelect: $('boardSelect'),
    portSelect: $('portSelect'),
    btnRefreshPorts: $('btnRefreshPorts'),
    exampleSelect: $('exampleSelect'),
    btnNew: $('btnNew'),
    btnOpen: $('btnOpen'),
    btnSave: $('btnSave'),
    btnVerify: $('btnVerify'),
    btnUpload: $('btnUpload'),
    codeView: $('codeView').querySelector('code'),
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
    toolchainInfo: $('toolchainInfo')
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

  function currentCode() {
    try {
      return BF.generator.workspaceToCode(state.workspace);
    } catch (err) {
      return '// 代码生成失败：' + err.message + '\n// 请检查是否有积木连接不完整';
    }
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
  function preflight(workspace, board) {
    var issues = [];
    if (!workspace) return issues;

    var blocks = workspace.getAllBlocks(false);
    var feats = (board && board.features) || [];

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
    if (!has('bf_setup')) add('warn', '没有"初始化 setup"积木：引脚模式和串口不会被配置。');
    if (!has('bf_loop')) add('warn', '没有"重复执行 loop"积木：程序只会执行一次。');

    // 2) 生成器是否覆盖了所有用到的积木
    var unknown = [];
    blocks.forEach(function (b) {
      if (!BF.generator.forBlock[b.type] && unknown.indexOf(b.type) < 0) unknown.push(b.type);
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

  function refreshCode() {
    var code = currentCode();
    el.codeView.textContent = code;
    var bytes = new Blob([code]).size;
    var lines = code.split('\n').length;
    el.codeStats.textContent = lines + ' 行 · ' + bytes + ' 字节';

    var miss = unsupportedFeatures(state.workspace, state.board);
    if (miss.length) {
      el.codeStats.textContent += ' · ⚠ ' + (state.board.name || '当前板卡') + ' 不支持' + miss.join('/');
      el.codeStats.classList.add('is-busy');
    } else {
      el.codeStats.classList.remove('is-busy');
    }
  }

  function scheduleRefresh() {
    clearTimeout(codeTimer);
    codeTimer = setTimeout(function () {
      refreshCode();
      autosave();
    }, 150);
  }

  /* ================= 项目序列化 ================= */

  function serialize() {
    return {
      format: 'blockforge-project',
      version: 1,
      board: state.board ? state.board.id : 'esp32-devkit',
      workspace: Blockly.serialization.workspaces.save(state.workspace),
      savedAt: new Date().toISOString()
    };
  }

  function deserialize(data) {
    if (!data || data.format !== 'blockforge-project') {
      throw new Error('不是有效的 BlockForge 工程文件');
    }
    var b = boardById(data.board);
    if (b && b.id !== (state.board && state.board.id)) {
      // 必须重建工具箱：否则从 Uno 工程切回来时，
      // 左侧仍是上一块板卡的类别（Uno 上会出现本不该有的“网络 WiFi”）
      applyBoard(b, true);
      el.boardSelect.value = b.id;
    }
    Blockly.serialization.workspaces.load(data.workspace || {}, state.workspace);
    refreshCode();
  }

  function autosave() {
    try {
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(serialize()));
    } catch (e) { /* 存储满或隐私模式，忽略 */ }
  }

  /* ================= 板卡 ================= */

  function applyBoard(board, rebuildToolbox) {
    state.board = board;
    BF.currentBoard = board;

    if (state.workspace && rebuildToolbox !== false) {
      state.workspace.updateToolbox(BF.buildToolbox(board));
    }
    refreshPinFields();
    refreshCode();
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

    if (!silent && state.workspace.getAllBlocks(false).length &&
        !confirm('载入示例会替换当前画布内容，确定吗？')) {
      el.exampleSelect.value = '';
      return false;
    }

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
    });
  }

  function restoreOrExample() {
    var raw = null;
    try { raw = localStorage.getItem(AUTOSAVE_KEY); } catch (e) { }
    if (raw) {
      try {
        deserialize(JSON.parse(raw));
        setStatus('已恢复上次编辑的内容', 'is-ok');
        return;
      } catch (e) {
        log('恢复自动保存失败：' + e.message);
      }
    }
    // 首次启动没有自动保存时，直接载入第一个示例（loadExampleById 内部会写状态栏）
    if (!loadExampleById(EXAMPLES.length ? EXAMPLES[0].id : null, true)) {
      refreshCode();
      setStatus('空白画布，从左侧拖入积木开始', 'is-ok');
    }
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
    if (state.workspace.getAllBlocks(false).length &&
        !confirm('新建会清空当前画布，确定吗？')) return;
    state.workspace.clear();
    state.projectPath = null;
    refreshCode();
    autosave();
    setStatus('已新建空白工程', 'is-ok');
  }

  /* ================= 编译 / 上传 ================= */

  async function runBuild(upload) {
    if (state.compiling) return;

    if (!bridge || !bridge.build) {
      setStatus('浏览器模式无法调用本地编译器，请在桌面端运行', 'is-err');
      log('[提示] 编译烧录需要 Electron 桌面环境 + arduino-cli。\n' +
          '当前是浏览器调试模式，可以正常拖积木和生成代码。');
      return;
    }

    var port = el.portSelect.value;
    if (upload && !port) {
      setStatus('请先选择串口', 'is-err');
      return;
    }

    var code = currentCode();
    if (/代码生成失败/.test(code)) {
      setStatus('代码有错误，已中止', 'is-err');
      return;
    }

    // 编译前自检：先拦住能解释得清的问题，不要把天书一样的编译器报错甩给用户
    var issues = preflight(state.workspace, state.board);
    if (issues.length) {
      log('--- 编译前检查 ---');
      var errors = reportIssues(issues);
      if (errors) {
        setStatus('编译前检查发现 ' + errors + ' 个致命问题，已中止（详见构建日志）', 'is-err');
        return;
      }
    }

    state.compiling = true;
    el.btnVerify.disabled = true;
    el.btnUpload.disabled = true;
    setStatus(upload ? '正在编译并上传…' : '正在编译…', 'is-busy');
    log('=== ' + (upload ? '编译并上传' : '编译') + ' @ ' + new Date().toLocaleTimeString() + ' ===');

    try {
      var res = await bridge.build.run({
        code: code,
        boardId: state.board.id,
        fqbn: state.board.fqbn,
        port: port,
        upload: !!upload
      });
      if (res.output) log(res.output);
      if (res.ok) {
        setStatus(upload ? '上传成功，设备已开始运行' : '编译通过', 'is-ok');
      } else {
        setStatus((upload ? '上传失败：' : '编译失败：') + (res.error || '未知错误'), 'is-err');
      }
    } catch (err) {
      setStatus('调用编译器出错：' + err.message, 'is-err');
    } finally {
      state.compiling = false;
      el.btnVerify.disabled = false;
      el.btnUpload.disabled = false;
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

    var res = await bridge.serial.open(port, parseInt(el.serialBaud.value, 10));
    if (res && res.ok) {
      state.serialOpen = true;
      state.serialPort = port;
      el.btnSerialToggle.textContent = '关闭串口';
      el.serialInput.disabled = false;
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
    if (!bridge || !bridge.toolchain) {
      el.toolchainInfo.textContent = '浏览器调试模式';
      el.btnVerify.disabled = true;
      el.btnUpload.disabled = true;
      return;
    }
    var info = await bridge.toolchain.detect();
    if (info && info.found) {
      el.toolchainInfo.textContent = 'arduino-cli ' + info.version;
      el.toolchainInfo.className = 'muted is-ok';
    } else {
      el.toolchainInfo.textContent = '未找到 arduino-cli（点击查看安装说明）';
      el.toolchainInfo.className = 'muted is-err';
      el.toolchainInfo.style.cursor = 'pointer';
      el.toolchainInfo.onclick = function () {
        alert('需要先安装 arduino-cli 才能编译上传：\n\n' +
              '1. 下载 https://arduino.github.io/arduino-cli/latest/installation/\n' +
              '2. 安装 ESP32 核心：\n' +
              '   arduino-cli config init\n' +
              '   arduino-cli config add board_manager.additional_urls \\\n' +
              '     https://espressif.github.io/arduino-esp32/package_esp32_index.json\n' +
              '   arduino-cli core update-index\n' +
              '   arduino-cli core install esp32:esp32\n\n' +
              '装好后重启本软件。');
      };
    }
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
        if (tab.dataset.tab === 'code') Blockly.svgResize(state.workspace);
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

    el.boardSelect.addEventListener('change', function () {
      var b = boardById(el.boardSelect.value);
      if (!b) return;
      applyBoard(b, true);
      setStatus('已切换到 ' + b.name + '，请核对引脚编号', 'is-ok');
    });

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

    el.btnVerify.addEventListener('click', function () { runBuild(false); });
    el.btnUpload.addEventListener('click', function () { runBuild(true); });

    el.btnRefreshPorts.addEventListener('click', refreshPorts);
    el.btnSerialToggle.addEventListener('click', toggleSerial);
    el.btnSerialClear.addEventListener('click', function () { el.serialView.textContent = ''; });
    el.btnClearLog.addEventListener('click', function () { el.logView.textContent = ''; });

    el.btnCopyCode.addEventListener('click', function () {
      navigator.clipboard.writeText(el.codeView.textContent || '');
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
      if (e.key === 's') { e.preventDefault(); saveProject(e.shiftKey); }
      else if (e.key === 'o') { e.preventDefault(); openProject(); }
      else if (e.key === 'n') { e.preventDefault(); newProject(); }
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
        });
      }

      if (bridge.onBuildLog) {
        bridge.onBuildLog(function (line) {
          el.logView.textContent += line;
          el.logView.scrollTop = el.logView.scrollHeight;
        });
      }
    }
  }

  /* ================= 启动 ================= */

  function boot() {
    if (!BOARDS.length) {
      document.body.innerHTML = '<p style="padding:40px">未找到板卡描述文件 boards/boards.js，请检查目录结构。</p>';
      return;
    }

    state.board = boardById('esp32-devkit') || BOARDS[0];

    bindTabs();
    initWorkspace();
    bindUI();
    el.boardSelect.value = state.board.id;
    BF.currentBoard = state.board;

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
