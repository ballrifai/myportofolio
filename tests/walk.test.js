import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUND, SHIN, THIGH, pose } from '../src/logic/walk.js';

const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

test('legs keep their bones, one foot is always down and none sinks', () => {
  for (let phase = 0; phase < 1; phase += 0.02) {
    const { legs } = pose(phase, 1);
    for (const [hip, knee, foot] of legs) {
      assert.ok(Math.abs(length(hip, knee) - THIGH) < 1e-6);
      assert.ok(Math.abs(length(knee, foot) - SHIN) < 0.1);
      assert.ok(foot[1] <= GROUND + 1e-6);
    }
    assert.ok(legs.some(([, , foot]) => Math.abs(foot[1] - GROUND) < 1e-6));
  }
});

test('standing still it does not move with the phase', () => {
  assert.deepEqual(pose(0.1, 0).legs, pose(0.7, 0).legs);
});
