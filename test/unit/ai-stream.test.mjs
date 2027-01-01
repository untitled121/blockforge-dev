import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const context = vm.createContext({});
for (const name of ['ai-stream', 'ai-workspace']) {
  vm.runInContext(readFileSync(new URL('../../src/renderer/ai/' + name + '.js', import.meta.url), 'utf8'), context);
}
const { aiStream, aiWorkspace } = context.BF;
const json = value => JSON.parse(JSON.stringify(value));
const packet = (delta, finish_reason = null) => 'data: ' + JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] }) + '\r\n\r\n';

test('streams only visible text and assembles tool arguments split across SSE packets', () => {
  const parts = [];
  const collector = aiStream.createCollector(text => parts.push(text));
  const first = packet({ content: '先检查', reasoning_content: 'private' });
  collector.push(first.slice(0, -3));
  assert.deepEqual(parts, []);
  collector.push(first.slice(-3));
  assert.deepEqual(parts, ['先检查']);
  collector.push(packet({ tool_calls: [{ index: 1, id: 'b', function: { name: 'search_', arguments: '{"query":' } }] }));
  collector.push(packet({ tool_calls: [{ index: 0, id: 'a', function: { name: 'read_editor', arguments: '{}' } }] }));
  collector.push(packet({ tool_calls: [{ index: 1, function: { name: 'project', arguments: '"转向"}' } }] }, 'tool_calls'));
  collector.push('data: [DONE]\r\n\r\n');
  const result = collector.finish();
  assert.equal(result.ok, true);
  assert.equal(result.data.choices[0].message.reasoning_content, 'private');
  assert.deepEqual(json(result.data.choices[0].message.tool_calls.map(call => call.id)), ['a', 'b']);
  assert.equal(result.data.choices[0].message.tool_calls[1].function.name, 'search_project');
  assert.deepEqual(JSON.parse(result.data.choices[0].message.tool_calls[1].function.arguments), { query: '转向' });
});

test('rejects a disconnected stream before partial tool arguments can execute', () => {
  const collector = aiStream.createCollector(() => {});
  collector.push(packet({ tool_calls: [{ index: 0, id: 'a', function: { name: 'edit_block_fields', arguments: '{"summary":' } }] }));
  assert.equal(collector.finish().ok, false);
});

const original = {
  variables: [{ id: 'v', name: 'counter' }],
  blocks: { blocks: [{
    type: 'bf_car_mecanum_vector', id: 'move', x: 8, y: 9,
    inputs: { VY: { shadow: { type: 'math_number', fields: { NUM: 40 } } } },
    next: { block: { type: 'bf_car_sleep_ms', id: 'wait', fields: { MS: 500 } } }
  }] }
};

test('searches code with line numbers and nested Blockly blocks with stable IDs', () => {
  const snapshot = { workspaceJson: JSON.stringify(original), code: 'setup()\ntime.sleep_ms(500)\nstop()' };
  assert.equal(aiWorkspace.search(snapshot, 'code', 'sleep_ms').matches[0].line, 2);
  assert.equal(aiWorkspace.search(snapshot, 'blocks', 'bf_car_sleep_ms').matches[0].id, 'wait');
});

test('patches numeric shadow parameters while leaving unrelated blocks and variables intact', () => {
  const expected = structuredClone(original);
  expected.blocks.blocks[0].inputs.VY.shadow.fields.NUM = 55;
  const result = aiWorkspace.patch(JSON.stringify(original), [{ blockId: 'move', input: 'VY', field: 'NUM', value: 55 }]);
  assert.deepEqual(json(result), expected);
  assert.throws(() => aiWorkspace.patch(JSON.stringify(original), [{ blockId: 'wait', field: 'missing', value: 1 }]), /没有可直接修改/);
});
