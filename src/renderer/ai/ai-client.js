/**
 * OpenAI 兼容 chat/completions 客户端
 */
(function (global) {
  'use strict';

  function postCompletions(url, apiKey, body) {
    if (global.bridge && global.bridge.ai && global.bridge.ai.chat) {
      return global.bridge.ai.chat({ url: url, apiKey: apiKey, body: body });
    }

    return fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + (apiKey || '')
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.text().then(function (text) {
        var data;
        try { data = JSON.parse(text); } catch (e) { data = null; }
        if (!res.ok) {
          var msg = (data && data.error && data.error.message) ? data.error.message : text || res.statusText;
          return { ok: false, error: msg, status: res.status };
        }
        return { ok: true, data: data };
      });
    }).catch(function (err) {
      return { ok: false, error: err.message || String(err) };
    });
  }

  function shouldRetryWithoutJsonMode(res) {
    if (!res || res.ok) return false;
    var err = String(res.error || '');
    return /response_format|json_object|json mode/i.test(err);
  }

  function chatCompletions(settings, messages) {
    settings = settings || {};
    var base = global.BF.aiSettings.normalizeBaseUrl(settings.baseUrl);
    var url = base + '/chat/completions';
    var body = {
      model: settings.model,
      messages: messages,
      temperature: settings.temperature != null ? settings.temperature : 0.2,
      max_tokens: Math.max(2048, settings.maxTokens != null ? settings.maxTokens : 8192)
    };

    if (settings.jsonMode !== false) {
      body.response_format = { type: 'json_object' };
    }

    if (global.BF.aiLog) global.BF.aiLog.info('发送请求 model=' + body.model);

    return postCompletions(url, settings.apiKey, body).then(function (res) {
      if (shouldRetryWithoutJsonMode(res) && body.response_format) {
        if (global.BF.aiLog) global.BF.aiLog.info('接口不支持 json_mode，正在重试…');
        var body2 = Object.assign({}, body);
        delete body2.response_format;
        return postCompletions(url, settings.apiKey, body2);
      }
      if (!res.ok && global.BF.aiLog) global.BF.aiLog.error(res.error || 'HTTP 失败');
      return res;
    });
  }

  function extractFinishReason(apiResult) {
    if (!apiResult || !apiResult.ok || !apiResult.data) return '';
    var choice = apiResult.data.choices && apiResult.data.choices[0];
    return (choice && choice.finish_reason) || '';
  }

  function extractAssistantText(apiResult) {
    if (!apiResult || !apiResult.ok || !apiResult.data) return '';
    var choice = apiResult.data.choices && apiResult.data.choices[0];
    if (!choice || !choice.message) return '';
    var content = choice.message.content;
    if (content == null) return '';
    if (Array.isArray(content)) {
      return content.map(function (part) {
        if (!part) return '';
        if (typeof part === 'string') return part;
        return part.text || part.content || '';
      }).join('');
    }
    return String(content);
  }

  function testConnection(settings) {
    var messages = [
      { role: 'system', content: 'Reply with OK only.' },
      { role: 'user', content: 'ping' }
    ];
    var s = Object.assign({}, settings, { jsonMode: false });
    return chatCompletions(s, messages).then(function (res) {
      if (!res.ok) return res;
      var t = extractAssistantText(res);
      return { ok: true, data: res.data, preview: (t || '').slice(0, 40) };
    });
  }

  global.BF = global.BF || {};
  global.BF.aiClient = {
    chatCompletions: chatCompletions,
    extractAssistantText: extractAssistantText,
    extractFinishReason: extractFinishReason,
    testConnection: testConnection
  };
})(window);