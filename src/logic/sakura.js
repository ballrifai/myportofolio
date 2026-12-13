// Sakura tree as 3D points drawn on a character grid. No DOM, so node can test it.
export const KIND = { bark: 0, blossom: 1, ground: 2, sprout: 3 };
const TILT = 0.25; // how far we look down on the tree
const EYE = 600; // perspective distance
const BLOOM = 0.24; // share of the growth a clump of blossom takes to open

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

// Units: trunk foot at (0, 0, 0), y up, crown top near y = 190.
// Crown lumps: [x, y, z, radius x, radius y]. The gaps between them let the limbs show.
const LUMPS = [
  [-30, 164, 0, 44, 27], [-58, 144, 22, 46, 30], [-18, 138, -22, 34, 28], [-82, 118, 12, 44, 26], [-104, 99, 0, 30, 17],
  [-62, 114, 40, 30, 20], [44, 138, -16, 36, 28], [72, 126, 10, 36, 30], [42, 110, 38, 26, 18], [92, 97, -6, 27, 24],
  [58, 102, -36, 30, 20], [15, 154, -10, 14, 10], [80, 74, 8, 20, 13], [-40, 130, -52, 38, 26], [36, 130, -48, 38, 26],
];

// Small clumps in front of the upper limbs, so their tips go into the blossom: [x, y, z, radius].
const COVERS = [[-36, 112, 26, 13], [34, 116, 20, 14], [-8, 132, 14, 12], [58, 98, -4, 10]];

// Trunk, limbs and roots: [from, to, radius at start, radius at end, points].
const LIMBS = [
  [[1, 3, 0], [0, 62, 0], 10, 7, 2600],
  [[0, 58, 0], [-40, 102, 12], 4.5, 2, 900], [[0, 60, 0], [44, 108, -10], 4.5, 2, 900], [[-2, 62, 0], [-10, 130, -8], 3, 1, 700],
  [[-28, 88, 8], [-78, 100, 22], 2, 0.8, 450], [[30, 92, -6], [82, 98, -24], 2, 0.8, 450],
  [[-40, 102, 12], [-52, 140, 26], 1.6, 0.6, 350], [[44, 108, -10], [60, 138, -26], 1.6, 0.6, 350],
  [[0, 12, 0], [-22, 1, 12], 5, 2, 220], [[2, 12, 0], [24, 1, -10], 5, 2, 220],
];

export function buildSakura() {
  const random = seeded(5);
  const points = [];
  // `from` is where a point grows out of: the middle of its blossom clump, or the core of its limb.
  // `along` is how far up the wood a bark point is, measured from the ground.
  const add = (x, y, z, kind, tone, from, along = 0) => points.push([x, y, z, kind, tone, ...(from ?? [x, y, z]), along]);
  const direction = () => {
    const a = random() * Math.PI * 2;
    const dy = random() * 2 - 1;
    const flat = Math.sqrt(1 - dy * dy);
    return [flat * Math.cos(a), dy, flat * Math.sin(a)];
  };

  for (const [from, to, w0, w1, n] of LIMBS) {
    const bow = 5 * Math.sign(to[0] - from[0]);
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    for (let i = 0; i < n; i++) {
      const t = random();
      const angle = random() * Math.PI * 2;
      const r = Math.sqrt(random()) * (w0 + (w1 - w0) * t);
      const y = from[1] + (to[1] - from[1]) * t;
      // Lit from one side, fading as it climbs into the crown.
      const shade = 1 - Math.min(0.6, Math.max(0, (y - 62) / 80));
      const coreX = from[0] + (to[0] - from[0]) * t + Math.sin(t * Math.PI) * bow;
      const coreZ = from[2] + (to[2] - from[2]) * t;
      add(coreX + Math.cos(angle) * r, y, coreZ + Math.sin(angle) * r, KIND.bark, (0.45 + Math.cos(angle) * 0.45) * shade, [coreX, y, coreZ], from[1] + t * length);
    }
  }

  // One blossom clump: bright on top, dark and ragged underneath.
  const puff = (x, y, z, radius) => {
    const lift = (y - 125) / 350 + (random() - 0.5) * 0.24;
    for (let i = 0; i < radius * radius * 3.6; i++) {
      const [dx, dy, dz] = direction();
      if (dy < -0.55 && random() < 0.6) continue;
      const r = (0.75 + 0.25 * random()) * (random() < 0.06 ? 1.3 : 1);
      add(
        x + dx * r * radius,
        y + dy * r * radius * 0.7,
        z + dz * r * radius,
        KIND.blossom,
        0.4 + dy * 0.58 - dx * 0.14 + lift + (random() - 0.5) * 0.18,
        [x, y, z],
      );
    }
  };

  for (const [x, y, z, rx, ry] of LUMPS) {
    // Clumps spread evenly over the lump, their outer edges on its outline.
    const clumps = Math.round((rx * ry) / 130) + 3;
    for (let i = 0; i < clumps; i++) {
      const radius = Math.min(ry * 0.8, 9 + random() * 7);
      const dy = 1 - (2 * (i + 0.5)) / clumps;
      const a = i * 2.4 + x;
      const flat = Math.sqrt(1 - dy * dy);
      puff(
        x + (rx - radius) * flat * Math.cos(a),
        y + (ry - radius * 0.7) * dy,
        z + (rx * 0.85 - radius) * flat * Math.sin(a),
        radius,
      );
    }
    // Sparse, shadowed centres leave negative space between lit clumps.
    for (let i = 0; i < rx * ry * 0.18; i++) {
      const [dx, dy, dz] = direction();
      const r = Math.cbrt(random()) * 0.7;
      add(x + dx * r * rx, y + dy * r * ry, z + dz * r * rx * 0.85, KIND.blossom, 0.04 + random() * 0.14, [x, y, z]);
    }
  }

  for (const [x, y, z, radius] of COVERS) puff(x, y, z, radius);

  // Carpet: thick at the foot, thin and broken towards a ragged rim.
  for (let i = 0; i < 9000; i++) {
    const a = random() * Math.PI * 2;
    const d = random() ** 0.75;
    const rim = 112 * (1 + 0.12 * Math.sin(a * 5 + 1) + 0.08 * Math.sin(a * 11));
    if (random() < 1.1 - d * d) {
      add(Math.cos(a) * d * rim, random() * 2, Math.sin(a) * d * rim, KIND.ground, 0.9 - d * 0.75 + (random() - 0.5) * 0.4);
    }
  }
  // Loose petals blown to the right.
  for (let i = 0; i < 260; i++) {
    const out = random();
    add(70 + out * 62, random() * 2, (random() - 0.5) * 70, KIND.ground, 0.55 - out * 0.35);
  }
  // Drift that only gathers on a long visit, spreading out wider than the cards.
  const drift = points.length;
  for (let i = 0; i < 1400; i++) {
    const a = random() * Math.PI * 2;
    const d = 88 + random() * 47;
    add(Math.cos(a) * d, random() * 2, Math.sin(a) * d, KIND.ground, 0.45 + random() * 0.4);
  }

  // When each point appears as the tree grows, 0 to 1: the trunk rises out of the sprout, the
  // blossom opens, and only the finished tree has fallen petals under it.
  const born = Float32Array.from(points, ([x, y, z, kind, , fromX, fromY, fromZ, along], i) => {
    if (kind === KIND.ground) return 0.78 + Math.min(1, Math.hypot(x, z) / 190) * 0.1 + ((i * 0.618) % 1) * 0.12;
    // Wood climbs the trunk and runs out along each limb to its tip.
    if (kind === KIND.bark) return 0.2 + Math.min(1, along / 170) * 0.3;
    const scatter = (i * 0.618) % 1;
    // Once the limbs are out, whole clumps open one after another from the middle of the crown.
    return 0.48 + Math.min(1, Math.hypot(fromX, fromY - 100, fromZ) / 140) * 0.28 + scatter * 0.04;
  });

  // How long a visit it takes, 0 to 1, before each fallen petal is there.
  const lands = Float32Array.from(points, ([, , , kind], i) => {
    if (kind !== KIND.ground) return 0;
    const scatter = (i * 0.7548) % 1;
    return i < drift ? scatter * 0.8 : 0.25 + scatter * 0.75;
  });

  const column = (n, Type = Float32Array) => Type.from(points, (p) => p[n]);
  return { count: points.length, x: column(0), y: column(1), z: column(2), kind: column(3, Uint8Array), tone: column(4), fromX: column(5), fromY: column(6), fromZ: column(7), born, lands };
}

// Where the foot of the trunk goes and how big a unit is, for a canvas of this size.
export function fitView(width, height, pixelRatio = 1) {
  if (width >= 1024 * pixelRatio && width >= height) {
    // Leave room for the deck and let only the outer petals slip behind it.
    const groundY = Math.min(height * 0.75, height - 272 * pixelRatio);
    const sky = Math.max(66 * pixelRatio, height * 0.09);
    return { cx: width / 2, groundY, scale: Math.min(width * 0.003, (groundY - sky) / 196) };
  }
  // Reserve space for the heading above and the swipeable cards below.
  const groundY = Math.min(height * 0.62, height - 260 * pixelRatio);
  const scale = Math.min(width * 0.003, (groundY - 170 * pixelRatio) / 196);
  return { cx: width / 2, groundY, scale: Math.max(0.1, scale) };
}

// Turns a point around the trunk, then to the screen: [x, y, depth] (larger depth = nearer).
export function project(x, y, z, { angle, cx, groundY, scale, tilt = TILT }) {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const depth = z * cos - x * sin;
  const near = EYE / (EYE - depth);
  return [cx + (x * cos + z * sin) * near * scale, groundY - (y - depth * tilt) * near * scale, depth];
}

const smooth = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// The view while the tree grows: it starts small and standing higher, clear of the cards,
// and settles to the ground as it gets big.
export function grownView(view, grow = 1) {
  if (grow >= 1) return view;
  const eased = smooth(0.25, 1, grow);
  return { ...view, scale: view.scale * (0.16 + 0.84 * eased), groundY: view.groundY * (0.76 + 0.24 * eased) };
}

// The shoot everything starts from: a bent stem that opens two leaves.
export function sprout(grow) {
  const points = [];
  const tall = 4 + 32 * smooth(0, 0.2, grow);
  // The stem straightens as it matures, so it lines up with the young trunk behind it,
  // and turns to wood from the bottom up before the trunk takes over.
  const bend = (t) => Math.sin(t * 2.4) * 3 * (1 - smooth(0.25, 0.4, grow));
  const wood = smooth(0.28, 0.44, grow);
  const kinds = [];
  for (let i = 0; i < 160; i++) {
    const t = i / 159;
    const side = ((i % 5) - 2) * 0.5;
    const woody = t < wood * 1.1 - 0.05;
    kinds.push(woody ? KIND.bark : KIND.sprout);
    points.push([bend(t) + side, t * tall, 0, woody ? 0.45 + side * 0.2 : 0.35 + side * 0.15 + t * 0.25]);
  }
  // The leaves fold away as the young trunk takes over, so the shoot does not just vanish.
  const open = smooth(0.05, 0.22, grow) * (1 - smooth(0.3, 0.45, grow));
  for (const way of [-1, 1]) {
    const tilt = way * (1.35 - 0.8 * open); // folded up at first, then spread
    for (let i = 0; i < 220 && open > 0; i++) {
      const out = Math.sqrt((i * 0.618) % 1);
      const around = i * 2.4;
      const along = 11 * open * (1 + out * Math.cos(around));
      const across = 5.5 * open * out * Math.sin(around);
      const lean = Math.cos(tilt) * way;
      const rise = Math.abs(Math.sin(tilt));
      points.push([
        bend(1) + lean * along - way * rise * across,
        tall + rise * along + Math.abs(Math.cos(tilt)) * across,
        0,
        0.55 + (across / 5.5) * 0.35 - Math.abs(across) * 0.01,
      ]);
      kinds.push(KIND.sprout);
    }
  }
  const column = (n) => Float32Array.from(points, (p) => p[n]);
  return { count: points.length, x: column(0), y: column(1), z: column(2), kind: Uint8Array.from(kinds), tone: column(3) };
}

// Z-buffer on the character grid: which point is visible in each cell (-1 = none).
export function rasterize(tree, view, cell, cols, rows, buffer) {
  const winner = buffer?.winner ?? new Int32Array(cols * rows);
  const depths = buffer?.depths ?? new Float32Array(cols * rows);
  winner.fill(-1);
  depths.fill(-Infinity);
  const grow = view.grow ?? 1;
  const at = grownView(view, grow);
  const pile = view.pile ?? 1; // how much of the fallen carpet has landed, 0 to 1
  for (let i = 0; i < tree.count; i++) {
    if (grow < 1 && tree.born[i] > grow) continue;
    if (pile < 1 && tree.lands?.[i] > pile) continue;
    let px = tree.x[i];
    let py = tree.y[i];
    let pz = tree.z[i];
    if (grow < 1 && tree.kind[i] === KIND.bark) {
      // Young wood is thin, as thin as the sprout it takes over from, and thickens with age.
      const thick = 0.12 + 0.88 * smooth(0.4, 0.85, grow);
      px = tree.fromX[i] + (px - tree.fromX[i]) * thick;
      pz = tree.fromZ[i] + (pz - tree.fromZ[i]) * thick;
    } else if (grow < 1 && tree.kind[i] === KIND.blossom) {
      const open = smooth(tree.born[i], tree.born[i] + BLOOM, grow);
      px = tree.fromX[i] + (px - tree.fromX[i]) * open;
      py = tree.fromY[i] + (py - tree.fromY[i]) * open;
      pz = tree.fromZ[i] + (pz - tree.fromZ[i]) * open;
    }
    const [x, y, depth] = project(px, py, pz, at);
    const col = Math.floor(x / cell);
    const row = Math.floor(y / cell);
    if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
    const k = row * cols + col;
    if (depth > depths[k]) {
      depths[k] = depth;
      winner[k] = i;
    }
  }
  return { winner, depths };
}
