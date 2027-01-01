import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../../src/renderer/simulator/model.js';

function approx(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 0.001, 'expected ' + expected + ', got ' + actual);
}

test('moves on virtual time, turns clockwise then stops by default after a fixed angle', () => {
  const model = globalThis.BFSimModel.createModel();
  model.command('straight', 50);
  model.delay(1000);
  model.command('spin', 90, 30, true);
  const before = model.result().pose;
  model.delay(500);
  const after = model.result().pose;
  approx(after.x, 225);
  approx(after.y, 0);
  approx(after.heading, Math.PI / 2);
  approx(after.x, before.x);
  approx(after.y, before.y);
  assert.equal(after.left, 0);
  assert.equal(after.right, 0);
});

test('keeps rotating for continuous spin until the program stops the wheels', () => {
  const model = globalThis.BFSimModel.createModel();
  model.command('spinContinuous', 40, -1);
  model.delay(1000);
  assert.ok(model.result().pose.heading < 0);
  model.command('stop');
  const angle = model.result().pose.heading;
  model.delay(1000);
  assert.equal(model.result().pose.heading, angle);
});

test('bounds time, command count and logged events for repeated tasks', () => {
  const delayModel = globalThis.BFSimModel.createModel();
  assert.equal(delayModel.delay(1000000), false);
  assert.equal(delayModel.result().pose.time, 30000);
  assert.equal(delayModel.result().limit, 'time');
  const stepModel = globalThis.BFSimModel.createModel();
  for (let i = 0; i < 800; i++) assert.equal(stepModel.command('straight', 25), true);
  assert.equal(stepModel.command('straight', 25), false);
  assert.equal(stepModel.result().limit, 'commands');
  assert.equal(stepModel.result().events.length, 100);
});

test('rejects an unsupported chassis and leaves unsupported commands explicit', () => {
  const model = globalThis.BFSimModel.createModel();
  assert.throws(() => model.command('init', 'skid'), /尚未支持该仿真底盘/);
  assert.throws(() => model.command('foreignCommand'), /未支持/);
});

test('keeps the isolated iframe bootstrap pinned by its CSP hash', () => {
  const html = readFileSync(new URL('../../src/renderer/simulator/sandbox.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const inline = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash = createHash('sha256').update(inline).digest('base64');
  assert.ok(html.includes("'sha256-" + hash + "'"));
  assert.ok(html.includes("connect-src blob:"));
});

test('simulates the default mecanum chassis and stops lateral motion', () => {
  const model = globalThis.BFSimModel.createModel();
  model.command('init', 'mecanum');
  model.command('mecanumVector', 0, 40, 0);
  model.delay(500);
  approx(model.result().pose.x, 0);
  approx(model.result().pose.y, 90);
  model.command('stop');
  model.delay(100);
  approx(model.result().pose.y, 90);
  assert.equal(model.result().pose.chassis, 'mecanum');
});

test('records board light changes even without a time delay', () => {
  const model = globalThis.BFSimModel.createModel();
  model.command('preset', 'green');
  model.command('rgb', 32, 0, 0);
  assert.deepEqual(model.result().pose.rgb, [32, 0, 0]);
  assert.deepEqual(model.result().frames[1].rgb, [0, 255, 0]);
});

test('fits ten seconds of driving and two segmented turns within a single virtual run', () => {
  const model = globalThis.BFSimModel.createModel();
  model.command('init', 'mecanum');
  model.command('mecanumVector', 40, 0, 0);
  model.delay(10000);
  model.command('mecanumStop');
  for (let i = 0; i < 4; i++) assert.equal(model.command('mecanumSpin', 180, 30), true);
  model.command('mecanumStop');
  const pose = model.result().pose;
  approx(pose.x, 1800);
  approx(pose.heading, 4 * Math.PI);
  assert.equal(pose.left, 0);
  assert.equal(model.result().limit, '');
});
