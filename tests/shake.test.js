import test from 'node:test';
import assert from 'node:assert/strict';
import { makeShake } from '../src/logic/shake.js';

// Plays strokes (pixels each), one every `gap` milliseconds, in small steps.
function play(strokes, gap = 150) {
  const shake = makeShake();
  const got = [];
  strokes.forEach((stroke, i) => {
    for (let k = 0; k < 10; k++) got.push(shake.move(stroke / 10, i * gap + (k * gap) / 10));
  });
  return got.filter((way) => way !== 0);
}

test('a shake reports the way the drag was going before it', () => {
  assert.ok(play([200, -60, 60, -60]).every((way) => way === 1));
  assert.ok(play([-200, 60, -60, 60]).every((way) => way === -1));
  assert.equal(play([200, -60, 60, -60, 60]).length, 2); // every further turn counts again
});

test('plain drags, slow swings and jitter are not shakes', () => {
  assert.deepEqual(play([600]), []);
  assert.deepEqual(play([200, -200]), []);
  assert.deepEqual(play([100, -100, 100, -100, 100], 700), []);
  assert.deepEqual(play([5, -5, 5, -5, 5, -5]), []);
});
