import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HEADLINE_LEFT, HEADLINE_RIGHT, INK, PAPER, clamp01, rangeProgress, computeOpeningState, computeHeadlineTransforms, orbitScroll, slowOrbit } from '../src/logic/timeline.js';

const frame = (scrollY, options = {}) => computeOpeningState({
  scrollY, maxScroll: 1600, viewportWidth: 1280, viewportHeight: 800, ...options,
});
// Scroll position where the opening reaches a given progress (the orbit is stretched).
const at = (progress) => orbitScroll(progress) * 1600;

test('the orbit inside the sphere takes twice the scroll of before, and the map round-trips', () => {
  assert.ok(Math.abs((orbitScroll(0.42) - orbitScroll(0.21)) - 3 * 0.21 / 1.42) < 1e-9);
  for (const p of [0, 0.1, 0.21, 0.3, 0.42, 0.7, 1]) assert.ok(Math.abs(slowOrbit(orbitScroll(p)) - p) < 1e-9);
});

test('progress stays finite for invalid input or an empty track', () => {
  assert.equal(clamp01(-2), 0);
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(NaN), 0);
  assert.equal(rangeProgress(4, 5, 5), 0);
  assert.equal(rangeProgress(5, 5, 2), 1);
  assert.equal(frame(100, { maxScroll: 0 }).progress, 0);
  assert.equal(frame(3000).progress, 1);
});

test('cover, burst, dark title, and split replay in either direction', () => {
  const cover = frame(0);
  const burst = frame(at(0.25));
  const title = frame(at(0.52));
  const split = frame(1600);
  assert.deepEqual(cover.bgRgb, [255, 252, 245]);
  assert.ok(Math.abs(cover.wordmarkWidthPx - 537.6) < 0.01);
  assert.equal(cover.canvasOpacity, 1);
  assert.equal(cover.nav.interactive, true);
  assert.equal(cover.headlineOpacity, 0);
  assert.ok(burst.shatterProgress > 0 && burst.shatterProgress < 1);
  assert.ok(burst.wordmarkWidthPx < cover.wordmarkWidthPx);
  assert.deepEqual(title.bgRgb, [13, 13, 13]);
  assert.equal(title.nav.opacity, 0);
  assert.equal(title.nav.interactive, false);
  assert.equal(title.canvasOpacity, 0);
  assert.equal(title.splitT, 0);
  assert.ok(title.letterOffsets.every((offset) => offset === 0));
  assert.equal(split.splitT, 1);
  assert.equal(split.nav.interactive, true);
  assert.equal(split.narrationOpacity, 1);
  assert.ok(split.wordOpacities.flat().every((opacity) => opacity === 1));
  assert.deepEqual(frame(at(0.25)), burst);
  assert.deepEqual(frame(0), cover);
});

test('confetti stays onscreen until the welcome headline starts replacing it', () => {
  assert.equal(frame(at(0.299)).canvasOpacity, 1);
  const transition = frame(at(0.32));
  assert.ok(transition.headlineOpacity > 0);
  assert.ok(transition.canvasOpacity > 0 && transition.canvasOpacity < 1);
  assert.equal(frame(at(0.34)).canvasOpacity, 0);
});

test('all 20 letters in the new welcome title finish revealing before the split', () => {
  for (const viewportWidth of [320, 390, 1280]) {
    const { letterOpacity, letterOffsets, splitT } = frame(at(0.52), { viewportWidth });
    assert.deepEqual(letterOpacity, Array(20).fill(1));
    assert.deepEqual(letterOffsets, Array(20).fill(0));
    assert.equal(splitT, 0);
  }
  assert.equal(`${HEADLINE_LEFT} / ${HEADLINE_RIGHT}`, 'welcome to / my portfolio');
});

test('mobile keeps the small mark legible and sends the right headline to a new line', () => {
  const mobile = frame(1600, { viewportWidth: 390, viewportHeight: 844 });
  assert.equal(mobile.wordmarkWidthPx, 76);
  const options = { rowWidth: 366, leftWidth: 135, rightWidth: 125, leftHeight: 44, spacePx: 12 };
  assert.deepEqual(computeHeadlineTransforms({ ...options, splitT: 0, isMobile: true }), {
    leftX: 47, rightX: 194, rightY: 0,
  });
  assert.deepEqual(computeHeadlineTransforms({ ...options, splitT: 1, isMobile: true }), {
    leftX: 0, rightX: 241, rightY: 54,
  });
  assert.equal(computeHeadlineTransforms({ ...options, splitT: 1, isMobile: false }).rightY, 54);
});

test('reduced motion trades spatial movement for opacity without dropping content', () => {
  const gentle = frame(832, { reducedMotion: true });
  assert.equal(gentle.shatterProgress, 0);
  assert.ok(gentle.letterOffsets.every((offset) => offset === 0));
  assert.equal(gentle.splitT, 1);
  assert.equal(frame(1600, { reducedMotion: true }).narrationOpacity, 1);
});

test('about appears like the welcome title, then moves up-left before the bio and photo arrive', () => {
  const at = (scrollY, options = {}) =>
    computeOpeningState({ scrollY, maxScroll: 3200, aboutLength: 1600, viewportWidth: 1280, viewportHeight: 800, ...options });
  const allEqual = (list, value) => list.length > 0 && list.every((v) => v === value);
  const before = at(1600);
  assert.equal(before.narrationOpacity, 1);
  assert.ok(allEqual(before.aboutLetterOpacity, 0));
  for (const key of ['aboutOpacity', 'photoRise', 'headlineExit', 'aboutTitleMove']) assert.equal(before[key], 0, key);
  assert.deepEqual(before.bgRgb, INK);
  const shown = at(1600 + 0.48 * 1600);
  assert.ok(allEqual(shown.aboutLetterOpacity, 1));
  assert.ok(allEqual(shown.aboutLetterOffsets, 0));
  assert.equal(shown.aboutTitleMove, 0);
  assert.ok(allEqual(shown.aboutWordOpacities, 0));
  assert.equal(shown.photoRise, 0);
  assert.equal(shown.aboutTitleStartPct, 82.25);
  const end = at(3200);
  for (const key of ['aboutOpacity', 'aboutTitleMove', 'photoRise', 'photoOpacity']) assert.equal(end[key], 1, key);
  assert.ok(allEqual(end.aboutWordOpacities, 1));
  for (const key of ['headlineOpacity', 'narrationOpacity', 'wordmarkOpacity']) assert.equal(end[key], 0, key);
  assert.deepEqual(end.bgRgb, PAPER);
  assert.equal(end.nav.light, false);
  const gentle = at(1600 + 0.4 * 1600, { reducedMotion: true });
  assert.equal(gentle.headlineExit, 0);
  assert.equal(gentle.aboutTitleMove, 1);
  assert.equal(gentle.photoRise, 1);
  assert.ok(allEqual(gentle.aboutLetterOffsets, 0));
  assert.equal(at(3200, { aboutLength: 0 }).aboutOpacity, 0);
});

test('during the paper change the nav turns dark early and the white titles are nearly gone', () => {
  const at = (scrollY, reducedMotion = false) =>
    computeOpeningState({ scrollY, maxScroll: 3200, aboutLength: 1600, viewportWidth: 1280, viewportHeight: 800, reducedMotion });
  assert.equal(at(1890, true).nav.light, false);
  assert.equal(at(1650, true).nav.light, true);
  // With motion the paper rises as a wave, and the nav turns dark once it reaches the top.
  assert.equal(at(1650).nav.light, true);
  assert.ok(at(1890).sheet < 0.9 && at(1890).nav.light);
  assert.equal(at(2100).nav.light, false);
  assert.deepEqual(at(2100).bgRgb, [255, 252, 245]);
  assert.ok(at(1920).headlineOpacity < 0.05, `headline ${at(1920).headlineOpacity}`);
});

test('the welcome keeps only the introduction, and the ASCII scene shows only on the night screen', async () => {
  const { INTRO_STANZAS } = await import('../src/logic/timeline.js');
  assert.equal(INTRO_STANZAS.length, 1);
  assert.ok(frame(1600).wordOpacities.flat().every((opacity) => opacity === 1));
  assert.equal(frame(0).sceneOpacity, 0);
  assert.equal(frame(1600).sceneOpacity, 1);
  const about = (reducedMotion) => computeOpeningState({ scrollY: 3200, maxScroll: 3200, aboutLength: 1600, viewportWidth: 1280, viewportHeight: 800, reducedMotion });
  assert.equal(about(false).sceneOpacity, 0);
  assert.equal(about(true).sceneOpacity, 0);
});
