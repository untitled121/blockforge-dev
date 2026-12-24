/**
 * AI 响应 JSON 提取（无网络）
 */
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import vm from 'vm';

const dir = dirname(fileURLToPath(import.meta.url));
const parseSrc = readFileSync(join(dir, '../../src/renderer/ai/parse-response.js'), 'utf8');
const sanitizeSrc = readFileSync(join(dir, '../../src/renderer/ai/workspace-sanitize.js'), 'utf8');

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(sanitizeSrc, ctx);
vm.runInContext(parseSrc, ctx);

const parse = ctx.window.BF.aiParseResponse.parseAssistantContent;

const sample = '说明\n```json\n{"summary":"亮灯","workspace":{"blocks":{"languageVersion":0,"blocks":[]}}}\n```';

const r = parse(sample);
if (!r.ok || r.summary !== '亮灯') {
  console.error('FAIL parse', r);
  process.exit(1);
}

const bad = parse('not json');
if (bad.ok) {
  console.error('FAIL should reject');
  process.exit(1);
}

const withTail = '这是说明文字\n{"summary":"x","workspace":{"blocks":{"languageVersion":0,"blocks":[]}}}\n谢谢';
const r2 = parse(withTail);
if (!r2.ok || r2.summary !== 'x') {
  console.error('FAIL balanced parse', r2);
  process.exit(1);
}

const twoObjects = '好的。\n{"summary":"仅摘要"}\n{"summary":"亮绿灯","workspace":{"blocks":{"languageVersion":0,"blocks":[{"type":"bf_car_forever","inputs":{"DO":{"block":{"type":"bf_car_rgb_preset","fields":{"COLOR":"green"}}}}}]}}}\n';
const r3 = parse(twoObjects);
if (!r3.ok || r3.summary !== '亮绿灯') {
  console.error('FAIL pick second json object', r3);
  process.exit(1);
}

const rootBlocks = '{"summary":"根级 blocks","blocks":[{"type":"bf_car_forever","inputs":{}}]}';
const r4 = parse(rootBlocks);
if (!r4.ok || r4.summary !== '根级 blocks') {
  console.error('FAIL root blocks array', r4);
  process.exit(1);
}

const wsArray = '{"summary":"workspace 为数组","workspace":[{"type":"bf_car_forever","inputs":{}}]}';
const r5 = parse(wsArray);
if (!r5.ok) {
  console.error('FAIL workspace array', r5);
  process.exit(1);
}

console.log('ai-parse.test.mjs OK');