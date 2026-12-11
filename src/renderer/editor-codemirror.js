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

  function getValue() {
    return cm ? cm.getValue() : (textarea ? textarea.value : '');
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
    cm.refresh();
    if (options.preserveSelection && hadFocus && cursor) {
      try {
        cm.setCursor(cursor);
        if (scroll) cm.scrollTo(scroll.left, scroll.top);
      } catch (e) { /* ignore */ }
    }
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
    setValue: setValue,
    refreshLayout: refreshLayout,
    setDirtyClass: setDirtyClass,
    focus: focus,
    hasFocus: hasFocus,
    isActiveTarget: isActiveTarget,
    undo: undo,
    redo: redo,
    cut: cut,
    copy: copy,
    paste: paste,
    selectAll: selectAll
  };
})(window);