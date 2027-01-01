/* Incremental OpenAI-compatible server-sent events decoder. */
(function (global) {
  'use strict';

  function createCollector(onText) {
    var pending = '';
    var size = 0;
    var done = false;
    var finishReason = '';
    var error = '';
    var message = { content: '' };
    var calls = new Map();

    function event(frame) {
      var data = frame.split(/\r?\n/).filter(function (line) {
        return line.startsWith('data:');
      }).map(function (line) {
        return line.slice(5).replace(/^ /, '');
      }).join('\n');
      if (!data) return;
      if (data === '[DONE]') {
        done = true;
        return;
      }
      var packet;
      try { packet = JSON.parse(data); }
      catch (_) {
        error = '模型服务返回了无法解析的流式事件';
        return;
      }
      if (packet.error) {
        error = packet.error.message || '模型服务中断了流式请求';
        return;
      }
      var choice = (packet.choices || []).find(function (item) { return !item.index; });
      if (!choice) return;
      if (choice.finish_reason) finishReason = choice.finish_reason;
      var delta = choice.delta || {};
      if (typeof delta.content === 'string' && delta.content) {
        message.content += delta.content;
        onText(delta.content);
      }
      if (typeof delta.reasoning_content === 'string') {
        message.reasoning_content = (message.reasoning_content || '') + delta.reasoning_content;
      }
      (delta.tool_calls || []).forEach(function (piece) {
        var index = Number.isSafeInteger(piece.index) ? piece.index : 0;
        var call = calls.get(index);
        if (!call) {
          call = { id: '', type: 'function', function: { name: '', arguments: '' } };
          calls.set(index, call);
        }
        if (piece.id && piece.id !== call.id) call.id += piece.id;
        if (piece.type) call.type = piece.type;
        if (piece.function) {
          if (piece.function.name) call.function.name += piece.function.name;
          if (piece.function.arguments) call.function.arguments += piece.function.arguments;
        }
      });
    }

    return {
      push: function (text) {
        if (!text || done || error) return;
        size += text.length;
        if (size > 2000000) {
          error = '模型输出超过流式响应大小限制';
          return;
        }
        pending += text;
        var boundary;
        while (!error && !done && (boundary = /\r?\n\r?\n/.exec(pending))) {
          var frame = pending.slice(0, boundary.index);
          pending = pending.slice(boundary.index + boundary[0].length);
          event(frame);
        }
      },
      finish: function () {
        if (!done && !error && pending) event(pending);
        if (error) return { ok: false, error: error, streamed: true };
        if (!done && !finishReason) return { ok: false, error: '模型连接在回复完成前断开', streamed: true };
        if (calls.size) {
          message.tool_calls = Array.from(calls).sort(function (a, b) {
            return a[0] - b[0];
          }).map(function (entry) { return entry[1]; });
        }
        return { ok: true, streamed: true, data: { choices: [{ message: message, finish_reason: finishReason }] } };
      }
    };
  }

  global.BF = global.BF || {};
  global.BF.aiStream = { createCollector: createCollector };
})(globalThis);
