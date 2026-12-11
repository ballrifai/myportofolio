import test from 'node:test';
import assert from 'node:assert/strict';
import { asciiTime } from '../src/logic/clock.js';

test('the digital clock shows Jakarta time whatever zone the visitor is in', () => {
  // 03:45:09 UTC is 10:45:09 WIB.
  assert.deepEqual(asciiTime(new Date('2026-12-11T03:45:09Z')), [
    '─┐  ┌─┐   │ │ ┌──',
    ' │  │ │ · └─┤ └─┐',
    '─┴─ └─┘ ·   │ ──┘',
  ]);
  // Past midnight in Jakarta while UTC is still the day before.
  assert.equal(asciiTime(new Date('2026-12-10T17:00:00Z'))[0], '┌─┐ ┌─┐   ┌─┐ ┌─┐');
});

test('every digit has its own shape and the face keeps its size', () => {
  const shapes = new Set();
  for (let minute = 0; minute < 10; minute++) {
    const face = asciiTime(new Date(`2026-12-11T00:0${minute}:00Z`));
    assert.equal(face.length, 3);
    assert.ok(face.every((line) => line.length === 17));
    shapes.add(face.map((line) => line.slice(-3)).join('/'));
  }
  assert.equal(shapes.size, 10);
});
