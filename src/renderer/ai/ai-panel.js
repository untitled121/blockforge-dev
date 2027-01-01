/**
 * AI 助手对话面板
 */
(function (global) {
  'use strict';

  var els = {};
  var state = {
    history: [],
    pending: null,
    busy: false,
    lastRepairContext: null,
    activity: null,
    turn: null,
    live: null,
    attachment: null,
    controller: null
  };

  function $(id) { return document.getElementById(id); }

  function atLatest() {
    var scroller = els.chatScroll;
    return scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 80;
  }

  function scrollChat() {
    els.chatScroll.scrollTop = els.chatScroll.scrollHeight;
  }

  function appendInline(element, text) {
    var tokens = /(`[^`\r\n]+`|\*\*[^*\r\n]+\*\*)/g;
    var offset = 0;
    for (var match of text.matchAll(tokens)) {
      element.append(document.createTextNode(text.slice(offset, match.index)));
      var code = match[0][0] === '`';
      var tag = document.createElement(code ? 'code' : 'strong');
      tag.textContent = code ? match[0].slice(1, -1) : match[0].slice(2, -2);
      element.append(tag);
      offset = match.index + match[0].length;
    }
    element.append(document.createTextNode(text.slice(offset)));
  }

  function renderReply(container, text) {
    var lines = text.split(/\r?\n/);
    var paragraph = null;
    var list = null;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (/^\s*```/.test(line)) {
        var body = [];
        while (++i < lines.length && !/^\s*```\s*$/.test(lines[i])) body.push(lines[i]);
        var pre = document.createElement('pre');
        var code = document.createElement('code');
        code.textContent = body.join('\n');
        pre.append(code);
        if (body.length >= 10) {
          var details = document.createElement('details');
          details.className = 'ai-code-disclosure';
          var caption = document.createElement('summary');
          caption.textContent = '查看代码 · ' + body.length + ' 行';
          details.append(caption, pre);
          container.append(details);
        } else {
          container.append(pre);
        }
        paragraph = list = null;
        continue;
      }
      var item = line.match(/^\s*([-*]|\d+[.)])\s+(.+)$/);
      if (item) {
        var tag = /^\d/.test(item[1]) ? 'OL' : 'UL';
        if (!list || list.tagName !== tag) {
          list = document.createElement(tag);
          if (tag === 'OL') list.start = parseInt(item[1], 10);
          container.append(list);
        }
        var li = document.createElement('li');
        appendInline(li, item[2]);
        list.append(li);
        paragraph = null;
        continue;
      }
      list = null;
      if (!line.trim()) {
        paragraph = null;
        continue;
      }
      var heading = line.match(/^#{1,6}\s+(.+)$/);
      if (heading) {
        var h = document.createElement('h4');
        appendInline(h, heading[1]);
        container.append(h);
        paragraph = null;
        continue;
      }
      if (!paragraph) {
        paragraph = document.createElement('p');
        container.append(paragraph);
      } else {
        paragraph.append(document.createElement('br'));
      }
      appendInline(paragraph, line);
    }
  }

  function trimChat() {
    while (els.log.childElementCount > 50) els.log.firstElementChild.remove();
  }

  function makeMessage(role) {
    var message = document.createElement('article');
    message.className = 'ai-msg ai-msg-' + role;
    if (role !== 'system') {
      var header = document.createElement('header');
      header.className = 'ai-msg-head';
      var label = document.createElement('strong');
      label.textContent = role === 'user' ? '你' : '编程助手';
      header.append(label);
      message.append(header);
    }
    return message;
  }

  function beginTurn(text, attachment) {
    var turn = document.createElement('section');
    turn.className = 'ai-turn';
    state.turn = turn;
    state.activity = null;
    var user = makeMessage('user');
    var content = document.createElement('div');
    content.className = 'ai-user-text';
    content.textContent = text;
    user.append(content);
    if (attachment) {
      var file = document.createElement('span');
      file.className = 'ai-turn-file';
      file.textContent = attachment.file + (attachment.startLine
        ? ' · 第 ' + attachment.startLine + (attachment.endLine !== attachment.startLine ? '–' + attachment.endLine : '') + ' 行'
        : ' · 代码附件');
      user.append(file);
    }
    turn.append(user);
    els.log.append(turn);
    trimChat();
    scrollChat();
  }

  function getLiveReply() {
    if (state.live) return state.live;
    var message = makeMessage('assistant');
    var content = document.createElement('div');
    content.className = 'ai-reply-text';
    message.append(content);
    (state.turn || els.log).append(message);
    state.live = { message: message, content: content, text: '', frame: 0 };
    return state.live;
  }

  function streamText(delta) {
    if (!state.turn || !delta) return;
    var follow = atLatest();
    var live = getLiveReply();
    if (!live.text) {
      live.message.classList.add('is-streaming');
      live.content.setAttribute('aria-hidden', 'true');
      setChatStatus('正在接收回复');
    }
    live.text += delta;
    if (live.frame) return;
    live.frame = global.requestAnimationFrame(function () {
      live.frame = 0;
      live.content.textContent = live.text;
      if (follow && state.live === live) scrollChat();
    });
  }

  function resetStream() {
    if (!state.live) return;
    if (state.live.frame) global.cancelAnimationFrame(state.live.frame);
    state.live.message.remove();
    state.live = null;
  }

  function finishReply(text) {
    var follow = atLatest();
    var live = getLiveReply();
    if (live.frame) global.cancelAnimationFrame(live.frame);
    state.live = null;
    live.message.classList.remove('is-streaming');
    live.content.removeAttribute('aria-hidden');
    live.content.replaceChildren();
    renderReply(live.content, text);
    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'ai-copy';
    copy.textContent = '复制';
    copy.setAttribute('aria-label', '复制这条回复');
    copy.addEventListener('click', async function () {
      try {
        await global.navigator.clipboard.writeText(text);
        copy.textContent = '已复制';
        setTimeout(function () { copy.textContent = '复制'; }, 1500);
      } catch (_) {
        copy.textContent = '请选中文字复制';
      }
    });
    live.message.querySelector('header').append(copy);
    if (follow) scrollChat();
  }

  function appendSystemNote(text) {
    if (!text) return;
    var follow = atLatest();
    var message = makeMessage('system');
    message.textContent = text;
    (state.turn || els.log).append(message);
    trimChat();
    if (follow) scrollChat();
  }

  function appendToolStep(text) {
    var follow = atLatest();
    if (!state.activity) {
      var details = document.createElement('details');
      details.className = 'ai-activity';
      var summary = document.createElement('summary');
      var steps = document.createElement('ul');
      details.append(summary, steps);
      (state.turn || els.log).append(details);
      state.activity = { summary: summary, steps: steps };
    }
    var item = document.createElement('li');
    item.textContent = text;
    state.activity.steps.append(item);
    state.activity.summary.textContent = '执行记录 · ' + state.activity.steps.childElementCount + ' 步';
    if (follow) scrollChat();
  }

  function setChatStatus(text) {
    els.status.textContent = text || '';
    els.status.hidden = !text;
  }

  function showCodeTab() {
    var tab = document.querySelector('.tab[data-tab="code"]');
    if (tab && !tab.classList.contains('active')) tab.click();
  }

  function setDockOpen(open) {
    els.dock.hidden = !open;
    els.split.hidden = !open;
    els.dockToggle.setAttribute('aria-expanded', String(open));
    els.shell.classList.toggle('ai-open', open);
    if (open) {
      showCodeTab();
      els.input.focus();
    }
    else els.dockToggle.focus();
    global.requestAnimationFrame(global.BF.refreshWorkspaceLayout);
  }

  function setAttachment(attachment) {
    state.attachment = attachment;
    els.attachment.hidden = !attachment;
    if (!attachment) {
      els.attachmentCode.textContent = '';
      return;
    }
    var range = attachment.startLine
      ? ' · 第 ' + attachment.startLine + (attachment.endLine !== attachment.startLine ? '–' + attachment.endLine : '') + ' 行'
      : ' · 整份代码';
    els.attachmentLabel.textContent = attachment.file + range + (attachment.truncated ? '（已截取）' : '');
    els.attachmentCode.textContent = attachment.code;
    els.attachment.querySelector('details').open = false;
  }

  function updateModelLabel() {
    var settings = global.BF.aiSettings.load();
    els.modelLabel.textContent = global.BF.aiSettings.isConfigured(settings) ? settings.model : '未配置模型';
    els.modelLabel.title = els.modelLabel.textContent;
    els.modelLabel.classList.toggle('is-configured', global.BF.aiSettings.isConfigured(settings));
  }

  function setBusy(busy) {
    state.busy = busy;
    els.btnSend.hidden = busy;
    els.btnSend.disabled = !els.input.value.trim();
    els.btnStop.hidden = !busy;
    els.mode.disabled = busy;
    els.shareLogs.disabled = busy;
    if (els.btnReset) els.btnReset.disabled = busy;
    if (els.btnDiscard) els.btnDiscard.disabled = busy;
    if (els.btnRepair) els.btnRepair.disabled = busy;
    if (els.btnApply) els.btnApply.disabled = busy || !state.lastRepairContext || !state.lastRepairContext.loadOk;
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

    var changes = pending.changes || [];
    els.changeList.replaceChildren();
    els.changeDetails.hidden = !changes.length;
    els.changeDetails.open = changes.length === 1;
    changes.forEach(function (change) {
      var li = document.createElement('li');
      li.textContent = change.type + ' · ' + change.field + '：' +
        String(change.before).slice(0, 70) + ' → ' + String(change.after).slice(0, 70);
      els.changeList.append(li);
    });
    if (els.code) els.code.textContent = previewResult.code || '';
    if (els.codeDetails) {
      els.codeDetails.hidden = !previewResult.code;
      els.codeDetails.open = false;
    }
    els.btnApply.textContent = pending.mode === 'raw' ? '写入代码编辑器' : '应用到画布';
    if (els.btnApply) els.btnApply.disabled = state.busy || !previewResult.loadOk;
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
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'AI 服务设置');

    var box = document.createElement('div');
    box.className = 'bf-dialog';
    box.classList.add('ai-settings-dialog');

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

    var returnFocus = document.activeElement;
    function close() {
      overlay.remove();
      if (returnFocus) returnFocus.focus();
    }
    overlay.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab') return;
      var fields = Array.from(overlay.querySelectorAll('input, select, button')).filter(function (field) {
        return field.getClientRects().length && !field.disabled;
      });
      var first = fields[0];
      var last = fields[fields.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    btnCancel.addEventListener('click', close);
    btnOk.addEventListener('click', function () {
      global.BF.aiSettings.save(readForm());
      updateModelLabel();
      close();
      setChatStatus('模型设置已保存');
    });

    btnTest.addEventListener('click', function () {
      if (!global.BF.aiClient || !global.BF.aiClient.testConnection) {
        appendSystemNote('测试连接模块未加载');
        return;
      }
      btnTest.disabled = true;
      btnTest.textContent = '测试中…';
      global.BF.aiClient.testConnection(readForm()).then(function (res) {
        btnTest.disabled = false;
        btnTest.textContent = '测试连接';
        if (res.ok) appendSystemNote('连接成功：' + (res.preview || 'OK'));
        else appendSystemNote('连接失败：' + (res.error || '未知错误'));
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

  function sameContext(base, current) {
    return base.board === current.board && base.syncMode === current.syncMode &&
      base.workspaceJson === current.workspaceJson && base.code === current.code;
  }

  async function sendMessage(userText, draft, mode, includeLogs, attachment) {
    if (state.busy) return false;
    var text = String(userText || '').trim();
    if (!text) return false;
    var settings = global.BF.aiSettings.load();
    if (!global.BF.aiSettings.isConfigured(settings)) {
      appendSystemNote('请先配置 API');
      openSettingsDialog();
      return false;
    }

    var context = global.BF.getEditorContext({ full: true });
    var previous = state.pending;
    if (!draft && previous && sameContext(previous.base, context)) {
      draft = JSON.stringify({ summary: previous.summary, workspace: previous.workspace, code: previous.code });
    }
    if (!previous || !sameContext(previous.base, context)) clearPreview();
    els.welcome.hidden = true;
    beginTurn(text, attachment);
    var controller = new AbortController();
    state.controller = controller;
    setBusy(true);
    try {
      context.diagnostics = global.BF.getAiDiagnostics(includeLogs);
      var bare = mode !== 'diagnose' && mode !== 'explain' && !attachment && !draft && !state.history.length && global.BF.aiBareCode && global.BF.aiBareCode.tryBareOnboardRgb(text);
      var reply;
      if (bare && context.language === 'python') {
        var pending = { summary: bare.summary, code: bare.code, mode: 'raw', base: context };
        showPreview(pending, { ok: true, loadOk: true, code: bare.code, blockCount: 0, issues: [] });
        reply = bare.summary;
      } else {
        reply = await global.BF.aiAgent.run({
          text: text, draft: draft, mode: mode, attachment: attachment, settings: settings, history: state.history, context: context,
          signal: controller.signal, onStatus: setChatStatus, onStep: appendToolStep,
          onText: streamText, onStreamReset: resetStream,
          canPropose: function () {
            return sameContext(context, global.BF.getEditorContext({ full: true }));
          },
          onProposal: function (result) {
            if (!result) {
              clearPreview();
              return;
            }
            result.proposal.base = context;
            showPreview(result.proposal, result.preview);
          }
        });
      }
      state.history = state.history.concat([
        { role: 'user', content: global.BF.aiAgent.formatUserMessage(text, attachment).slice(0, 6000) },
        { role: 'assistant', content: reply.slice(0, 6000) }
      ]).slice(-10);
      finishReply(reply);
    } catch (error) {
      if (state.live && state.live.text) finishReply(state.live.text);
      if (controller.signal.aborted) {
        if (state.pending !== previous) clearPreview();
        appendSystemNote('已停止任务。');
      } else {
        appendSystemNote('任务未完成：' + (error.message || error));
      }
    } finally {
      resetStream();
      state.turn = null;
      state.controller = null;
      setChatStatus(null);
      setBusy(false);
    }
    return true;
  }

  function onSendClick() {
    if (state.busy || !els.input.value.trim()) return;
    var text = els.input.value;
    var includeLogs = els.shareLogs.checked;
    var attachment = state.attachment;
    setAttachment(null);
    els.input.value = '';
    els.input.focus();
    els.shareLogs.checked = false;
    sendMessage(text, null, els.mode.value, includeLogs, attachment).then(function (sent) {
      if (!sent) {
        if (!els.input.value) els.input.value = text;
        els.shareLogs.checked = includeLogs;
        if (!state.attachment) setAttachment(attachment);
        setBusy(false);
      }
    });
  }

  function onRepairClick() {
    if (state.busy || !state.pending || !state.lastRepairContext) return;
    var pending = state.pending;
    if (!sameContext(pending.base, global.BF.getEditorContext({ full: true }))) {
      clearPreview();
      appendSystemNote('项目已变化，请基于当前项目开启新任务。');
      return;
    }
    var draft = JSON.stringify({ summary: pending.summary, workspace: pending.workspace, code: pending.code });
    sendMessage('请修正上一份草稿。诊断信息：\n' + issuesToText(state.lastRepairContext), draft, 'program', false);
  }

  function canApply(pending) {
    if (state.pending !== pending || state.busy || !state.lastRepairContext || !state.lastRepairContext.loadOk) return false;
    if (sameContext(pending.base, global.BF.getEditorContext({ full: true }))) return true;
    clearPreview();
    appendSystemNote('当前板卡、画布或代码已变化。请基于当前项目重新生成草稿。');
    return false;
  }

  function onApplyClick() {
    var pending = state.pending;
    if (!pending || !canApply(pending)) return;
    if (state.pending.mode === 'raw' && state.pending.code) {
      showCodeTab();
      if (global.BF.applyAiRawCode) {
        global.BF.applyAiRawCode(state.pending.code, state.pending.summary);
      }
      appendSystemNote('裸机代码已写入编辑器');
      clearPreview();

      return;
    }
    if (!state.pending.workspace) return;
    global.BF.applyWorkspace(state.pending.workspace, {
      nativeSerialization: true,
      canApply: function () { return canApply(pending); },
      onError: function (error) {
        appendSystemNote('应用草稿失败：' + (error.message || error));
      },
      onDone: function () {
        appendSystemNote('已应用到画布并同步代码编辑器');
        clearPreview();

      }
    });
  }

  function cacheElements() {
    els.dock = $('aiDock');
    els.dockToggle = $('btnToggleAi');
    els.shell = $('workspaceShell');
    els.split = $('aiSplit');
    els.log = $('aiChatLog');
    els.chatScroll = $('aiChatScroll');
    els.welcome = $('aiWelcome');
    els.status = $('aiChatStatus');
    els.mode = $('aiMode');
    els.shareLogs = $('aiShareLogs');
    els.modelLabel = $('aiModelLabel');
    els.attachment = $('aiAttachment');
    els.attachmentLabel = $('aiAttachmentLabel');
    els.attachmentCode = $('aiAttachmentCode');
    els.preview = $('aiPreview');
    els.summary = $('aiPreviewSummary');
    els.meta = $('aiPreviewMeta');
    els.issues = $('aiPreviewIssues');
    els.code = $('aiPreviewCode');
    els.codeDetails = $('aiPreviewCodeDetails');
    els.changeDetails = $('aiPreviewChanges');
    els.changeList = $('aiPreviewChangeList');
    els.input = $('aiInput');
    els.btnSend = $('btnAiSend');
    els.btnStop = $('btnAiStop');
    els.btnReset = $('btnAiReset');
    els.btnApply = $('btnAiApply');
    els.btnDiscard = $('btnAiDiscard');
    els.btnRepair = $('btnAiRepair');
  }

  function handlePanelClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var starter = t.closest('[data-ai-starter]');
    if (starter) {
      var mode = starter.dataset.aiStarter;
      var prompts = {
        diagnose: '我的小车遇到的问题是：',
        explain: '请解释当前画布的运行顺序和关键参数。',
        program: '请基于当前画布修改：'
      };
      els.mode.value = mode;
      if (!els.input.value.trim()) els.input.value = prompts[mode];
      els.btnSend.disabled = !els.input.value.trim();
      els.input.focus();
      return;
    }
    if (t.closest('#btnAiClose')) {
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
    if (t.closest('#btnAiStop')) {
      if (state.controller) state.controller.abort();
      return;
    }
    if (t.closest('#btnAiRemoveAttachment')) {
      setAttachment(null);
      els.input.focus();
      return;
    }
    if (t.closest('#btnAiReset')) {
      if (state.busy) return;
      state.history = [];
      els.log.replaceChildren();
      state.activity = null;
      els.welcome.hidden = false;
      els.input.value = '';
      els.mode.value = 'auto';
      els.shareLogs.checked = false;
      setAttachment(null);
      setChatStatus(null);
      setBusy(false);
      clearPreview();
      els.input.focus();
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
    updateModelLabel();
    setBusy(false);
    els.dock.addEventListener('click', handlePanelClick);
    els.dockToggle.addEventListener('click', function () { setDockOpen(els.dock.hidden); });
    if (els.input) {
      els.input.addEventListener('input', function () {
        els.btnSend.disabled = !els.input.value.trim();
      });
      els.input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && ev.keyCode !== 229) {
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
    open: function () { bootAiPanel(); setDockOpen(true); },
    close: function () { bootAiPanel(); setDockOpen(false); },
    attachCode: function (source) {
      bootAiPanel();
      setAttachment({
        file: source.file, startLine: source.startLine, endLine: source.endLine,
        code: source.code.slice(0, 16000), truncated: source.code.length > 16000
      });
      setDockOpen(true);
    },
    toggle: function () { bootAiPanel(); setDockOpen(els.dock.hidden); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAiPanel);
  } else {
    bootAiPanel();
  }
})(window);