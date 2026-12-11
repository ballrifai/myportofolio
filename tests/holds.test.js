import test from 'node:test';
import assert from 'node:assert/strict';
import { pickHold } from '../src/logic/holds.js';

test('each stop holds until its time is up, then the next one takes over', () => {
  const holds = [{ y: 1000, ms: 900, at: null }, { y: 2000, ms: 1500, at: null }];
  assert.equal(pickHold(holds, 0, 0, 100), holds[0]); // still ahead: a flick is cut short here
  holds[0].at = 5000;
  assert.equal(pickHold(holds, 1000, 5800, 100), holds[0]);
  assert.equal(pickHold(holds, 1000, 5900, 100), holds[1]);
  assert.equal(pickHold(holds, 2500, 6000, 100), null); // already well past
});
