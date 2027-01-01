/**
 * OpenAI 兼容 chat/completions 客户端
 */
(function (global) {
  'use strict';

  async function postCompletions(url, apiKey, body, signal, onText) {
    var collector = body.stream ? global.BF.aiStream.createCollector(onText) : null;
    var bridge = global.bridge && global.bridge.ai;

    if (bridge && bridge.chat) {
      if (signal) signal.throwIfAborted();
      var requestId = global.crypto.randomUUID();
      var request = { url: url, apiKey: apiKey, body: body, requestId: requestId };
      var unsubscribe = collector && bridge.onChatChunk
        ? bridge.onChatChunk(requestId, collector.push) : null;
      function cancel() { if (bridge.cancelChat) bridge.cancelChat(requestId).catch(function () {}); }
      if (signal) signal.addEventListener('abort', cancel, { once: true });
      try {
        var remote = await bridge.chat(request);
        return remote.streamed && collector ? collector.finish() : remote;
      } finally {
        if (unsubscribe) unsubscribe();
        if (signal) signal.removeEventListener('abort', cancel);
      }
    }

    try {
      var res = await fetch(url, {
        method: 'POST', signal: signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (apiKey || '') },
        body: JSON.stringify(body)
      });
      if (res.ok && collector && /text\/event-stream/i.test(res.headers.get('content-type') || '')) {
        var reader = res.body.getReader();
        var decoder = new TextDecoder();
        try {
          for (;;) {
            var chunk = await reader.read();
            if (chunk.done) break;
            collector.push(decoder.decode(chunk.value, { stream: true }));
          }
          collector.push(decoder.decode());
          return collector.finish();
        } finally {
          reader.releaseLock();
        }
      }
      var text = await res.text();
      var data;
      try { data = JSON.parse(text); } catch (_) { data = null; }
      if (!res.ok) {
        var msg = data && data.error && data.error.message;
        return { ok: false, error: msg || text || res.statusText, status: res.status };
      }
      return { ok: true, data: data };
    } catch (error) {
      return { ok: false, error: error.message || String(error) };
    }
  }

  function shouldRetryWithoutJsonMode(res) {
    if (!res || res.ok) return false;
    var err = String(res.error || '');
    return /response_format|json_object|json mode/i.test(err);
  }

  function chatCompletions(settings, messages, options) {
    options = options || {};
    settings = settings || {};
    var base = global.BF.aiSettings.normalizeBaseUrl(settings.baseUrl);
    var url = base + '/chat/completions';
    var body = {
      model: settings.model,
      messages: messages,
      temperature: settings.temperature != null ? settings.temperature : 0.2,
      max_tokens: Math.max(2048, settings.maxTokens != null ? settings.maxTokens : 8192)
    };

    if (options.tools) body.tools = options.tools;
    var bridge = global.bridge && global.bridge.ai;
    if (typeof options.onText === 'function' && (!bridge || !bridge.chat || bridge.onChatChunk)) body.stream = true;
    if (!options.tools && options.jsonMode !== false && settings.jsonMode !== false) {
      body.response_format = { type: 'json_object' };
    }

    if (global.BF.aiLog) global.BF.aiLog.info('发送请求 model=' + body.model);

    return postCompletions(url, settings.apiKey, body, options.signal, options.onText).then(function (res) {
      if (body.stream && !res.ok && !res.streamed && [400, 422, 501].includes(res.status) &&
          /\bstream(?:ing)?\b/i.test(String(res.error))) {
        var nonStream = Object.assign({}, body);
        delete nonStream.stream;
        return postCompletions(url, settings.apiKey, nonStream, options.signal);
      }
      if (shouldRetryWithoutJsonMode(res) && body.response_format) {
        if (global.BF.aiLog) global.BF.aiLog.info('接口不支持 json_mode，正在重试…');
        var body2 = Object.assign({}, body);
        delete body2.response_format;
        return postCompletions(url, settings.apiKey, body2, options.signal);
      }
      if (!res.ok && global.BF.aiLog) global.BF.aiLog.error('HTTP 失败 status=' + (res.status || '?'));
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