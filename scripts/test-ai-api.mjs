#!/usr/bin/env node
/**
 * 命令行测试 AI 接口（使用与客户端相同的 JSON 模式 + 解析）
 * 用法：
 *   $env:BLOCKFORGE_AI_SETTINGS='{"baseUrl":"https://api.deepseek.com/v1","apiKey":"sk-...","model":"deepseek-chat","jsonMode":true}'
 *   node scripts/test-ai-api.mjs
 * 或：
 *   node scripts/test-ai-api.mjs --file path/to/settings.json
 */
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import vm from 'vm';

const dir = dirname(fileURLToPath(import.meta.url));

function loadSettings() {
  const fileArg = process.argv.indexOf('--file');
  if (fileArg >= 0 && process.argv[fileArg + 1]) {
    return JSON.parse(readFileSync(process.argv[fileArg + 1], 'utf8'));
  }
  if (process.env.BLOCKFORGE_AI_SETTINGS) {
    return JSON.parse(process.env.BLOCKFORGE_AI_SETTINGS);
  }
  console.error('请设置 BLOCKFORGE_AI_SETTINGS 或 --file settings.json');
  console.error('可从应用 DevTools 执行 JSON.parse(localStorage.getItem("blockforge.ai.v1")) 导出（勿泄露 Key）');
  process.exit(2);
}

function loadParse() {
  const parseSrc = readFileSync(join(dir, '../src/renderer/ai/parse-response.js'), 'utf8');
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(parseSrc, ctx);
  return ctx.window.BF.aiParseResponse.parseAssistantContent;
}

const settings = loadSettings();
const base = String(settings.baseUrl || '').replace(/\/+$/, '');
const url = base + '/chat/completions';
const parse = loadParse();

const body = {
  model: settings.model,
  temperature: 0.2,
  max_tokens: 2048,
  messages: [
    {
      role: 'system',
      content: '只输出 JSON：{"summary":"测试","workspace":{"blocks":{"languageVersion":0,"blocks":[{"type":"bf_car_forever","x":40,"y":40,"inputs":{"DO":{"block":{"type":"bf_car_led_preset","fields":{"COLOR":"green"}}}}}]}}}}'
    },
    { role: 'user', content: '测试：小车亮绿灯' }
  ]
};
if (settings.jsonMode !== false) body.response_format = { type: 'json_object' };

console.log('POST', url, 'model=', settings.model);

const res = await fetch(url, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + settings.apiKey
  },
  body: JSON.stringify(body)
});

const text = await res.text();
if (!res.ok) {
  console.error('HTTP', res.status, text.slice(0, 500));
  process.exit(1);
}

let data;
try { data = JSON.parse(text); } catch (e) {
  console.error('响应非 JSON', text.slice(0, 300));
  process.exit(1);
}

const content = data.choices?.[0]?.message?.content || '';
console.log('assistant len=', content.length);
console.log('head:', content.slice(0, 300));

const parsed = parse(content);
if (!parsed.ok) {
  console.error('解析失败:', parsed.error);
  process.exit(1);
}
console.log('解析 OK summary=', parsed.summary);
console.log('test-ai-api.mjs OK');