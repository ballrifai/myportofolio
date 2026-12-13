import test from 'node:test';
import assert from 'node:assert/strict';
import { KIND, buildSakura, fitView, project, rasterize, sprout } from '../src/logic/sakura.js';

const tree = buildSakura();
const indexes = (kind) => [...tree.kind.keys()].filter((i) => tree.kind[i] === kind);

test('tree has a dense crown wider than its trunk, limbs, and a carpet on the ground', () => {
  const blossoms = indexes(KIND.blossom);
  const width = (list) => Math.max(...list.map((i) => tree.x[i])) - Math.min(...list.map((i) => tree.x[i]));
  assert.ok(blossoms.length > 30000);
  assert.ok(indexes(KIND.bark).length > 3000);
  assert.ok(indexes(KIND.ground).every((i) => tree.y[i] >= 0 && tree.y[i] <= 2));
  assert.ok(width(blossoms) > 200);
  const ring = (from, to) => indexes(KIND.ground).filter((i) => {
    const d = Math.hypot(tree.x[i], tree.z[i]);
    return d >= from && d < to;
  }).length / (to * to - from * from);
  assert.ok(ring(0, 40) > ring(80, 120) * 3, 'carpet is thickest at the foot');
  assert.deepEqual(buildSakura(), tree);
});

test('the tree grows from a sprout into the full tree, and only then sheds', () => {
  assert.ok(tree.born.every((born) => born >= 0 && born <= 1));
  assert.ok(indexes(KIND.ground).every((i) => tree.born[i] >= 0.78));
  assert.ok(indexes(KIND.bark).every((i) => tree.born[i] <= 0.5));
  const view = fitView(1440, 810);
  // Rows of characters from the top of the drawing to its bottom.
  const tall = (points, grow) => {
    const rows = [...rasterize(points, { ...view, angle: 0, grow }, 6, 240, 135).winner]
      .flatMap((i, k) => (i >= 0 ? [Math.floor(k / 240)] : []));
    return rows.length ? rows.at(-1) - rows[0] : 0;
  };
  const full = tall(tree, 1);
  assert.equal(tall(tree, 0.1), 0, 'only the sprout at first');
  assert.ok(tall(sprout(0), 1) < tall(sprout(0.2), 1) && tall(sprout(0.2), 1) < full * 0.3);
  assert.ok(tall(tree, 0.45) < full * 0.35, 'still young');
  assert.ok(tall(tree, 0.45) < tall(tree, 0.7) && tall(tree, 0.7) < tall(tree, 0.95));
});

test('it grows without jumps', () => {
  const view = { ...fitView(1440, 810), angle: 0 };
  const cells = (grow) => rasterize(tree, { ...view, grow }, 6, 240, 135).winner.filter((i) => i >= 0).length;
  const full = cells(1);
  for (let grow = 0.2; grow < 0.99; grow += 0.01) {
    assert.ok(Math.abs(cells(grow + 0.01) - cells(grow)) < full * 0.06, `jump at ${grow.toFixed(2)}`);
  }
});

test('the fallen carpet starts thin and piles up', () => {
  const view = { ...fitView(1440, 810), angle: 0 };
  const fallen = (pile) => [...rasterize(tree, { ...view, pile }, 6, 240, 135).winner]
    .filter((i) => i >= 0 && tree.kind[i] === KIND.ground).length;
  assert.ok(fallen(0.05) > 0 && fallen(0.05) < fallen(1) * 0.4);
  assert.ok(fallen(0.05) < fallen(0.5) && fallen(0.5) < fallen(1));
});

test('tree stays inside desktop screens at every angle', () => {
  for (const [width, height] of [[1280, 720], [1440, 800], [1920, 1080]]) {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.4) {
      const view = { ...fitView(width, height), angle };
      for (let i = 0; i < tree.count; i += 7) {
        const [x, y] = project(tree.x[i], tree.y[i], tree.z[i], view);
        assert.ok(x >= 0 && x < width && y >= 0 && y < height, `${width}x${height} angle ${angle}: ${x},${y}`);
      }
    }
  }
});

test('the trunk clears the desktop deck at standard and high pixel densities', () => {
  for (const [width, height] of [[1280, 720], [1366, 768], [1920, 1080]]) {
    for (const ratio of [1, 1.25, 2]) {
      const view = fitView(width * ratio, height * ratio, ratio);
      const deckTop = height - 208 - 32;
      assert.ok(view.groundY / ratio <= deckTop - 24);
      assert.ok((view.groundY - 190 * view.scale) / ratio > 48, 'crown clears the header');
    }
  }
});

test('the mobile canopy fits between the hint and the cards', () => {
  for (const [width, height] of [[360, 667], [375, 812], [768, 1024], [820, 608]]) {
    for (const ratio of [1, 2]) {
      const { groundY, scale } = fitView(width * ratio, height * ratio, ratio);
      assert.ok((groundY - 190 * scale) / ratio >= 170);
      assert.ok(groundY / ratio <= height - 260);
    }
  }
});

test('the nearest point wins its character cell', () => {
  const two = { count: 2, x: [0, 0], y: [50, 50], z: [-10, 10] };
  const view = { angle: 0, cx: 50, groundY: 100, scale: 1, tilt: 0 };
  assert.deepEqual([...rasterize(two, view, 100, 1, 1).winner], [1]);
  assert.deepEqual([...rasterize(two, { ...view, angle: Math.PI }, 100, 1, 1).winner], [0]);
});
