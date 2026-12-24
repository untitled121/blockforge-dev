/**
 * 代码区底部简要活动条（进度 + 最后一行状态）
 */
(function (global) {
  'use strict';

  var els = {};
  var state = {
    active: false,
    kind: null,
    pct: 0,
    hideTimer: null
  };

  function $(id) { return document.getElementById(id); }

  function bind() {
    els.root = $('activityStrip');
    els.title = $('activityTitle');
    els.percent = $('activityPercent');
    els.fill = $('activityBarFill');
    els.detail = $('activityDetail');
    els.btnLog = $('btnActivityLog');
    if (els.btnLog) {
      els.btnLog.addEventListener('click', function () {
        var logTab = document.querySelector('.tab[data-tab="log"]');
        if (logTab) logTab.click();
      });
    }
  }

  function setBar(pct, indeterminate) {
    if (!els.fill) return;
    els.fill.classList.toggle('is-indeterminate', !!indeterminate);
    if (indeterminate) {
      els.percent.textContent = '…';
      return;
    }
    var p = Math.max(0, Math.min(100, Math.round(pct)));
    state.pct = p;
    els.fill.style.width = p + '%';
    els.percent.textContent = p + '%';
  }

  function setTone(tone) {
    if (!els.root) return;
    els.root.classList.remove('is-busy', 'is-ok', 'is-err');
    if (tone) els.root.classList.add(tone);
  }

  function lastChineseLine(text) {
    var lines = String(text || '').split(/\r?\n/);
    for (var i = lines.length - 1; i >= 0; i--) {
      var s = lines[i].replace(/\s+/g, ' ').trim();
      if (s.length > 1 && /[\u4e00-\u9fa5]/.test(s)) {
        return s.length > 56 ? s.slice(0, 53) + '…' : s;
      }
    }
    return '';
  }

  function parseProgress(kind, chunk) {
    var t = String(chunk || '');
    var m;

    if (/\[1\/4\]/.test(t)) return { pct: 14, label: '识别芯片与 PSRAM…' };
    if (/\[2\/4\]/.test(t)) return { pct: 28, label: '烧录 MicroPython 固件…' };
    m = t.match(/Writing at .*?\((\d+)\s*%\)/);
    if (m) return { pct: 28 + parseFloat(m[1]) * 0.42, label: '写入 Flash ' + m[1] + '%' };
    if (/固件写入成功|Hash of data verified/.test(t)) return { pct: 72, label: '固件写入完成，设备重启中…' };
    if (/\[3\/4\]/.test(t)) return { pct: 76, label: '预装底层驱动 (SDK)…' };
    m = t.match(/\[\s*(\d+)\s*\/\s*(\d+)\s*\]/);
    if (m && kind !== 'upload') {
      var a = parseInt(m[1], 10);
      var b = parseInt(m[2], 10);
      if (b > 0) {
        return { pct: 76 + (a / b) * 18, label: '同步 ' + a + '/' + b };
      }
    }
    if (/\[4\/4\]/.test(t)) return { pct: 96, label: '连机自检…' };
    if (/全流程|操作完成|预装成功/.test(t)) return { pct: 98, label: '即将完成…' };

    if (kind === 'upload') {
      if (/正在上传|写入：|=== 上传/.test(t)) return { pct: 12, label: '准备上传 main.py…' };
      if (/通道：Raw REPL|打开串口|Raw REPL/.test(t)) return { pct: 28, label: '连接板子…' };
      if (/\[diag\]|板载 VFS/.test(t)) return { pct: 38, label: '检查板载存储…' };
      m = t.match(/传输\s+(\d+)%/);
      if (m) return { pct: 40 + parseInt(m[1], 10) * 0.45, label: '写入 main.py ' + m[1] + '%' };
      if (/\[repair\]|MKFS/.test(t)) return { pct: 50, label: '修复文件系统…' };
      if (/\[OK\].*已写入/.test(t)) return { pct: 88, label: '写入完成，复位板子…' };
      if (/mpremote.*\bcp\b/i.test(t)) return { pct: 52, label: '传输文件到板子…' };
      if (/mpremote.*reset|yugege_robot/.test(t)) return { pct: 92, label: '自检 SDK…' };
      if (/\[FAIL\]|OSError:\s*84|上传失败/.test(t)) return { pct: 100, label: '上传未成功，请看构建日志' };
      if (/\[完成\]/.test(t)) return { pct: 100, label: '上传完成' };
    }

    if (kind === 'build') {
      if (/正在编译/.test(t)) return { pct: 30, label: '编译 sketch…' };
      if (/上传|Uploading/i.test(t)) return { pct: 65, label: '上传到开发板…' };
    }

    return null;
  }

  function begin(kind, title) {
    if (!els.root) bind();
    if (!els.root) return;
    clearTimeout(state.hideTimer);
    state.active = true;
    state.kind = kind;
    els.root.hidden = false;
    els.title.textContent = title || '进行中';
    els.detail.textContent = '请稍候…';
    setTone('is-busy');
    setBar(0, true);
    refreshEditorLayoutSafe();
  }

  function feed(chunk) {
    if (!state.active || !els.root || els.root.hidden) return;
    var hint = parseProgress(state.kind, chunk);
    if (hint) {
      setBar(hint.pct, false);
      if (hint.label) els.detail.textContent = hint.label;
    } else {
      var ln = lastChineseLine(chunk);
      if (ln) els.detail.textContent = ln;
    }
  }

  function end(ok, message) {
    if (!els.root) return;
    state.active = false;
    setTone(ok ? 'is-ok' : 'is-err');
    setBar(100, false);
    els.title.textContent = ok ? '完成' : '未成功';
    els.detail.textContent = message || (ok ? '已完成' : '失败，可打开构建日志查看');
    els.percent.textContent = ok ? '100%' : '!';
    if (!ok && els.fill) els.fill.style.width = '100%';
    refreshEditorLayoutSafe();
    clearTimeout(state.hideTimer);
    state.hideTimer = setTimeout(function () {
      if (!state.active) els.root.hidden = true;
      refreshEditorLayoutSafe();
    }, 10000);
  }

  function refreshEditorLayoutSafe() {
    try {
      if (global.BF && global.BF.codeEditor && global.BF.codeEditor.refreshLayout) {
        if (global.BF.codeEditor.hasFocus && global.BF.codeEditor.hasFocus()) return;
        global.BF.codeEditor.refreshLayout();
      }
    } catch (e) { /* noop */ }
  }

  global.BF = global.BF || {};
  global.BF.activity = { bind: bind, begin: begin, feed: feed, end: end };
}(window));