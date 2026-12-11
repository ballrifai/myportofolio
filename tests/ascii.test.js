import test from 'node:test';
import assert from 'node:assert/strict';
import { catAt, ridge } from '../src/logic/ascii.js';

test('the ridge rises to each peak and stays level on the ground between', () => {
  const heights = ridge(41, [[10, 4], [30, 2]]);
  assert.equal(heights.length, 41);
  assert.equal(heights[10], 4);
  assert.equal(heights[30], 2);
  assert.equal(heights[0], 0);
  assert.equal(heights[20], 0);
  assert.ok(heights.every((h, c) => h >= 0 && Math.abs(h - (heights[c - 1] ?? h)) <= 1));
  assert.equal(heights[14], 2); // a row down every two columns
});

test('the cat sits, walks left now and then, and walks back the next time', () => {
  const first = catAt(0);
  assert.equal(first.shift, 0);
  assert.equal(first.lines.length, 3);
  const walking = catAt(11);
  assert.ok(walking.shift < 0);
  const resting = catAt(15);
  assert.equal(resting.shift, -walking.reach);
  const back = catAt(27 + 4);
  assert.equal(back.shift, 0);
  for (let t = 0; t < 60; t += 0.25) {
    const { shift, reach } = catAt(t);
    assert.ok(shift <= 0 && shift >= -reach, `shift ${shift} at ${t}`);
  }
});
