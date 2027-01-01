import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../../src/renderer/simulator/scene.js';

const { positionForPose, summarizeRoute, interpolatePose } = globalThis.BFSimulatorScene;

test('places the 3D car at the simulation position with clockwise rotation', () => {
  const pose = positionForPose({ x: 225, y: -40, heading: Math.PI / 2 });
  assert.deepEqual(pose, { x: 2.25, z: -0.4, yaw: -Math.PI / 2 });
});

test('fits the full trajectory in the overview, including negative positions', () => {
  const result = summarizeRoute([{ x: -300, y: 100 }, { x: 100, y: -100 }]);
  assert.equal(result.x, -1);
  assert.equal(result.z, 0);
  assert.equal(result.span, Math.hypot(400, 200) / 100);
});

test('interpolates virtual frames without wrapping multiple turns', () => {
  const first = { x: 0, y: 0, heading: Math.PI * 2, time: 10 };
  const last = { x: 40, y: 20, heading: Math.PI * 3, time: 50 };
  assert.deepEqual(interpolatePose(first, last, 30), { x: 20, y: 10, heading: Math.PI * 2.5, time: 30 });
  assert.equal(interpolatePose(first, undefined, 30), first);
});
