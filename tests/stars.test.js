import test from 'node:test';
import assert from 'node:assert/strict';
import { fallAt, flowerAt, newFall, randomStarColor, STAR_COLORS } from '../src/logic/stars.js';

const lows = () => 0;
const highs = () => 0.999;

const SKY = { top: 360, stage: 800 };

test('each star sets off near the top, right of the heading, on its own slant', () => {
  const [low, high] = [newFall(1400, SKY, lows), newFall(1400, SKY, highs)];
  for (const key of ['x', 'y', 'slope', 'speed']) assert.ok(high[key] > low[key], key);
  assert.ok(low.x > 1400 * 0.3 && high.x < 1400);
  assert.ok(low.y > SKY.top && high.y < SKY.top + SKY.stage * 0.2);
  assert.ok(high.slope < 0.65);
});

test('a star goes left and down, fades in and out, and ends above the cards', () => {
  for (const random of [lows, highs, Math.random]) {
    const fall = newFall(1400, SKY, random);
    let previous = fallAt(fall);
    assert.equal(previous.fade, 0); // fades in, never pops up
    while (!previous.done) {
      fall.travel += 3;
      const at = fallAt(fall);
      assert.ok(at.x < previous.x && at.y > previous.y);
      assert.ok(at.fade >= 0 && at.fade <= 1);
      if (at.fade > 0) assert.ok(at.x > 0 && at.y < SKY.top + SKY.stage * 0.72);
      previous = at;
    }
    assert.equal(previous.fade, 0);
  }
});

test('a star takes a random colour that no other project is wearing', () => {
  let worn = [];
  for (let i = 0; i < 3; i++) worn.push(randomStarColor(worn));
  for (let turn = 0; turn < 200; turn++) {
    const before = worn[turn % 3];
    worn[turn % 3] = randomStarColor(worn);
    assert.notEqual(worn[turn % 3], before);
    assert.equal(new Set(worn).size, 3);
  }
  assert.equal(new Set(STAR_COLORS.map((_, i) => randomStarColor([], () => i / STAR_COLORS.length))).size, STAR_COLORS.length);
});

test('a flower floats from its star and ends on its card', () => {
  const from = { x: 500, y: 200 };
  const to = { x: 900, y: 600 };
  assert.deepEqual(flowerAt(0, from, to), from);
  assert.deepEqual(flowerAt(1, from, to), to);
});
