/**
 * 统一代码区 — CodeMirror 5（积木生成与用户手改同一份源码）
 */
(function (global) {
  'use strict';

  var cm = null;
  var wrapEl = null;
  var textarea = null;
  var SYNC_ORIGIN = '+sync';

  function hasFocus() {
    return !!(cm && cm.hasFocus());
  }

  function isActiveTarget(node) {
    if (!wrapEl || !node) return false;
    return wrapEl.contains(node);
  }

  function clipboardWrite(text) {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(text);
    }
    return Promise.reject(new Error('clipboard api unavailable'));
  }

  function clipboardRead() {
    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.readText) {
      return global.navigator.clipboard.readText();
    }
    return Promise.reject(new Error('clipboard api unavailable'));
  }

  function legacyExecCommand(cmd) {
    if (!cm) return false;
    var field = cm.getInputField();
    if (!field) return false;
    cm.focus();
    try {
      return document.execCommand(cmd);
    } catch (e) {
      return false;
    }
  }

  function undo() {
    if (cm) cm.undo();
  }

  function redo() {
    if (cm) cm.redo();
  }

  function selectAll() {
    if (cm) cm.execCommand('selectAll');
  }

  function copy() {
    if (!cm || !cm.somethingSelected()) return Promise.resolve(false);
    var text = cm.getSelection();
    return clipboardWrite(text).then(function () { return true; }).catch(function () {
      if (legacyExecCommand('copy')) return true;
      return false;
    });
  }

  function cut() {
    if (!cm || !cm.somethingSelected()) return Promise.resolve(false);
    var text = cm.getSelection();
    return clipboardWrite(text).then(function () {
      cm.replaceSelection('', null, 'cut');
      return true;
    }).catch(function () {
      if (legacyExecCommand('cut')) return true;
      cm.replaceSelection('', null, 'cut');
      return true;
    });
  }

  function paste() {
    if (!cm) return Promise.resolve(false);
    return clipboardRead().then(function (text) {
      cm.replaceSelection(text, null, 'paste');
      return true;
    }).catch(function () {
      if (legacyExecCommand('paste')) return true;
      return false;
    });
  }

  function bindStandardKeys(hooks) {
    var map = {
      'Ctrl-Z': function () { undo(); },
      'Ctrl-Y': function () { redo(); },
      'Shift-Ctrl-Z': function () { redo(); },
      'Ctrl-X': function () { cut(); },
      'Ctrl-C': function () { copy(); },
      'Ctrl-V': function () { paste(); },
      'Ctrl-A': function () { selectAll(); },
      'Cmd-Z': function () { undo(); },
      'Cmd-Shift-Z': function () { redo(); },
      'Cmd-Y': function () { redo(); },
      'Cmd-X': function () { cut(); },
      'Cmd-C': function () { copy(); },
      'Cmd-V': function () { paste(); },
      'Cmd-A': function () { selectAll(); },
      'Ctrl-S': function () {
        if (hooks && hooks.onSave) hooks.onSave();
      },
      'Cmd-S': function () {
        if (hooks && hooks.onSave) hooks.onSave();
      },
      Tab: function (editor) {
        if (editor.somethingSelected()) {
          editor.indentSelection('add');
        } else {
          editor.replaceSelection('    ', 'end');
        }
      },
      'Shift-Tab': function (editor) {
        editor.indentSelection('subtract');
      }
    };
    return map;
  }

  function applyDocumentText(text) {
    var t = text || '';
    var cur = cm.getValue();
    if (cur === t) return false;
    cm.operation(function () {
      var last = cm.lastLine();
      var endCh = cm.getLine(last);
      endCh = endCh ? endCh.length : 0;
      var from = { line: 0, ch: 0 };
      var to = { line: last, ch: endCh };
      if (last === 0 && endCh === 0) {
        if (t) cm.replaceRange(t, from, from, SYNC_ORIGIN);
      } else {
        cm.replaceRange(t, from, to, SYNC_ORIGIN);
      }
    });
    return true;
  }

  /**
   * 强制补齐「已聚焦」态：让 CodeMirror 内部 state.focused 与输入基线回到一致。
   *
   * 为什么需要它：原生 confirm() 对话框会让 Electron 窗口失焦，CodeMirror 挂在
   * window 上的 blur 处理会把 cm.state.focused 置 false；对话框关闭、窗口恢复焦点后，
   * CodeMirror 只监听 blur、不监听 window.focus，也不会自动把焦点还给输入框。
   * 于是 poll() 第一行 `!cm.state.focused` 直接 return —— 打字被丢弃；而退格/删除走
   * keymap（delCharBefore/delCharAfter）不检查该标志，所以「能删不能打」。
   */
  function forceFocusedState() {
    if (!cm || !cm.display || cm.state.focused) return;
    // 优先走 CodeMirror 自带的 onFocus：派发一次真实 focus 事件，让它把
    // state.focused、CodeMirror-focused 类、输入基线 reset、慢轮询、光标闪烁一次性补齐。
    var field = cm.getInputField();
    if (field) {
      try { field.dispatchEvent(new FocusEvent('focus')); } catch (e) { /* ignore */ }
    }
    // 合成事件在极少数环境不生效，直接补齐 onFocus 的关键副作用兜底。
    if (!cm.state.focused) {
      cm.state.focused = true;
      try { cm.display.wrapper.classList.add('CodeMirror-focused'); } catch (e) { /* ignore */ }
      try { cm.display.input.reset(); } catch (e) { /* ignore */ }
      try { cm.display.input.receivedFocus(); } catch (e) { /* ignore */ }
    }
  }

  // 期望聚焦窗口（毫秒时间戳）：resyncFocus 之后的一小段时间内，延迟到达的
  // window.blur 事件可能把 state.focused 打回 false，需要多次兜底拉正。
  var wantFocusUntil = 0;

  function doResync() {
    if (!cm || !cm.getInputField) return;
    var f = cm.getInputField();
    if (!f) return;
    if (document.activeElement !== f) {
      try { f.focus(); } catch (e) { /* ignore */ }
    }
    forceFocusedState();
  }

  /**
   * 焦点重同步：修复「DOM 焦点与 CodeMirror 聚焦态错位」。
   *
   * 真正的坑：原生 confirm() 对话框会触发 window.blur，而这个 blur 事件可能被
   * Chromium 延迟到本轮事件循环之后才派发 —— 也就是在 resyncFocus 把
   * state.focused 拉回 true 之后，又把状态打回 false。此时 DOM 焦点仍在 textarea
   * 上（视觉「有焦点」），但 poll() 因 !state.focused 丢弃键入，退格走 keymap
   * 正常，于是「能删不能打」。因此在多个时间点重复拉正，覆盖所有时序。
   */
  function resyncFocus() {
    if (!cm) return;
    wantFocusUntil = Date.now() + 500;
    doResync();
    setTimeout(function () { if (Date.now() < wantFocusUntil) doResync(); }, 80);
    setTimeout(function () { if (Date.now() < wantFocusUntil) doResync(); }, 250);
  }

  function init(textareaEl, wrap, hooks) {
    if (!global.CodeMirror || !textareaEl) return false;
    textarea = textareaEl;
    wrapEl = wrap;
    hooks = hooks || {};

    cm = global.CodeMirror.fromTextArea(textarea, {
      mode: 'python',
      theme: 'material-darker',
      lineNumbers: true,
      indentUnit: 4,
      tabSize: 4,
      indentWithTabs: false,
      lineWrapping: true,
      matchBrackets: true,
      autoCloseBrackets: true,
      styleActiveLine: true,
      undoDepth: 400,
      historyEventDelay: 500,
      viewportMargin: Infinity,
      inputStyle: 'textarea',
      extraKeys: bindStandardKeys(hooks)
    });

    var cmRoot = cm.getWrapperElement();
    if (cmRoot) {
      cmRoot.setAttribute('data-is-text-input', 'true');
      cmRoot.style.userSelect = 'text';
    }
    textarea.setAttribute('data-is-text-input', 'true');

    cm.on('beforeChange', function (_cm, change) {
      var origin = change.origin;
      var sync = global.BF && global.BF.codeSync;
      if (sync && sync.isUserEditorChange && !sync.isUserEditorChange(origin)) return;
      if (!sync && (origin === 'setValue' || origin === 'initialSpan' || origin === SYNC_ORIGIN)) return;
      if (hooks.onDirty) hooks.onDirty();
    });
    cm.on('focus', function () {
      if (hooks.onFocus) hooks.onFocus();
    });
    cm.on('blur', function () {
      if (hooks.onBlur) hooks.onBlur();
    });
    cm.on('compositionstart', function () {
      if (hooks.onComposeStart) hooks.onComposeStart();
    });
    cm.on('compositionend', function () {
      if (hooks.onComposeEnd) hooks.onComposeEnd();
    });

    // 兜底：窗口重新获得焦点（例如原生对话框关闭后）时，若输入框已持有 DOM 焦点
    // 但 CodeMirror 聚焦态仍是 false，补一次重同步。CodeMirror 自身只监听 window.blur。
    global.addEventListener('focus', function () {
      // 窗口重新获得焦点（例如原生对话框刚关闭）时，若正处在「期望聚焦」窗口内，
      // 无条件重同步一次，抵消可能延迟到达的 window.blur 副作用。
      if (cm && Date.now() < wantFocusUntil) {
        doResync();
        return;
      }
      if (cm && cm.getInputField && document.activeElement === cm.getInputField() && !cm.state.focused) {
        forceFocusedState();
      }
    });

    if (wrapEl) {
      wrapEl.addEventListener('mousedown', function () {
        if (hooks.onEngage) hooks.onEngage();
      }, false);
    }
    return true;
  }

  function focus() {
    if (cm) cm.focus();
  }

  function setMode(mode) {
    if (!cm) return;
    cm.setOption('mode', mode || 'python');
  }

  function getSelectedCode() {
    if (cm) {
      var from = cm.getCursor('from');
      var to = cm.getCursor('to');
      if (from.line === to.line && from.ch === to.ch) return null;
      return {
        code: cm.getRange(from, to),
        startLine: from.line + 1,
        endLine: to.line + (to.ch === 0 ? 0 : 1)
      };
    }
    if (!textarea || textarea.selectionStart === textarea.selectionEnd) return null;
    var start = textarea.selectionStart;
    var end = textarea.selectionEnd;
    var selected = textarea.value.slice(start, end);
    var startLine = textarea.value.slice(0, start).split('\n').length;
    return {
      code: selected,
      startLine: startLine,
      endLine: startLine + selected.split('\n').length - (selected.endsWith('\n') ? 2 : 1)
    };
  }

  function getValue() {
    return cm ? cm.getValue() : (textarea ? textarea.value : '');
  }

  /**
   * 程序化整篇替换后，重建隐藏 textarea 与文档之间的“输入基线”。
   *
   * 不重建会怎样：CodeMirror 5 的文本输入靠轮询 textarea.value 与 prevInput 做 diff。
   * 整篇 replaceRange 之后 prevInput 仍指向旧内容，下一次键入会被 diff 判成“没变化”而丢弃，
   * 表现就是「打不进字」；退格/删除走 keymap（delCharBefore/delCharAfter）不经过 diff，
   * 所以「能删不能打」。reset() 是 CodeMirror 自己重建基线的入口。
   */
  function resetInputState() {
    if (!cm || !cm.display || !cm.display.input) return;
    if (cm.display.input.composing) return; // 输入法组字中，打断会造成丢字
    try {
      cm.display.input.reset();
    } catch (e) { /* ignore */ }
  }

  function setValue(text, options) {
    options = options || {};
    var t = text != null ? String(text) : '';
    if (!cm) {
      if (textarea) textarea.value = t;
      return;
    }
    if (cm.getValue() === t && !options.force) return;
    var hadFocus = cm.hasFocus();
    var cursor = hadFocus ? cm.getCursor() : null;
    var scroll = hadFocus ? cm.getScrollInfo() : null;
    applyDocumentText(t);
    if (options.clearHistory && cm.clearHistory) {
      cm.clearHistory();
    }
    resetInputState();
    cm.refresh();
    if (options.preserveSelection && hadFocus && cursor) {
      try {
        cm.setCursor(cursor);
        if (scroll) cm.scrollTo(scroll.left, scroll.top);
      } catch (e) { /* ignore */ }
    }
    if (hadFocus && options.restoreFocus) focus();
  }

  function refreshLayout() {
    if (!cm || !wrapEl) return;
    var hadFocus = cm.hasFocus();
    var cursor = hadFocus ? cm.getCursor() : null;
    var scroll = cm.getScrollInfo();
    var h = wrapEl.clientHeight;
    if (h > 40) cm.setSize(null, h);
    cm.refresh();
    cm.scrollTo(scroll.left, scroll.top);
    if (hadFocus && cursor) {
      cm.setCursor(cursor);
      cm.focus();
    }
  }

  function setDirtyClass(on) {
    if (!wrapEl) return;
    if (on) wrapEl.classList.add('code-dirty');
    else wrapEl.classList.remove('code-dirty');
  }

  global.BF = global.BF || {};
  global.BF.codeEditor = {
    init: init,
    setMode: setMode,
    getValue: getValue,
    getSelectedCode: getSelectedCode,
    setValue: setValue,
    refreshLayout: refreshLayout,
    setDirtyClass: setDirtyClass,
    focus: focus,
    hasFocus: hasFocus,
    resyncInput: resetInputState,
    resyncFocus: resyncFocus,
    isActiveTarget: isActiveTarget,
    undo: undo,
    redo: redo,
    cut: cut,
    copy: copy,
    paste: paste,
    selectAll: selectAll
  };
})(window);