/**
 * AI 诊断日志 → 构建日志 + Electron 本地 ai-debug.log
 */
(function (global) {
  'use strict';

  function emit(line) {
    var text = '[AI] ' + String(line || '').replace(/\r?\n/g, ' ').trim();
    if (!text) return;
    if (global.BF && typeof global.BF.appendBuildLog === 'function') {
      global.BF.appendBuildLog(text + '\n');
    } else if (global.console && global.console.info) {
      global.console.info(text);
    }
    if (global.bridge && global.bridge.ai && global.bridge.ai.appendLog) {
      global.bridge.ai.appendLog(text);
    }
  }

  function maskSecrets(s) {
    return String(s || '').replace(/sk-[A-Za-z0-9_-]{8,}/g, 'sk-***');
  }

  global.BF = global.BF || {};
  global.BF.aiLog = {
    info: function (msg) { emit(maskSecrets(msg)); },
    error: function (msg) { emit('错误: ' + maskSecrets(msg)); }
  };
})(window);