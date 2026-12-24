/**
 * AI 助手（代码区下方停靠）
 */
(function (global) {
  'use strict';

  var DOCK_OPEN_KEY = 'blockforge.aiDockOpen.v1';
  var DOCK_HEIGHT_KEY = 'blockforge.aiDockHeight.v1';
  var DOCK_HEIGHT_MIN = 120;
  var DOCK_HEIGHT_MAX = 560;
  var DOCK_HEIGHT_DEFAULT = 200;

  var els = {};
  var state = {
    history: [],
    pending: null,
    busy: false,
    lastRepairContext: null,
    dockOpen: false,
    introShown: false
  };

  function $(id) { return document.getElementById(id); }

  var chatStatusEl = null;

  function scrollChat() {
    if (els.log) els.log.scrollTop = els.log.scrollHeight;
  }

  function appendMsg(role, text) {
    if (!els.log) return;
    var div = document.createElement('div');
    div.className = 'ai-msg ai-msg-' + role;
    div.textContent = text;
    els.log.appendChild(div);
    scrollChat();
  }

  function setChatStatus(text) {
    if (!els.log) return;
    if (!text) {
      if (chatStatusEl && chatStatusEl.parentNode) {
        chatStatusEl.parentNode.removeChild(chatStatusEl);
      }
      chatStatusEl = null;
      return;
    }
    if (!chatStatusEl) {
      chatStatusEl = document.createElement('div');
      chatStatusEl.className = 'ai-chat-status';
      els.log.appendChild(chatStatusEl);
    }
    chatStatusEl.textContent = text;
    scrollChat();
  }

  function appendUserBubble(text) {
    if (!els.log) return;
    var div = document.createElement('div');
    div.className = 'ai-msg ai-msg-user';
    div.textContent = text;
    els.log.appendChild(div);
    scrollChat();
  }

  function appendSystemNote(text) {
    if (!els.log || !text) return;
    var div = document.createElement('div');
    div.className = 'ai-msg ai-msg-system';
    div.textContent = text;
    els.log.appendChild(div);
    scrollChat();
  }

  function appendAssistantBubble(parsed, previewResult) {
    if (!els.log) return;
    var div = document.createElement('div');
    div.className = 'ai-msg ai-msg-assistant ai-msg-card';

    var title = document.createElement('div');
    title.className = 'ai-card-title';

    if (parsed && parsed.ok) {
      title.textContent = parsed.summary || '已根据描述生成程序';
      div.appendChild(title);

      if (parsed.mode === 'raw' && parsed.code) {
        var pre = document.createElement('p');
        pre.className = 'ai-card-foot';
        pre.textContent = '裸机 Python（不经过积木），确认后写入代码编辑器并可直接上传。';
        div.appendChild(pre);
        els.log.appendChild(div);
        scrollChat();
        return;
      }

      var present = global.BF.aiChatPresent;
      var steps = present ? present.describeWorkspace(parsed.workspace) : [];
      if (steps.length) {
        var ul = document.createElement('ul');
        ul.className = 'ai-card-steps';
        steps.forEach(function (line) {
          var li = document.createElement('li');
          li.textContent = line;
          ul.appendChild(li);
        });
        div.appendChild(ul);
      }

      var foot = document.createElement('div');
      foot.className = 'ai-card-foot';
      var count = present ? present.countBlocks(parsed.workspace) : 0;
      if (previewResult && previewResult.loadOk) {
        foot.textContent = count ? ('共 ' + count + ' 个积木') : '';
      } else if (previewResult && previewResult.error) {
        foot.className = 'ai-card-foot ai-card-foot-warn';
        foot.textContent = '预览未通过：' + previewResult.error;
      } else {
        foot.textContent = '正在校验生成的积木…';
      }
      div.appendChild(foot);
    } else {
      title.textContent = '这次没能生成可加载的积木';
      div.appendChild(title);
      var err = document.createElement('p');
      err.className = 'ai-card-error';
      var errText = (parsed && parsed.error) ? parsed.error : '未知错误';
      err.textContent = errText;
      div.appendChild(err);
    }

    els.log.appendChild(div);
    scrollChat();
  }

  function setBusy(busy) {
    state.busy = busy;
    if (els.btnSend) els.btnSend.disabled = busy;
    if (els.input) els.input.disabled = busy;
  }

  function clearPreview() {
    state.pending = null;
    state.lastRepairContext = null;
    if (els.preview) els.preview.hidden = true;
    if (els.btnRepair) els.btnRepair.hidden = true;
  }

  function showPreview(pending, previewResult) {
    state.pending = pending;
    state.lastRepairContext = previewResult;
    if (!els.preview) return;

    var errCount = 0;
    var issues = previewResult.issues || [];
    issues.forEach(function (it) { if (it.level === 'error') errCount++; });

    els.preview.hidden = false;
    els.preview.classList.toggle('has-errors', errCount > 0 || !previewResult.ok);
    els.summary.textContent = pending.summary || '生成的程序';
    els.meta.textContent = previewResult.ok
      ? (pending.mode === 'raw'
        ? ('裸机代码 · ' + (previewResult.code ? previewResult.code.split('\n').length : 0) + ' 行')
        : (previewResult.blockCount + ' 个积木 · ' + (previewResult.code ? previewResult.code.split('\n').length : 0) + ' 行代码'))
      : (previewResult.error || '校验失败');

    els.issues.innerHTML = '';
    if (previewResult.error) {
      var li = document.createElement('li');
      li.textContent = previewResult.error;
      els.issues.appendChild(li);
    }
    issues.forEach(function (it) {
      var li2 = document.createElement('li');
      li2.className = it.level === 'warn' ? 'warn' : '';
      li2.textContent = it.msg;
      els.issues.appendChild(li2);
    });

    if (els.code) els.code.textContent = previewResult.code || '';
    if (els.btnApply) els.btnApply.disabled = !previewResult.loadOk;
    if (els.btnRepair) {
      els.btnRepair.hidden = previewResult.loadOk && errCount === 0;
    }
  }

  function issuesToText(previewResult) {
    var lines = [];
    if (previewResult.error) lines.push(previewResult.error);
    (previewResult.issues || []).forEach(function (it) {
      lines.push('[' + it.level + '] ' + it.msg);
    });
    return lines.join('\n');
  }

  function refreshCodeEditorLayout() {
    if (global.BF && global.BF.codeEditor && global.BF.codeEditor.refreshLayout) {
      setTimeout(function () { global.BF.codeEditor.refreshLayout(); }, 0);
    }
  }

  function saveDockOpenPref(open) {
    try { localStorage.setItem(DOCK_OPEN_KEY, open ? '1' : '0'); } catch (e) { /* ignore */ }
  }

  function clampDockHeight(px) {
    var max = DOCK_HEIGHT_MAX;
    if (typeof window !== 'undefined' && window.innerHeight) {
      max = Math.min(max, Math.round(window.innerHeight * 0.72));
    }
    return Math.max(DOCK_HEIGHT_MIN, Math.min(max, Math.round(px)));
  }

  function loadDockHeight() {
    try {
      var raw = localStorage.getItem(DOCK_HEIGHT_KEY);
      if (raw) return clampDockHeight(parseInt(raw, 10));
    } catch (e) { /* ignore */ }
    return DOCK_HEIGHT_DEFAULT;
  }

  function saveDockHeight(px) {
    try { localStorage.setItem(DOCK_HEIGHT_KEY, String(clampDockHeight(px))); } catch (e) { /* ignore */ }
  }

  function applyDockHeight(px) {
    if (!els.dock) return;
    var h = clampDockHeight(px);
    els.dock.style.setProperty('--ai-dock-height', h + 'px');
    els.dock.style.height = h + 'px';
    refreshCodeEditorLayout();
  }

  function bindDockResize() {
    var handle = $('aiDockResizer');
    if (!handle || !els.dock) return;
    var dragging = false;
    var startY = 0;
    var startH = 0;

    handle.addEventListener('mousedown', function (e) {
      if (els.dock.hidden) return;
      dragging = true;
      startY = e.clientY;
      startH = els.dock.getBoundingClientRect().height;
      els.dock.classList.add('is-resizing');
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      var dy = startY - e.clientY;
      applyDockHeight(startH + dy);
    });

    document.addEventListener('mouseup', function () {
      if (!dragging) return;
      dragging = false;
      els.dock.classList.remove('is-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      saveDockHeight(els.dock.getBoundingClientRect().height);
    });
  }

  function ensureCodeTabActive() {
    var codeTab = document.querySelector('.tab[data-tab="code"]');
    if (codeTab && !codeTab.classList.contains('active')) codeTab.click();
  }

  function setDockOpen(open, options) {
    options = options || {};
    state.dockOpen = !!open;
    if (!els.dock) return;
    els.dock.hidden = !state.dockOpen;
    if (els.btnToggle) {
      els.btnToggle.classList.toggle('is-open', state.dockOpen);
      els.btnToggle.setAttribute('aria-expanded', state.dockOpen ? 'true' : 'false');
    }
    saveDockOpenPref(state.dockOpen);
    if (state.dockOpen && options.focusInput !== false && els.input) {
      els.input.focus();
    }
    if (state.dockOpen) applyDockHeight(loadDockHeight());
    refreshCodeEditorLayout();
  }

  function toggleDock() {
    ensureCodeTabActive();
    setDockOpen(!state.dockOpen);
    if (state.dockOpen && !state.introShown) {
      state.introShown = true;
      appendSystemNote('在「设置」里配置 API Key。用自然语言描述任务即可，无需关心 JSON；满意后点「应用到画布」。');
    }
  }

  function openSettingsDialog() {
    if (!global.BF.aiSettings) {
      window.alert('设置未加载，请重启应用。');
      return;
    }
    if (!global.BF.aiProviders || !global.BF.aiProviders.PROVIDERS) {
      window.alert('服务商列表未加载。');
      return;
    }
    try {
      openSettingsDialogInner();
    } catch (err) {
      console.error('[AI 设置]', err);
      window.alert('打开设置失败：' + (err.message || err));
    }
  }

  function openSettingsDialogInner() {
    var settings = global.BF.aiSettings.load();
    var providers = global.BF.aiProviders.PROVIDERS || [];
    if (!providers.length) {
      window.alert('没有可用的服务商配置');
      return;
    }
    var overlay = document.createElement('div');
    overlay.className = 'bf-dialog-overlay';

    var box = document.createElement('div');
    box.className = 'bf-dialog';
    box.style.maxWidth = '440px';

    var title = document.createElement('div');
    title.className = 'bf-dialog-msg';
    title.style.fontWeight = '600';
    title.textContent = 'AI 服务配置';

    var form = document.createElement('div');
    form.className = 'bf-dialog-form';

    function selectField(label, id) {
      var wrap = document.createElement('div');
      wrap.className = 'bf-dialog-field';
      var lab = document.createElement('label');
      lab.textContent = label;
      lab.htmlFor = id;
      var sel = document.createElement('select');
      sel.id = id;
      wrap.appendChild(lab);
      wrap.appendChild(sel);
      form.appendChild(wrap);
      return sel;
    }

    function inputField(label, id, value, opts) {
      opts = opts || {};
      var wrap = document.createElement('div');
      wrap.className = 'bf-dialog-field';
      var lab = document.createElement('label');
      lab.textContent = label;
      lab.htmlFor = id;
      var input = document.createElement('input');
      input.id = id;
      input.value = value != null ? value : '';
      if (opts.type) input.type = opts.type;
      wrap.appendChild(lab);
      wrap.appendChild(input);
      form.appendChild(wrap);
      return input;
    }

    var selProvider = selectField('服务商', 'aiSetProvider');
    providers.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      selProvider.appendChild(opt);
    });
    selProvider.value = settings.providerId || providers[0].id;
    if (!selProvider.value) selProvider.selectedIndex = 0;

    var modelWrap = selectField('模型', 'aiSetModel');
    var selModel = modelWrap;
    var inModelCustom = inputField('模型名称', 'aiSetModelCustom', settings.model);
    var inKey = inputField('API Key', 'aiSetKey', settings.apiKey, { type: 'password' });
    var inBase = inputField('接口地址', 'aiSetBase', settings.baseUrl);
    var inTemp = inputField('Temperature', 'aiSetTemp', settings.temperature);

    function fieldWrap(el) {
      return el && el.parentElement ? el.parentElement : null;
    }

    function fillModels(providerId, selectedModel) {
      var p = global.BF.aiProviders.byId(providerId);
      var isCustom = providerId === 'custom';
      var modelField = fieldWrap(selModel);
      var customField = fieldWrap(inModelCustom);
      var baseField = fieldWrap(inBase);
      if (modelField) modelField.style.display = isCustom ? 'none' : '';
      if (customField) customField.style.display = isCustom ? '' : 'none';
      if (baseField) baseField.style.display = isCustom ? '' : 'none';

      selModel.innerHTML = '';
      if (p.models && p.models.length) {
        p.models.forEach(function (m) {
          var opt = document.createElement('option');
          opt.value = m.id;
          opt.textContent = m.label || m.id;
          selModel.appendChild(opt);
        });
        var want = selectedModel || p.models[0].id;
        selModel.value = want;
        if (selModel.value !== want) selModel.selectedIndex = 0;
      }
      if (isCustom) {
        inModelCustom.value = selectedModel || settings.model || '';
        inBase.value = settings.baseUrl || '';
      } else {
        inBase.value = p.baseUrl || '';
      }
    }

    fillModels(selProvider.value, settings.model);

    selProvider.addEventListener('change', function () {
      fillModels(selProvider.value, null);
    });

    var actions = document.createElement('div');
    actions.className = 'bf-dialog-actions';

    var btnLog = document.createElement('button');
    btnLog.type = 'button';
    btnLog.className = 'bf-dialog-btn';
    btnLog.textContent = '查看 AI 日志';

    var btnTest = document.createElement('button');
    btnTest.type = 'button';
    btnTest.className = 'bf-dialog-btn';
    btnTest.textContent = '测试连接';

    var btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.className = 'bf-dialog-btn';
    btnCancel.textContent = '取消';

    var btnOk = document.createElement('button');
    btnOk.type = 'button';
    btnOk.className = 'bf-dialog-btn bf-dialog-primary';
    btnOk.textContent = '保存';

    function readForm() {
      var pid = selProvider.value;
      var p = global.BF.aiProviders.byId(pid);
      var isCustom = pid === 'custom';
      return {
        providerId: pid,
        baseUrl: isCustom ? inBase.value.trim() : (p.baseUrl || ''),
        apiKey: (inKey.value || '').trim(),
        model: isCustom ? (inModelCustom.value || '').trim() : selModel.value,
        temperature: parseFloat(inTemp.value) || 0.2
      };
    }

    function close() {
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }

    btnCancel.addEventListener('click', close);
    btnOk.addEventListener('click', function () {
      global.BF.aiSettings.save(readForm());
      close();
      appendMsg('system', 'API 配置已保存');
    });

    btnTest.addEventListener('click', function () {
      if (!global.BF.aiClient || !global.BF.aiClient.testConnection) {
        appendMsg('system', '测试连接模块未加载');
        return;
      }
      btnTest.disabled = true;
      btnTest.textContent = '测试中…';
      global.BF.aiClient.testConnection(readForm()).then(function (res) {
        btnTest.disabled = false;
        btnTest.textContent = '测试连接';
        if (res.ok) appendMsg('system', '连接成功：' + (res.preview || 'OK'));
        else appendMsg('system', '连接失败：' + (res.error || '未知错误'));
      });
    });

    btnLog.addEventListener('click', function () {
      function showLog(text, filePath) {
        var o2 = document.createElement('div');
        o2.className = 'bf-dialog-overlay';
        var b2 = document.createElement('div');
        b2.className = 'bf-dialog';
        b2.style.maxWidth = '560px';
        var pre = document.createElement('pre');
        pre.style.cssText = 'max-height:320px;overflow:auto;font-size:11px;white-space:pre-wrap';
        pre.textContent = text || '暂无日志';
        var ok2 = document.createElement('button');
        ok2.className = 'bf-dialog-btn bf-dialog-primary';
        ok2.textContent = '关闭';
        ok2.onclick = function () { if (o2.parentNode) o2.parentNode.removeChild(o2); };
        b2.appendChild(pre);
        b2.appendChild(ok2);
        o2.appendChild(b2);
        document.body.appendChild(o2);
      }
      if (global.bridge && global.bridge.ai && global.bridge.ai.readLog) {
        global.bridge.ai.readLog().then(function (r) {
          showLog(r.text, r.path);
        });
      } else {
        showLog('浏览器模式无本地日志。');
      }
    });

    actions.appendChild(btnLog);
    actions.appendChild(btnTest);
    actions.appendChild(btnCancel);
    actions.appendChild(btnOk);
    box.appendChild(title);
    box.appendChild(form);
    box.appendChild(actions);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    inKey.focus();
  }

  function getBoard() {
    if (global.BF.getEditorContext) {
      var ctx = global.BF.getEditorContext();
      return ctx.board;
    }
    return global.BF.currentBoard;
  }

  function handleAssistantResponse(content, options, apiMeta) {
    options = options || {};
    apiMeta = apiMeta || {};
    if (apiMeta.finishReason === 'length' && global.BF.aiLog) {
      global.BF.aiLog.error('模型输出因 max_tokens 被截断 (finish_reason=length)');
    }
    state.history.push({ role: 'assistant', content: content });
    setChatStatus(null);

    var parsed = global.BF.aiParseResponse.parseAssistantContent(content);
    if (!parsed.ok) {
      if (global.BF.aiLog) {
        global.BF.aiLog.error('解析失败: ' + parsed.error);
        if (parsed.raw) global.BF.aiLog.info('回复节选: ' + parsed.raw.slice(0, 200));
      }
      appendAssistantBubble(parsed, null);
      clearPreview();
      state.lastRepairContext = { error: parsed.error, ok: false, loadOk: false, issues: [] };
      if (els.preview) els.preview.hidden = false;
      if (els.btnRepair) els.btnRepair.hidden = false;
      if (els.btnApply) els.btnApply.disabled = true;

      if (!options.skipAutoParseRetry && !state.autoParseRetrying) {
        state.autoParseRetrying = true;
        appendSystemNote(parsed.truncated || apiMeta.finishReason === 'length' ? '输出过长，重试中…' : '格式有误，重试中…');
        requestParseRepair(content, parsed.error, !!(parsed.truncated || apiMeta.finishReason === 'length'));
      }
      return;
    }

    state.autoParseRetrying = false;

    if (parsed.mode === 'raw' && parsed.code) {
      var rawPreview = {
        ok: true,
        loadOk: true,
        code: parsed.code,
        blockCount: 0,
        issues: []
      };
      showPreview({ summary: parsed.summary, code: parsed.code, mode: 'raw' }, rawPreview);
      appendAssistantBubble(parsed, rawPreview);
      return;
    }

    var previewResult = global.BF.previewWorkspace(parsed.workspace);
    showPreview({ summary: parsed.summary, workspace: parsed.workspace }, previewResult);
    appendAssistantBubble(parsed, previewResult);
    if (!previewResult.loadOk) {
      if (global.BF.aiLog && previewResult.error) {
        global.BF.aiLog.error('预览加载失败: ' + previewResult.error);
      }

    }
  }

  function requestParseRepair(badContent, parseError, truncated) {
    var settings = global.BF.aiSettings.load();
    if (truncated) {
      settings = Object.assign({}, settings, {
        maxTokens: Math.max(8192, (settings.maxTokens || 4096) * 2)
      });
    }
    var board = getBoard();
    var repairText = truncated
      ? global.BF.aiPrompt.buildTruncateRepairPrompt(parseError)
      : global.BF.aiPrompt.buildParseRepairPrompt(parseError, badContent);
    var messages = [
      { role: 'system', content: global.BF.aiPrompt.buildSystemPrompt(board) },
      { role: 'user', content: repairText }
    ];
    setBusy(true);
    setChatStatus('正在自动修正…');
    global.BF.aiClient.chatCompletions(settings, messages).then(function (res) {
      setBusy(false);
      state.autoParseRetrying = false;
      if (!res.ok) {
        setChatStatus(null);
        appendSystemNote('自动修正请求失败：' + (res.error || ''));
        return;
      }
      var content = global.BF.aiClient.extractAssistantText(res);
      if (!content) {
        setChatStatus(null);
        appendSystemNote('自动修正失败，请点「修正」重试');
        return;
      }
      var reason = global.BF.aiClient.extractFinishReason
        ? global.BF.aiClient.extractFinishReason(res) : '';
      handleAssistantResponse(content, { skipAutoParseRetry: true }, { finishReason: reason });
    });
  }

  function sendMessage(userText, options) {
    options = options || {};
    if (state.busy) return;
    var settings = global.BF.aiSettings.load();
    if (!global.BF.aiSettings.isConfigured(settings)) {
      appendMsg('system', '请先配置 API');
      openSettingsDialog();
      return;
    }

    var board = getBoard();
    var text = String(userText || '').trim();
    if (!text) return;

    if (!options.skipUserBubble && global.BF.aiBareCode) {
      var bare = global.BF.aiBareCode.tryBareOnboardRgb(text);
      if (bare) {
        appendUserBubble(text);
        state.history.push({ role: 'user', content: text });
        var bareParsed = { ok: true, summary: bare.summary, code: bare.code, mode: 'raw' };
        state.history.push({ role: 'assistant', content: JSON.stringify({ summary: bare.summary, code: bare.code }) });
        var barePreview = { ok: true, loadOk: true, code: bare.code, blockCount: 0, issues: [] };
        showPreview({ summary: bare.summary, code: bare.code, mode: 'raw' }, barePreview);
        appendAssistantBubble(bareParsed, barePreview);
        setChatStatus(null);
        return;
      }
    }

    if (!options.skipUserBubble) {
      appendUserBubble(text);
      state.history.push({ role: 'user', content: text });
    }

    var editorContext = global.BF.getEditorContext ? global.BF.getEditorContext() : null;
    var messages = global.BF.aiPrompt.buildMessages(board, text, editorContext, state.history.slice(0, -1));

    state.autoParseRetrying = false;
    setBusy(true);
    setChatStatus('正在思考…');

    global.BF.aiClient.chatCompletions(settings, messages).then(function (res) {
      setBusy(false);
      if (!res.ok) {
        setChatStatus(null);
        appendSystemNote('请求失败：' + (res.error || '未知错误'));
        return;
      }
      var content = global.BF.aiClient.extractAssistantText(res);
      if (!content) {
        setChatStatus(null);
        appendSystemNote('API 返回为空');
        return;
      }
      var reason = global.BF.aiClient.extractFinishReason
        ? global.BF.aiClient.extractFinishReason(res) : '';
      handleAssistantResponse(content, {}, { finishReason: reason });
    });
  }

  function onSendClick() {
    var text = els.input.value;
    els.input.value = '';
    sendMessage(text);
  }

  function onRepairClick() {
    var pending = state.pending;
    var pr = state.lastRepairContext;
    var errText = pr ? issuesToText(pr) : '未知错误';
    var repair = global.BF.aiPrompt.buildRepairUserPrompt(errText, pending && pending.summary);
    sendMessage(repair, { skipUserBubble: false });
  }

  function onApplyClick() {
    if (!state.pending) return;
    if (state.pending.mode === 'raw' && state.pending.code) {
      if (global.BF.applyAiRawCode) {
        global.BF.applyAiRawCode(state.pending.code, state.pending.summary);
      }
      appendSystemNote('裸机代码已写入编辑器，可直接上传');
      clearPreview();
      ensureCodeTabActive();
      refreshCodeEditorLayout();
      return;
    }
    if (!state.pending.workspace) return;
    global.BF.applyWorkspace(state.pending.workspace, {
      onDone: function () {
        appendSystemNote('已应用到画布，Python 代码已同步到上方编辑器');
        clearPreview();
        ensureCodeTabActive();
        refreshCodeEditorLayout();
      }
    });
  }

  function cacheElements() {
    els.dock = $('aiDock');
    els.btnToggle = $('btnToggleAi');
    els.log = $('aiChatLog');
    els.preview = $('aiPreview');
    els.summary = $('aiPreviewSummary');
    els.meta = $('aiPreviewMeta');
    els.issues = $('aiPreviewIssues');
    els.code = $('aiPreviewCode');
    els.input = $('aiInput');
    els.btnSend = $('btnAiSend');
    els.btnSettings = $('btnAiSettings');
    els.btnApply = $('btnAiApply');
    els.btnDiscard = $('btnAiDiscard');
    els.btnRepair = $('btnAiRepair');
  }

  function handlePanelClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#btnToggleAi')) {
      e.preventDefault();
      toggleDock();
      return;
    }
    if (t.closest('#btnAiClose')) {
      e.preventDefault();
      setDockOpen(false);
      return;
    }
    if (t.closest('#btnAiSettings')) {
      e.preventDefault();
      e.stopPropagation();
      openSettingsDialog();
      return;
    }
    if (t.closest('#btnAiSend')) {
      e.preventDefault();
      onSendClick();
      return;
    }
    if (t.closest('#btnAiApply')) {
      e.preventDefault();
      onApplyClick();
      return;
    }
    if (t.closest('#btnAiDiscard')) {
      e.preventDefault();
      clearPreview();
      return;
    }
    if (t.closest('#btnAiRepair')) {
      e.preventDefault();
      onRepairClick();
      return;
    }
  }

  function bind() {
    cacheElements();
    setDockOpen(false, { focusInput: false });
    applyDockHeight(loadDockHeight());
    bindDockResize();
    var panel = $('sidePanel');
    if (panel) panel.addEventListener('click', handlePanelClick);
    if (els.input) {
      els.input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && !ev.shiftKey) {
          ev.preventDefault();
          onSendClick();
        }
      });
    }
  }

  function init() {
    bind();
  }

  var inited = false;
  function bootAiPanel() {
    if (inited) return;
    inited = true;
    init();
  }

  global.BF = global.BF || {};
  global.BF.aiPanel = {
    init: bootAiPanel,
    open: function () { bootAiPanel(); ensureCodeTabActive(); setDockOpen(true); },
    close: function () { setDockOpen(false); },
    toggle: function () { bootAiPanel(); toggleDock(); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAiPanel);
  } else {
    bootAiPanel();
  }
})(window);