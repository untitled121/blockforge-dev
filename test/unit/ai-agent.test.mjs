import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../../src/renderer/ai/agent.js', import.meta.url), 'utf8');
const parser = readFileSync(new URL('../../src/renderer/ai/parse-response.js', import.meta.url), 'utf8');
const workspace = { blocks: { languageVersion: 0, blocks: [{ type: 'test_block' }] } };
const proposal = { summary: '测试草稿', workspace };

function assistant(message) {
  return { ok: true, data: { choices: [{ message }] } };
}

function call(name, args) {
  return assistant({ tool_calls: [{ id: 'test-call', type: 'function', function: {
    name, arguments: JSON.stringify(args)
  } }] });
}

function fixture(replies, previewWorkspace) {
  const requests = [];
  const proposals = [];
  const steps = [];
  const controller = new AbortController();
  const BF = { previewWorkspace, aiClient: {
    chatCompletions: async (_settings, messages, options) => {
      requests.push({ messages: structuredClone(messages), options });
      const response = replies.shift();
      return typeof response === 'function' ? response(controller) : response;
    },
    extractAssistantText: (result) => result.data.choices[0].message.content || ''
  } };
  const vmContext = vm.createContext({ window: { BF } });
  vm.runInContext(parser, vmContext);
  vm.runInContext(source, vmContext);
  const options = {
    text: '检查积木', settings: {}, history: [], signal: controller.signal,
    context: { board: { id: 'test' }, language: 'arduino', workspaceJson: JSON.stringify(workspace), code: '' },
    onStatus() {}, onStep: (step) => steps.push(step), onProposal: (draft) => proposals.push(draft),
    canPropose: () => true
  };
  return { requests, proposals, steps, vmContext, run: () => BF.aiAgent.run(options), options };
}

test('reads the current workspace and returns prose without generating a draft', async () => {
  const f = fixture([call('read_editor', { section: 'workspace' }), assistant({ content: '检查完成' })]);
  assert.equal(await f.run(), '检查完成');
  const toolResult = f.requests[1].messages.at(-1);
  assert.equal(toolResult.role, 'tool');
  assert.deepEqual(JSON.parse(JSON.parse(toolResult.content).text), workspace);
  assert.equal(f.proposals.length, 0);
});

test('feeds preflight errors back and only approves a passing draft', async () => {
  let attempts = 0;
  const f = fixture([
    call('propose_program', proposal), call('propose_program', proposal), assistant({ content: '草稿已修复' })
  ], (candidate, options) => {
    assert.equal(options.nativeSerialization, true);
    assert.deepEqual(structuredClone(candidate), workspace);
    return { ok: true, loadOk: true, blockCount: 1, code: 'test()', issues:
      attempts++ === 0 ? [{ level: 'error', msg: '需要修复' }] : [] };
  });
  assert.equal(await f.run(), '草稿已修复');
  assert.equal(f.proposals[1].preview.loadOk, false);
  assert.equal(JSON.parse(f.requests[1].messages.at(-1).content).issues[0].msg, '需要修复');
  assert.equal(f.proposals.at(-1).preview.loadOk, true);
});

test('falls back to text tools when native tools are unsupported', async () => {
  const f = fixture([
    { ok: false, error: 'tools are not supported' },
    assistant({ content: JSON.stringify({ tool: 'read_editor', arguments: { section: 'overview' } }) }),
    assistant({ content: '已读取项目信息' })
  ]);
  assert.equal(await f.run(), '已读取项目信息');
  assert.ok(f.requests[0].options.tools.length);
  assert.equal(f.requests[1].options.tools, undefined);
  assert.match(f.requests[2].messages.at(-1).content, /arduino/);
});

test('cancellation prevents execution of a late tool call', async () => {
  const f = fixture([(controller) => {
    controller.abort();
    return call('propose_program', proposal);
  }]);
  await assert.rejects(f.run(), { name: 'AbortError' });
  assert.equal(f.proposals.length, 0);
});

test('does not validate a draft against a changed editor', async () => {
  const f = fixture([call('propose_program', proposal), assistant({ content: '请重试' })]);
  f.options.canPropose = () => false;
  assert.equal(await f.run(), '请重试');
  assert.equal(f.proposals.length, 0);
  assert.match(f.requests[1].messages.at(-1).content, /已变化/);
});

test('diagnosis reads local evidence and rejects an unexpected proposal', async () => {
  const f = fixture([
    call('read_diagnostics', { section: 'overview' }),
    call('propose_program', proposal),
    assistant({ content: '先确认目标转角和实际方向。' })
  ]);
  f.options.mode = 'diagnose';
  f.options.text = '小车转向有问题';
  f.options.context.diagnostics = {
    issues: [{ level: 'warn', msg: '建议添加重复执行' }],
    codeDirty: true, serialOpen: false, desktop: true
  };
  assert.equal(await f.run(), '先确认目标转角和实际方向。');
  const advertised = f.requests[0].options.tools.map((entry) => entry.function.name);
  assert.ok(advertised.includes('read_diagnostics'));
  assert.ok(!advertised.includes('propose_program'));
  const diagnostic = JSON.parse(f.requests[1].messages.at(-1).content);
  assert.equal(diagnostic.codeDirty, true);
  assert.equal(diagnostic.issues[0].msg, '建议添加重复执行');
  assert.match(f.requests[2].messages.at(-1).content, /只读/);
  assert.equal(f.proposals.length, 0);
});

test('exposes serial logs only for the turn that includes them', async () => {
  for (const shareLogs of [false, true]) {
    const f = fixture([
      call('read_diagnostics', { section: 'serial' }), assistant({ content: '已核对日志状态' })
    ]);
    f.options.mode = 'diagnose';
    f.options.context.diagnostics = {
      ...(shareLogs ? { logs: { serial: 'Timeout while turning', build: '' } } : {})
    };
    await f.run();
    assert.doesNotMatch(JSON.stringify(f.requests[0].messages), /Timeout while turning/);
    const result = JSON.parse(f.requests[1].messages.at(-1).content);
    assert.equal(result.available, shareLogs);
    assert.equal(result.text, shareLogs ? 'Timeout while turning' : undefined);
  }
});

test('looks up relevant entries in the project driver manifest', async () => {
  const f = fixture([
    call('read_block_reference', { section: 'driver', query: '相对转向' }),
    assistant({ content: '已核对相对转向的接口。' })
  ]);
  const parser = readFileSync(new URL('../../blocks/ai/driver-api-manifest.js', import.meta.url), 'utf8');
  vm.runInContext(parser, f.vmContext);
  f.options.context.language = 'python';
  await f.run();
  const result = JSON.parse(f.requests[1].messages.at(-1).content);
  assert.match(result.text, /相对转向/);
  assert.match(result.text, /bf_car_maze_/);
});

test('includes the exact selected-code snapshot as labelled user context', async () => {
  const f = fixture([assistant({ content: '这个值来自选中的片段。' })]);
  f.options.attachment = { file: 'main.py', startLine: 12, endLine: 13, code: 'speed = 27\nrobot.diffStraight(speed)' };
  await f.run();
  const user = f.requests[0].messages.at(-1).content;
  assert.match(user, /用户附带的编辑器代码快照/);
  assert.ok(user.endsWith(JSON.stringify(f.options.attachment)));
});

test('deduplicates repeated snapshot reads and asks for a final answer without tools', async () => {
  const repeated = call('read_editor', { section: 'workspace', offset: 0 });
  const f = fixture([
    call('read_editor', { section: 'workspace' }), repeated, repeated,
    assistant({ content: '当前画布有一个积木。' })
  ]);
  assert.equal(await f.run(), '当前画布有一个积木。');
  assert.equal(f.requests.length, 4);
  assert.match(f.steps.at(-1), /沿用已读取结果/);
  const final = f.requests.at(-1);
  assert.equal(final.options.tools, undefined);
  assert.ok(final.messages.every((entry) => entry.role !== 'tool' && !entry.tool_calls));
  assert.match(final.messages.at(-1).content, /工具阶段已结束/);
});

test('returns collected progress when the provider cannot summarize after the budget', async () => {
  const reads = Array.from({ length: 8 }, (_, offset) => call('read_editor', { section: 'code', offset }));
  const f = fixture([...reads, { ok: false, error: 'provider rejected' }]);
  assert.match(await f.run(), /已查看：当前项目/);
  assert.equal(f.requests.length, 9);
  assert.equal(f.requests.at(-1).options.tools, undefined);
});

test('a direct generation request hands off to a checked draft instead of returning questions', async () => {
  const f = fixture([
    assistant({ content: '请先告诉我速度和方向。' }),
    assistant({ content: JSON.stringify(proposal) })
  ], () => ({ ok: true, loadOk: true, blockCount: 1, code: 'robot.diffStop()\n', issues: [] }));
  f.options.context.language = 'python';
  f.options.text = '帮我生成一份代码，让小车直行10S，再原地转两圈';
  const answer = await f.run();
  assert.match(answer, /预检/);
  assert.match(answer, /robot\.diffStop\(\)/);
  assert.doesNotMatch(answer, /告诉我速度/);
  assert.equal(f.proposals.at(-1).preview.loadOk, true);
});

test('delegated defaults retain the original task and retry an invalid absolute multi-turn target', async () => {
  const invalid = { summary: '绝对航向', workspace: { blocks: { languageVersion: 0, blocks: [{
    type: 'bf_car_spin_to_angle', inputs: { ANGLE: { shadow: { type: 'math_number', fields: { NUM: 720 } } } }
  }] } } };
  const code = 'import time\nrobot.mecanumVectorMove(40, 0, 0)\ntime.sleep_ms(10000)\nrobot.mecanumAllStop()\n' +
    'for _ in range(4):\n    robot.mecanumSpin(180, 30, True)\nrobot.mecanumAllStop()';
  const f = fixture([
    assistant({ content: '请确认陀螺仪是否标定。' }),
    assistant({ content: JSON.stringify(invalid) }),
    assistant({ content: JSON.stringify(proposal) })
  ], (candidate) => ({ ok: true, loadOk: true, code: candidate.blocks.blocks[0].type === 'test_block' ? code : '', blockCount: 1, issues: [] }));
  f.options.context.language = 'python';
  f.options.history = [
    { role: 'user', content: '帮我生成一份代码，让小车直行10S，再原地转两圈' },
    { role: 'assistant', content: '请确认速度和方向。' },
    { role: 'user', content: '你直接确定，然后给我代码' }
  ];
  f.options.text = '这三点都由你来决定';
  const answer = await f.run();
  assert.match(f.requests[0].messages[0].content, /原始要求.*直行10S.*两圈/);
  assert.equal(f.proposals[1].preview.loadOk, false);
  assert.match(f.requests.at(-1).messages.at(-1).content, /绝对航向转角超过一圈/);
  assert.match(answer, /sleep_ms\(10000\)/);
  assert.match(answer, /mecanumSpin\(180/);
  assert.equal(f.proposals.at(-1).preview.loadOk, true);
});

test('reserves a draft request even when the model keeps reading references', async () => {
  const f = fixture([
    call('read_editor', { section: 'overview' }),
    call('read_editor', { section: 'code' }),
    call('read_editor', { section: 'workspace' }),
    assistant({ content: JSON.stringify(proposal) })
  ], () => ({ ok: true, loadOk: true, blockCount: 1, code: 'pass', issues: [] }));
  f.options.mode = 'program';
  assert.match(await f.run(), /已通过预检/);
  assert.equal(f.requests.length, 4);
  assert.equal(f.requests.at(-1).options.tools, undefined);
});
