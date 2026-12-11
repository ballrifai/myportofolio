import assert from "node:assert/strict";
import { test } from "node:test";
import * as shards from "../src/logic/particles.js";

const { shouldSkipIntroAssembly, evaluateParticleTransform } = shards;
const width = 7;
const height = 5;
const ink = [".......", ".#####.", ".#...#.", ".#####.", "......."];
const data = new Uint8ClampedArray(width * height * 4);
ink.forEach((row, y) =>
  [...row].forEach((pixel, x) => {
    if (pixel === "#") data[(y * width + x) * 4 + 3] = 255;
  }),
);
const mask = { data, width, height };

test("masked tiles keep glyph holes and proportions across repeated generation", () => {
  assert.equal(typeof shards.generateTextParticles, "function");
  const particles = shards.generateTextParticles(mask, 1);
  assert.equal(particles.length, 12);
  assert.deepEqual(particles, shards.generateTextParticles(mask, 1));
  assert.deepEqual(
    shards.generateTextParticles(
      { ...mask, data: new Uint8ClampedArray(data.length) },
      1,
    ),
    [],
  );
  assert.equal(Math.min(...particles.map(({ x }) => x)), -1);
  assert.equal(Math.max(...particles.map(({ x }) => x)), 1);
  assert.equal(Math.max(...particles.map(({ y }) => y)), 0.5);
  assert.ok(!particles.some(({ x, y }) => x === 0 && y === 0));
});

test("cover does not pack extra shards into a fully filled grid", () => {
  const width = 175;
  const height = 175;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const count = shards.generateTextParticles({ data, width, height }).length;
  assert.equal(count, 784);
});

test("cover keeps evenly spaced centers inside a hollow glyph", () => {
  const width = 64;
  const height = 44;
  const data = new Uint8ClampedArray(width * height * 4);
  const inHole = (x, y) => x >= 20 && x < 44 && y >= 12 && y < 32;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!inHole(x, y)) data[(y * width + x) * 4 + 3] = 255;
    }
  }
  const centers = shards.generateTextParticles({ data, width, height })
    .map(({ x, y }) => [31.25 + x * 31.25, 21.875 - y * 31.25]);
  assert.equal(centers.length, 72);
  for (const [i, [x, y]] of centers.entries()) {
    assert.ok(x >= -1e-9 && x < width && y >= -1e-9 && y < height && !inHole(x, y));
    for (const [otherX, otherY] of centers.slice(i + 1)) {
      const gap = Math.hypot(x - otherX, y - otherY);
      assert.ok(gap >= 5, `Centers only ${gap.toFixed(2)} mask pixels apart`);
    }
  }
});

test("an edge shard nudges into the stroke without changing the word width", () => {
  const width = 32;
  const height = 19;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 5; y <= 14; y++) {
    for (let x = 0; x < width; x++) data[(y * width + x) * 4 + 3] = 255;
  }
  const tiles = shards.generateTextParticles({ data, width, height });
  assert.equal(Math.min(...tiles.map(({ x }) => x)), -1);
  assert.equal(Math.max(...tiles.map(({ x }) => x)), 1);
  assert.ok(tiles[2].y < 0.2, `Edge center: ${tiles[2].y}`);
});

test("cover shards have a median side of 10–12 px in a 640 px word", () => {
  const width = 328;
  const height = 24;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const sides = shards.generateTextParticles({ data, width, height })
    .map(({ size }) => size * 320)
    .sort((a, b) => a - b);
  const median = sides[Math.floor(sides.length / 2)];
  assert.ok(median >= 10 && median <= 12, `Median side: ${median.toFixed(2)} px`);
});

test("assembled cover shards lie nearly flat and aligned to the letter strokes", () => {
  const width = 80;
  const height = 24;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const tiles = shards.generateTextParticles({ data, width, height });
  const state = { shatterProgress: 0, introAssemble: 1, idleTime: 1 };
  for (let i = 0; i < tiles.length; i++) {
    const { rx, ry, rz } = evaluateParticleTransform(tiles, i, state, {});
    assert.ok(Math.max(Math.abs(rx), Math.abs(ry), Math.abs(rz)) < Math.PI / 10);
  }
});

test("a forward shard approaches the camera and restores the same pose on rewind", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const index = particles.findIndex(({ vz }) => vz > 1.8);
  const pose = { shatterProgress: 0, introAssemble: 1, idleTime: 0 };
  const initial = evaluateParticleTransform(particles, index, pose, {});
  const burst = evaluateParticleTransform(
    particles,
    index,
    { ...pose, shatterProgress: 0.4 },
    {},
  );
  assert.ok(burst.z > initial.z);
  assert.ok(burst.scale > initial.scale);
  assert.deepEqual(
    evaluateParticleTransform(particles, index, pose, {}),
    initial,
  );
  assert.notDeepEqual(
    evaluateParticleTransform(
      particles,
      index,
      { ...pose, introAssemble: 0 },
      {},
    ),
    initial,
  );
});

test("scroll releases shards in waves and fans them above and below the word", () => {
  const [sample] = shards.generateTextParticles(mask, 1);
  const shard = { ...sample, x: 0, y: 0, vx: 1, vy: 0, vz: 0 };
  const particles = [
    { ...shard, spread: 0.3, spin: 2.5, rz: Math.PI / 4 },
    { ...shard, spread: 1.4, spin: -2.5, rz: (3 * Math.PI) / 4 },
  ];
  const at = (progress) =>
    particles.map((_, i) =>
      evaluateParticleTransform(
        particles,
        i,
        {
          shatterProgress: progress,
          introAssemble: 1,
          idleTime: 0,
        },
        {},
      ),
    );
  const rest = at(0);
  const first = at(0.12);
  assert.ok(first[0].y > 0.5);
  assert.deepEqual(first[1], rest[1]);
  const mid = at(0.5);
  assert.ok(mid[1].y < -0.9);
  assert.ok(Math.abs(mid[0].x - mid[1].x) > 0.75);
  assert.deepEqual(at(0.12), first);
  assert.deepEqual(at(0), rest);
});

test("cover hover scatters nearby shards sideways without widening the hit area", () => {
  const [particle] = shards.generateTextParticles(mask, 1);
  const particles = [{ ...particle, size: 0.024 }];
  const state = { shatterProgress: 0, introAssemble: 1, idleTime: 0 };
  const rest = evaluateParticleTransform(particles, 0, state, {});
  const pointer = { x: rest.x - 0.018, y: rest.y, radius: 0.045, strength: 1 };
  const hovered = evaluateParticleTransform(
    particles,
    0,
    { ...state, pointer },
    {},
  );
  const spread = Math.hypot(hovered.x - rest.x, hovered.y - rest.y);
  assert.ok(hovered.x > rest.x);
  assert.ok(spread >= 0.16);
  assert.ok(Math.abs(hovered.y - rest.y) > 0.05);
  assert.ok(
    Math.hypot(hovered.x - pointer.x, hovered.y - pointer.y) >=
      1.4 * pointer.radius,
  );
  assert.notEqual(hovered.rx, rest.rx);
  const centered = evaluateParticleTransform(
    particles,
    0,
    { ...state, pointer: { ...pointer, x: rest.x } },
    {},
  );
  assert.equal(centered.x, rest.x);
  assert.equal(centered.y, rest.y);
  assert.deepEqual(
    evaluateParticleTransform(
      particles,
      0,
      { ...state, pointer: { ...pointer, x: rest.x + 0.11 } },
      {},
    ),
    rest,
  );
  assert.deepEqual(
    evaluateParticleTransform(
      particles,
      0,
      { ...state, pointer: { ...pointer, strength: 0 } },
      {},
    ),
    rest,
  );
});

test("burst hover preserves the core throw at depth", () => {
  const particles = [
    {
      x: 0.4,
      y: 0,
      z: 2,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      spin: 0,
      spread: 0.3,
      size: 0.024,
    },
  ];
  const motion = { shatterProgress: 0.45, introAssemble: 1, idleTime: 0 };
  const rest = evaluateParticleTransform(particles, 0, motion, {});
  const depth = 1 - rest.z / 7;
  const pointer = {
    x: rest.x / depth - 0.018,
    y: rest.y / depth,
    radius: 0.045,
    strength: 1,
    depthPerUnit: 1 / 7,
  };
  const hovered = evaluateParticleTransform(
    particles,
    0,
    { ...motion, pointer },
    {},
  );
  assert.ok(Math.hypot(hovered.x - rest.x, hovered.y - rest.y) / depth > 0.16);
  assert.ok(Math.abs(hovered.y - rest.y) / depth > 0.05);
  assert.equal(hovered.z, rest.z);
  assert.deepEqual(
    evaluateParticleTransform(
      particles,
      0,
      { ...motion, pointer: { ...pointer, x: rest.x / depth + 0.05 } },
      {},
    ),
    rest,
  );
  const wider = { ...pointer, radius: 0.065 };
  wider.x = rest.x / depth - 0.4 * wider.radius;
  const wideHover = evaluateParticleTransform(
    particles,
    0,
    { ...motion, pointer: wider },
    {},
  );
  assert.ok(
    Math.abs(
      Math.hypot(wideHover.x - rest.x, wideHover.y - rest.y) -
        Math.hypot(hovered.x - rest.x, hovered.y - rest.y),
    ) < 1e-9,
  );
});

test("burst widens hover without changing the original throw near the cursor", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const state = { shatterProgress: 0.3, introAssemble: 1, idleTime: 0, orbitRadius: 4 };
  const at = (extra) => evaluateParticleTransform(particles, 0, { ...state, ...extra }, {});
  const rest = at();
  const depthPerUnit = 0.25;
  const depth = 1 - rest.z * depthPerUnit;
  const radius = 0.045;
  const pointerAt = r => ({ x: rest.x / depth - r * radius, y: rest.y / depth, radius, strength: 1, depthPerUnit });
  const core = at({ pointer: pointerAt(0.4) });
  const fringe = at({ pointer: pointerAt(2.5) });
  const shift = pose => Math.hypot(pose.x - rest.x, pose.y - rest.y);
  assert.ok(shift(fringe) > 0 && shift(fringe) < shift(core));
  assert.equal(fringe.z, rest.z);
  assert.deepEqual(at({ pointer: pointerAt(5) }), rest);
  const expectedCore = 0.018 * depth * (8.5 + 24 + particles[0].spread * 18) * 0.36;
  assert.ok(Math.abs(shift(core) - expectedCore) < 1e-9);
});

test("cover hover stays inside a compact circle without changing the core throw", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const state = { shatterProgress: 0, introAssemble: 1, idleTime: 0, orbitRadius: 4 };
  const rest = evaluateParticleTransform(particles, 0, state, {});
  const at = px => evaluateParticleTransform(particles, 0, {
    ...state, pointer: { x: rest.x - px / 320, y: rest.y, radius: 9 / 320, strength: 1 },
  }, {});
  assert.deepEqual(at(28), rest);
  assert.ok(Math.hypot(at(18).x - rest.x, at(18).y - rest.y) * 320 >= 4);
  const core = at(4);
  const original = evaluateParticleTransform(particles, 0, {
    ...state, orbitRadius: 0, pointer: { x: rest.x - 4 / 320, y: rest.y, radius: 9 / 320, strength: 1 },
  }, {});
  assert.deepEqual(core, original);
});

test("burst hover shifts a group of nearby shards", () => {
  const [sample] = shards.generateTextParticles(mask, 1);
  const particles = Array.from({ length: 9 }, (_, i) => ({
    ...sample, x: 0.84 + (i % 3) * 0.035, y: (Math.floor(i / 3) - 1) * 0.035, z: 0,
  }));
  const motion = { shatterProgress: 0.08, introAssemble: 1, idleTime: 0, orbitRadius: 4 };
  const pointer = { x: 0.82, y: 0.012, radius: 14 / 320, strength: 1 };
  const moved = particles.filter((_, i) => {
    const rest = evaluateParticleTransform(particles, i, motion, {});
    const hovered = evaluateParticleTransform(particles, i, { ...motion, pointer }, {});
    return Math.hypot(hovered.x - rest.x, hovered.y - rest.y) * 320 >= 4;
  });
  assert.ok(moved.length >= 6, `${moved.length} shards moved during the burst`);
});

test("the burst spins shards independently as they travel toward the camera", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const at = (i, shatterProgress) => evaluateParticleTransform(
    particles, i, { shatterProgress, introAssemble: 1, idleTime: 0 }, {},
  );
  const start = at(0, 0);
  const spread = at(0, 0.5);
  assert.ok(spread.z - start.z > 1.8);
  assert.ok(Math.hypot(spread.x - start.x, spread.y - start.y) > 0.5);
  assert.ok(Math.abs(spread.rx - start.rx) > Math.PI / 2);
  const next = at(1, 0.5);
  assert.ok(next.z > at(1, 0).z, "background shards also advance toward the camera");
  assert.ok(Math.abs((spread.ry - start.ry) - (next.ry - at(1, 0).ry)) > 0.2);
});

test("shards roll left around a centered vertical axis and return behind the camera", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const state = { shatterProgress: 0.5, introAssemble: 1, idleTime: 0, orbitRadius: 4 };
  const at = (spreadTime, extra) => evaluateParticleTransform(particles, 0, { ...state, ...extra, spreadTime }, {});
  const start = at(0);
  const next = at(0.02);
  assert.ok(next.x < start.x);
  assert.equal(next.y, start.y);
  assert.ok(start.scale > 0 && start.z < 0);
  const back = at(7.5);
  assert.ok(Math.abs(back.z + start.z) < 1e-9, 'half a turn takes 7.5 seconds');
  assert.ok(back.z > shards.confettiCameraDepth(0.5, 8, 4), 'the return goes behind the camera');
  for (const t of [3.75, 7.5, 11.25, 15]) {
    const pose = at(t);
    assert.equal(pose.y, start.y);
    assert.ok(Math.abs(Math.hypot(pose.x, pose.y, pose.z) - 4) < 1e-9);
  }
  const end = at(15);
  assert.ok(Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z) < 1e-9);
  assert.equal(end.scale, start.scale);
  const pointer = { x: start.x - 0.02, y: start.y, radius: 0.065, strength: 1 };
  assert.deepEqual(at(0, { shatterProgress: 0.75, pointer }), start);
});

test("orbiting paper flips independently and repeats with the full turn", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const state = { shatterProgress: 0.5, introAssemble: 1, idleTime: 0, orbitRadius: 4 };
  const at = (i, spreadTime, shatterProgress = 0.5) => evaluateParticleTransform(particles, i, { ...state, spreadTime, shatterProgress }, {});
  const flips = [0, 1].map(i => at(i, 1).rx - at(i, 0).rx);
  assert.ok(flips.every(angle => Math.abs(angle) > 0.4));
  assert.ok(Math.abs(flips[0] - flips[1]) > 0.2);
  for (const i of [0, 1]) {
    const first = at(i, 0), loop = at(i, 15);
    const before = at(i, 0, 0.5 - 1e-6);
    const flutter = at(i, 0.4);
    assert.ok(Math.hypot(flutter.ry - first.ry, flutter.rz - first.rz) > 0.15);
    for (const axis of ['rx', 'ry', 'rz']) {
      assert.ok(Math.abs(Math.sin(loop[axis]) - Math.sin(first[axis])) < 1e-9);
      assert.ok(Math.abs(Math.cos(loop[axis]) - Math.cos(first[axis])) < 1e-9);
      assert.ok(Math.abs(before[axis] - first[axis]) < 1e-4);
    }
  }
});

test("the burst releases left to right before the orbit moves", () => {
  const [sample] = shards.generateTextParticles(mask, 1);
  const particles = [-1, 1].map(x => ({ ...sample, x, y: 0, spread: 0.6 }));
  const state = { shatterProgress: 0.16, introAssemble: 1, idleTime: 0, orbitRadius: 4 };
  const at = (index, extra) => evaluateParticleTransform(particles, index, { ...state, ...extra }, {});
  const left = at(0);
  const leftCover = at(0, { shatterProgress: 0 });
  const firstScroll = at(0, { shatterProgress: 0.002 });
  assert.ok(Math.hypot(firstScroll.x - leftCover.x, firstScroll.y - leftCover.y) > 0.007);
  assert.ok(Math.hypot(left.x - leftCover.x, left.y - leftCover.y) > 0.1);
  assert.deepEqual(at(1), at(1, { shatterProgress: 0 }));
  assert.deepEqual(at(0, { spreadTime: 0.5 }), left);
  assert.deepEqual(at(1, { spreadTime: 0.5 }), at(1));
  for (let i = 0; i < particles.length; i++) {
    const before = at(i, { shatterProgress: 0.49999, spreadTime: 1 });
    const full = at(i, { shatterProgress: 0.5, spreadTime: 0 });
    assert.ok(Math.hypot(full.x - before.x, full.y - before.y, full.z - before.z) < 0.001);
  }
});

test("at fixed partial scroll only released shards wander, in different directions", () => {
  const samples = shards.generateTextParticles(mask, 1);
  const particles = [-1, -1, 1].map((x, i) => ({ ...samples[i], x, y: 0 }));
  const at = (i, scatterTime, shatterProgress = 0.16) => evaluateParticleTransform(
    particles, i, { shatterProgress, scatterTime, introAssemble: 1, idleTime: 0, orbitRadius: 4 }, {},
  );
  const steps = [0, 1].map(i => {
    const a = at(i, 0.3), b = at(i, 0.8);
    const dx = b.x - a.x, dy = b.y - a.y;
    const distance = Math.hypot(dx, dy);
    assert.ok(distance > 0.02, 'released shard should travel visibly while scroll is held');
    return [dx / distance, dy / distance];
  });
  assert.ok(steps[0][0] * steps[1][0] + steps[0][1] * steps[1][1] < 0.95);
  assert.deepEqual(at(2, 0.3), at(2, 0.8));
  for (const progress of [0, shards.FULL_SPREAD_PROGRESS]) {
    assert.deepEqual(at(0, 0.3, progress), at(0, 0.8, progress));
  }
});

test("the tilted orbit fades smoothly back into the cover word", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const state = { introAssemble: 1, idleTime: 0, spreadTime: Math.PI / 2, orbitRadius: 4 };
  const at = (shatterProgress) => evaluateParticleTransform(particles, 0, { ...state, shatterProgress }, {});
  const rest = at(0);
  const almost = at(0.0001);
  assert.ok(Math.hypot(rest.x - almost.x, rest.y - almost.y, rest.z - almost.z) < 0.001);
  assert.deepEqual(rest, evaluateParticleTransform(particles, 0, { ...state, shatterProgress: 0, spreadTime: 0 }, {}));
});

test("the initial silhouette is round, then the view stays surrounded by leftward-moving confetti", () => {
  const word = shards.generateTextParticles({ data: new Uint8ClampedArray(80 * 24 * 4).fill(255), width: 80, height: 24 });
  const particles = shards.addOrbitConfetti(word);
  const slope = Math.tan(21 * Math.PI / 180);
  for (const [width, height] of [[1920, 1080], [390, 844], [2560, 720]]) {
    const scale = shards.computeTextScale({ viewportWidth: width, viewportHeight: height, fovDeg: 42, cameraZ: 7 });
    const depth = 7 / scale;
    const halfHeight = depth * slope;
    const halfWidth = halfHeight * width / height;
    const centerY = width < 768 ? -0.02 : -0.04;
    const orbitRadius = shards.computeOrbitRadius(depth, Math.hypot(halfWidth, halfHeight * (1 - 2 * centerY)) / depth);
    const orbitFrame = { left: -halfWidth, top: halfHeight * (1 + 2 * centerY), width: 2 * halfWidth, height: 2 * halfHeight, depth };
    const state = { introAssemble: 1, idleTime: 0, orbitRadius, orbitFrame, wordCount: word.length };
    const camera = progress => shards.confettiCameraDepth(progress, depth, orbitRadius);
    const project = (pose, cameraDepth) => {
      const distance = cameraDepth - pose.z;
      return [0.5 + pose.x / (2 * distance * slope * width / height), 0.5 + centerY - pose.y / (2 * distance * slope)];
    };
    const initial = particles.slice(word.length).map((_, i) => evaluateParticleTransform(particles, word.length + i, { ...state, shatterProgress: 0.42 }, {})).filter(pose => pose.scale > 0).map(pose => project(pose, camera(0.42)));
    const span = axis => Math.max(...initial.map(p => p[axis])) - Math.min(...initial.map(p => p[axis]));
    assert.ok(Math.abs(span(0) * width / (span(1) * height) - 1) < 0.02);
    for (let phase = 0; phase < 16; phase++) {
      const shatterProgress = 0.5 + phase * 0.02;
      const cameraDepth = camera(shatterProgress);
      const spreadTime = phase * 15 / 16;
      const motion = { ...state, shatterProgress, spreadTime };
      const cells = Array(12).fill(0);
      for (let i = word.length; i < particles.length; i++) {
        const pose = evaluateParticleTransform(particles, i, motion, {});
        if ((cameraDepth - pose.z) * scale <= 0.08 || !pose.scale) continue;
        const [x, y] = project(pose, cameraDepth);
        if (x < 0 || x >= 1 || y < 0 || y >= 1) continue;
        cells[Math.floor(y * 3) * 4 + Math.floor(x * 4)]++;
        const next = evaluateParticleTransform(particles, i, { ...motion, spreadTime: spreadTime + 1 / 240 }, {});
        assert.ok(project(next, cameraDepth)[0] < x, `${width}×${height}, phase ${phase}: confetti should flow left`);
      }
      assert.ok(cells.every(count => count >= 2), `${width}×${height}, phase ${phase}: empty area ${cells}`);
    }
  }
});

test("random supplemental paper stays legible and appears only near the full orbit", () => {
  const data = new Uint8ClampedArray(80 * 24 * 4).fill(255);
  const word = shards.generateTextParticles({ data, width: 80, height: 24 });
  const particles = shards.addOrbitConfetti(word);
  assert.equal(particles.length - word.length, 5700);
  assert.deepEqual(particles.slice(0, word.length), word);
  const cameraDepth = 7 / shards.computeTextScale({ viewportWidth: 1780, viewportHeight: 914, fovDeg: 42, cameraZ: 7 });
  const halfHeight = cameraDepth * Math.tan(21 * Math.PI / 180);
  const halfWidth = halfHeight * 1780 / 914;
  const centerY = -0.08 * halfHeight;
  const orbitFrame = { left: -halfWidth, top: centerY + halfHeight, width: 2 * halfWidth, height: 2 * halfHeight, depth: cameraDepth };
  const orbitRadius = shards.computeOrbitRadius(cameraDepth, Math.hypot(halfWidth, halfHeight - centerY) / cameraDepth);
  const state = { introAssemble: 1, idleTime: 0, orbitFrame, orbitRadius, wordCount: word.length };
  const visible = [];
  for (const spreadTime of [0, 3.75, 7.5, 11.25]) {
    let count = 0, specks = 0;
    for (let i = word.length; i < particles.length; i++) {
      const tile = evaluateParticleTransform(particles, i, { ...state, spreadTime, shatterProgress: 0.5 }, {});
      if (!tile.scale) continue;
      const depth = (shards.confettiCameraDepth(0.5, cameraDepth, orbitRadius) - tile.z) / cameraDepth;
      if (depth <= 0.08 / 7) continue;
      const x = 0.5 + tile.x / (2 * halfWidth * depth);
      const y = 0.5 - (tile.y / depth - centerY) / (2 * halfHeight);
      if (x <= 0.19 || x >= 0.81 || y <= 0.19 || y >= 0.81) continue;
      const side = tile.scale * 914 / (2 * halfHeight * depth);
      const area = side * side * particles[i].aspect * Math.abs(Math.cos(tile.rx) * Math.cos(tile.ry));
      if (area >= 8) count++;
      else specks++;
    }
    assert.ok(specks < count * 0.15, `too many specks: ${specks} vs ${count} pieces`);
    visible.push(count);
  }
  assert.ok(Math.min(...visible) >= 315, `too few readable paper pieces: ${visible}`);
  const firstVisible = particles.findIndex((_, index) => index >= word.length && evaluateParticleTransform(particles, index, { ...state, shatterProgress: 0.5 }, {}).scale > 0);
  assert.ok(firstVisible >= word.length);
  const at = (shatterProgress) => evaluateParticleTransform(particles, firstVisible, { ...state, shatterProgress }, {});
  assert.equal(at(0).scale, 0);
  assert.equal(at(0.28).scale, 0);
  assert.ok(at(0.4).scale > 0 && at(0.4).scale < at(0.5).scale);
});

test("a formed silhouette holds for 300 ms before smoothly entering the sphere", () => {
  const at = elapsed => shards.confettiEntryFrame(0.51, elapsed);
  assert.equal(shards.confettiEntryFrame(0.3, 2000), 0.3);
  assert.equal(at(0), 0.42);
  assert.equal(at(299), 0.42);
  assert.equal(at(300), 0.42);
  const camera = elapsed => shards.confettiCameraDepth(at(elapsed), 8, 4);
  assert.equal(camera(300), 8);
  assert.ok(camera(301) < 8 && 8 - camera(301) < 0.001);
  assert.ok(camera(550) < 8 && camera(550) > camera(800));
  assert.ok(camera(800) < 4);
  assert.equal(camera(800), camera(3000));
});

test("the camera enters the formed sphere without pulling back at the orbit handoff", () => {
  const outsideDepth = 8;
  const radius = 4;
  const camera = progress => shards.confettiCameraDepth(progress, outsideDepth, radius);
  assert.equal(camera(0), outsideDepth);
  assert.equal(camera(0.42), outsideDepth);
  assert.ok(camera(0.44) < camera(0.42));
  assert.ok(camera(0.48) < camera(0.44));
  const settled = camera(0.5);
  assert.ok(settled < radius && settled > 0);
  assert.ok(Math.abs(camera(0.5 - 1e-6) - settled) < 1e-6);
  for (const progress of [0.6, 0.7, 0.81, 1]) assert.equal(camera(progress), settled);
});

test("confetti uses only the three assigned greens, including the primary olive", () => {
  assert.deepEqual(
    new Set(shards.SHARD_PALETTE),
    new Set(["#687447", "#9CA988", "#39452B"]),
  );
});

test("restored scroll and reduced motion skip the startup assembly", () => {
  assert.equal(
    shouldSkipIntroAssembly({ scrollY: 0, reducedMotion: false }),
    false,
  );
  assert.equal(
    shouldSkipIntroAssembly({ scrollY: 8, reducedMotion: false }),
    true,
  );
  assert.equal(
    shouldSkipIntroAssembly({ scrollY: 0, reducedMotion: true }),
    true,
  );
});

test("camera fit caps desktop width and keeps the word inside mobile gutters", () => {
  const camera = { fovDeg: 42, cameraZ: 7 };
  for (const [viewportWidth, viewportHeight, expected] of [
    [1280, 800, 640],
    [320, 844, 272],
  ]) {
    const scale = shards.computeTextScale({
      viewportWidth,
      viewportHeight,
      ...camera,
    });
    const projectedWidth =
      (scale * viewportHeight) / (7 * Math.tan((21 * Math.PI) / 180));
    assert.ok(Math.abs(projectedWidth - expected) < 0.01);
  }
  assert.equal(
    shards.computeTextScale({ viewportWidth: 0, viewportHeight: 0, ...camera }),
    0,
  );
});

test("on the first visit every shard starts below the word and rises into place", () => {
  const particles = shards.generateTextParticles(mask, 1);
  const pose = { shatterProgress: 0, introAssemble: 1, idleTime: 0 };
  particles.forEach((_, i) => {
    const home = evaluateParticleTransform(particles, i, pose, {});
    const start = evaluateParticleTransform(particles, i, { ...pose, introAssemble: 0 }, {});
    const half = evaluateParticleTransform(particles, i, { ...pose, introAssemble: 0.5 }, {});
    assert.ok(start.y < home.y - 1.5, `shard ${i} starts low`);
    assert.ok(start.y < half.y && half.y < home.y + 1e-9, `shard ${i} rises`);
  });
});
