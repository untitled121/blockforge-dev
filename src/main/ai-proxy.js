/**
 * 主进程代发 AI HTTP（避免渲染层 CSP / 统一错误）
 */
'use strict';

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { app } = require('electron');

let logFilePath = null;

function logPath() {
  if (logFilePath) return logFilePath;
  try {
    logFilePath = path.join(app.getPath('userData'), 'ai-debug.log');
  } catch (e) {
    logFilePath = path.join(__dirname, '..', '..', 'ai-debug.log');
  }
  return logFilePath;
}

function appendAiLog(line) {
  const safe = String(line || '').replace(/sk-[A-Za-z0-9_-]{8,}/g, 'sk-***').trim();
  if (!safe) return;
  const row = new Date().toISOString() + ' ' + safe + '\n';
  try {
    fs.appendFileSync(logPath(), row, 'utf8');
  } catch (e) { /* ignore */ }
}

function tailAiLog(maxLines) {
  maxLines = maxLines || 80;
  try {
    const text = fs.readFileSync(logPath(), 'utf8');
    return text.split(/\r?\n/).filter(Boolean).slice(-maxLines).join('\n');
  } catch (e) {
    return '';
  }
}

function postJson(urlStr, apiKey, body, timeoutMs, signal, onChunk) {
  return new Promise((resolve, reject) => {
    let url;
    try {
      url = new URL(urlStr);
    } catch (e) {
      reject(new Error('无效的 API 地址'));
      return;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      reject(new Error('仅支持 http/https API 地址'));
      return;
    }

    const payload = JSON.stringify(body);
    const lib = url.protocol === 'https:' ? https : http;
    const req = lib.request(
      {
        signal,
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname + url.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          Authorization: 'Bearer ' + (apiKey || '')
        }
      },
      (res) => {
        res.setEncoding('utf8');
        res.on('error', reject);
        if (onChunk && res.statusCode >= 200 && res.statusCode < 300 &&
            /text\/event-stream/i.test(res.headers['content-type'] || '')) {
          res.on('data', onChunk);
          res.on('end', () => resolve({ ok: true, streamed: true }));
          return;
        }
        let raw = '';
        res.on('data', (c) => { raw += c; });
        res.on('end', () => {
          let data = null;
          try { data = JSON.parse(raw); } catch (e) { /* ignore */ }
          if (res.statusCode < 200 || res.statusCode >= 300) {
            const msg = (data && data.error && data.error.message) ? data.error.message : raw || res.statusMessage;
            resolve({ ok: false, error: msg, status: res.statusCode });
            return;
          }
          resolve({ ok: true, data });
        });
      }
    );

    req.on('error', (err) => reject(err));
    req.setTimeout(timeoutMs || 120000, () => {
      req.destroy(new Error('请求超时'));
    });
    req.write(payload);
    req.end();
  });
}

function register(ipcMain) {
  ipcMain.handle('ai:appendLog', async (_event, line) => {
    appendAiLog(line);
    return { ok: true, path: logPath() };
  });

  ipcMain.handle('ai:readLog', async () => {
    return { ok: true, path: logPath(), text: tailAiLog(120) };
  });

  const requests = new Map();
  ipcMain.handle('ai:cancelChat', (event, requestId) => {
    const controller = requests.get(event.sender.id + ':' + requestId);
    if (controller) controller.abort();
  });

  ipcMain.handle('ai:chat', async (event, payload) => {
    const url = payload && payload.url;
    const apiKey = payload && payload.apiKey;
    const body = payload && payload.body;
    if (!url || !body) {
      appendAiLog('chat 缺少 url 或 body');
      return { ok: false, error: '缺少 url 或 body' };
    }
    const model = body.model || '?';
    const jsonMode = !!(body.response_format && body.response_format.type === 'json_object');
    const requestId = payload.requestId;
    const key = typeof requestId === 'string' ? event.sender.id + ':' + requestId : null;
    if (key && requests.has(key)) return { ok: false, error: '重复请求' };
    const controller = new AbortController();
    if (key) requests.set(key, controller);
    appendAiLog('请求 model=' + model + ' jsonMode=' + jsonMode);
    try {
      const stream = body.stream === true && key ? (chunk) => {
        if (!event.sender.isDestroyed()) event.sender.send('ai:chat-chunk', requestId, chunk);
      } : null;
      const res = await postJson(url, apiKey, body, 120000, controller.signal, stream);
      if (res.ok) {
        const choice = res.data && res.data.choices && res.data.choices[0];
        const content = choice && choice.message && choice.message.content;
        const len = content ? String(content).length : 0;
        const reason = choice && choice.finish_reason;
        appendAiLog('响应 OK stream=' + Boolean(res.streamed) + ' len=' + len + ' finish=' + (reason || '?'));
        if (reason === 'length') appendAiLog('警告: 输出被 max_tokens 截断');
      } else {
        appendAiLog('响应失败 status=' + (res.status || '?'));
      }
      return res;
    } catch (err) {
      appendAiLog('请求异常 ' + (err.message || err));
      return { ok: false, error: err.message || String(err) };
    } finally {
      if (key) requests.delete(key);
    }
  });
}

module.exports = { register, appendAiLog, logPath };