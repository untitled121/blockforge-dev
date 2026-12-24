/**
 * AI API 设置（localStorage）
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'blockforge.ai.v1';

  var DEFAULTS = {
    providerId: 'deepseek',
    baseUrl: 'https://api.deepseek.com/v1',
    apiKey: '',
    model: 'deepseek-chat',
    maxTokens: 8192,
    temperature: 0.2,
    jsonMode: true
  };

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULTS);
      var data = JSON.parse(raw);
      var merged = Object.assign({}, DEFAULTS, data);
      merged.maxTokens = Math.max(8192, parseInt(merged.maxTokens, 10) || 8192);
      if (global.BF.aiProviders && global.BF.aiProviders.resolveSettings) {
        return global.BF.aiProviders.resolveSettings(merged);
      }
      return merged;
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function save(partial) {
    var next = Object.assign(load(), partial || {});
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  }

  function isConfigured(settings) {
    settings = settings || load();
    return !!(settings.apiKey && settings.apiKey.trim() && settings.baseUrl && settings.model);
  }

  function normalizeBaseUrl(url) {
    var u = String(url || '').trim().replace(/\/+$/, '');
    return u;
  }

  global.BF = global.BF || {};
  global.BF.aiSettings = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULTS: DEFAULTS,
    load: load,
    save: save,
    isConfigured: isConfigured,
    normalizeBaseUrl: normalizeBaseUrl
  };
})(window);