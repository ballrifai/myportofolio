import test from 'node:test';
import assert from 'node:assert/strict';
import { wipePath } from '../src/logic/wipe.js';

test('the curtain starts off screen, covers it whole, then leaves it clear', () => {
  assert.equal(wipePath(0), 'M0 100V100Q50 100 100 100V100Z'); // nothing yet
  assert.match(wipePath(1), /^M0 100V0Q50 -?[\d.e-]+ 100 0V100Z$/); // all of it
  assert.match(wipePath(0, true), /^M0 0H100V100Q50 100 0 100Z$/); // still all of it
  assert.match(wipePath(1, true), /^M0 0H100V0Q50 -?[\d.e-]+ 0 0Z$/); // clear
});
