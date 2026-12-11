export const PARTICLE_WORD = "ballR";
export const FULL_SPREAD_PROGRESS = 0.5;
const BURST_CHAOS_PERCENT = 100;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const ORBIT_TILT = 27.81 * Math.PI / 180;
export const SHARD_PALETTE = ["#687447", "#9CA988", "#39452B"];
export const shouldSkipIntroAssembly = ({ scrollY, reducedMotion }) =>
  reducedMotion || scrollY >= 8;

export function generateTextParticles({ data, width, height }, step) {
  const smoothSpacing = step === undefined;
  if (smoothSpacing) step = 6.25;
  if (!Number.isFinite(step) || step < 1) return [];
  const isInk = (x, y) => x >= 0 && y >= 0 && x < width && y < height &&
    data[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] >= 160;
  const points = [];
  let left = width,
    right = 0,
    top = height,
    bottom = 0;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (!isInk(x, y)) continue;
      points.push([x, y]);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (smoothSpacing) {
    // Nudge edge pieces toward ink without clipping their paper shape.
    for (const point of points) {
      const [x, y] = point;
      const nx = x === left || x === right ? x : x + 1.25 * (Number(isInk(x + 3, y)) - Number(isInk(x - 3, y)));
      const ny = y + 1.25 * (Number(isInk(x, y + 3)) - Number(isInk(x, y - 3)));
      if (isInk(nx, ny)) [point[0], point[1]] = [nx, ny];
    }
    const move = (point, dx, dy) => {
      const [x, y] = point;
      const nx = Math.min(right, Math.max(left, x + dx));
      const ny = y + dy;
      // Leave room on the side the piece moves toward, including at letter holes.
      const mx = x !== left && x !== right && isInk(nx + Math.sign(dx) * 2, y) ? nx : x;
      const my = isInk(x, ny + Math.sign(dy) * 2) ? ny : y;
      if (isInk(mx, my)) [point[0], point[1]] = [mx, my];
    };
    // ponytail: bounded pairwise passes for a single word; bucket neighbors for large masks.
    const gap = step * 0.9;
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j];
          const dx = a[0] - b[0], dy = a[1] - b[1];
          const distanceSquared = dx * dx + dy * dy;
          if (!distanceSquared || distanceSquared >= gap * gap) continue;
          const push = (gap / Math.sqrt(distanceSquared) - 1) / 2;
          move(a, dx * push, dy * push);
          move(b, -dx * push, -dy * push);
        }
      }
    }
  }
  const scale = 2 / Math.max(right - left, step);
  let seed = 29;
  const random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  return points.map(([px, py], i) => {
    const x = (px - (left + right) / 2) * scale;
    const y = ((top + bottom) / 2 - py) * scale;
    const speed = 1.5 + 2.4 * random();
    return {
      x,
      y,
      z: (random() - 0.5) * 0.075,
      vx: (x + (random() - 0.5) * 0.7) * speed,
      vy: (y * 1.8 + (random() - 0.5) * 1.1) * speed,
      vz: i % 6 === 0 ? 3.6 + 0.4 * random() : 0.65 + 1.7 * random(),
      spread: 0.3 + 1.2 * random(),
      rx: (random() - 0.5) * 0.18,
      ry: (random() - 0.5) * 0.18,
      rz: random() * Math.PI,
      spin: (random() - 0.5) * 7,
      size: Math.min(step, 5) * scale * (0.92 + 0.38 * random()),
      aspect: 0.75 + random() * 0.5,
      color: [0, 0, 0, 1, 2][Math.floor(random() * 5)],
    };
  });
}

// Keep the assembled word; fill the orbit with seeded, irregular paper pieces.
export function addOrbitConfetti(word) {
  if (!word.length) return word;
  let seed = 8677;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  return word.concat(Array.from({ length: 5700 }, (_, i) => ({
    ...word[i % word.length],
    orbitZ: 2 * random() - 1,
    azimuth: 2 * Math.PI * random(),
    size: 0.010 + random() * 0.008,
    aspect: 0.78 + 0.62 * random(),
    spin: 7 * random() - 3.5,
    rz: 2 * Math.PI * random(),
  })));
}

export const SILHOUETTE_PROGRESS = 0.42;
const CAMERA_ENTRY_END = FULL_SPREAD_PROGRESS;
const smoothRange = (value, start, end) => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
};

export function orbitConfettiFade(shatterProgress) {
  return smoothRange(shatterProgress, 0.3, FULL_SPREAD_PROGRESS);
}

export function confettiEntryFrame(shatterProgress, elapsedMs) {
  if (shatterProgress < SILHOUETTE_PROGRESS) return shatterProgress;
  const entry = Math.max(0, Math.min(1, (elapsedMs - 300) / 500));
  return SILHOUETTE_PROGRESS + (FULL_SPREAD_PROGRESS - SILHOUETTE_PROGRESS) * entry;
}

export function confettiCameraDepth(shatterProgress, outsideDepth, orbitRadius) {
  const entry = smoothRange(shatterProgress, SILHOUETTE_PROGRESS, CAMERA_ENTRY_END);
  return outsideDepth * (1 - entry) + orbitRadius * 0.55 * entry;
}

export function evaluateParticleTransform(
  particles,
  index,
  { shatterProgress, introAssemble, idleTime, pointer, scatterTime, spreadTime = 0, orbitRadius = 0, orbitFrame, wordCount = particles.length },
  out,
) {
  const orbitOnly = index >= wordCount;
  const p = particles[index];
  const fullSpread = shatterProgress >= FULL_SPREAD_PROGRESS;
  // Sweep from lower left to upper right, following the loader's (1092, -576) screen vector.
  const along = p.x + p.y * Math.tan(ORBIT_TILT);
  const stagger = orbitRadius > 0 ? 0.25 * Math.min(1, Math.max(0, (along + 1) / 2)) : 0;
  const spread = Math.min(1, Math.max(0, (shatterProgress - stagger) / (FULL_SPREAD_PROGRESS - stagger)));
  const delay = (p.spread - 0.3) * 0.18;
  // The sweep already staggers release; scale the extra delay so it can't stall the first motion.
  const burst = Math.max(0, (spread * FULL_SPREAD_PROGRESS - delay * (orbitRadius > 0 ? spread : 1)) / (1 - delay));
  const launch = burst * (1.72 - 0.72 * burst);
  const fan = 4 * burst * (1 - burst);
  const chaos = (BURST_CHAOS_PERCENT / 100) * fan;
  const angle = p.rz + 4 * p.spin * burst;
  const swirl = 1.15 * chaos;
  const travel = launch * (1 - 0.46 * chaos);
  const tumble = p.spin * (launch + 0.45 * fan + 1.25 * chaos);
  const gather = (1 - introAssemble) * p.spread;
  // First visit: shards rise from below the screen, each at its own pace.
  const rise = (1 - introAssemble) ** 2 * (2.2 + p.spread);
  const wobble = Math.sin(idleTime * 0.9 + p.spin) * 0.06;
  out.x =
    p.x * (1 + gather) +
    p.vx * travel * (1 - 0.22 * fan) +
    Math.cos(angle) * swirl;
  out.y =
    p.y * (1 + gather) +
    p.vy * travel +
    p.spin * 0.19 * fan +
    Math.sin(angle) * swirl -
    rise;
  out.z = p.z * (1 + gather) + p.vz * launch;
  const eased = spread * spread * (3 - 2 * spread);
  let orbitVisibility = 1;
  const orbitAngle = fullSpread ? spreadTime * (2 * Math.PI / 15) : 0;
  const entry = orbitRadius > 0 ? smoothRange(shatterProgress, SILHOUETTE_PROGRESS, CAMERA_ENTRY_END) : 0;
  if (spread > 0 && orbitRadius > 0) {
    const z = orbitOnly ? p.orbitZ : 1 - 2 * (index + 0.5) / wordCount;
    const ring = Math.sqrt(1 - z * z);
    const azimuth = orbitOnly ? p.azimuth : index * GOLDEN_ANGLE;
    const x = ring * Math.cos(azimuth);
    const y = ring * Math.sin(azimuth);
    const cos = Math.cos(orbitAngle);
    const sin = -Math.sin(orbitAngle);
    const forward = x * cos + z * sin;
    const facing = z * cos - x * sin;
    let targetX = forward * orbitRadius;
    let targetY = y * orbitRadius;
    let targetZ = -facing * orbitRadius;
    if (orbitFrame && entry < 1) {
      const { left, top, width, height, depth } = orbitFrame;
      const radius = 0.46 * Math.min(width, height);
      const outerZ = facing * Math.min(orbitRadius, depth * 0.32);
      const perspective = 1 - outerZ / depth;
      targetX += ((left + width / 2 + forward * radius) * perspective - targetX) * (1 - entry);
      targetY += ((top - height / 2 + y * radius) * perspective - targetY) * (1 - entry);
      targetZ += (outerZ - targetZ) * (1 - entry);
    }
    const blend = orbitOnly ? 1 : eased;
    out.x += (targetX - out.x) * blend;
    out.y += (targetY - out.y) * blend;
    out.z += (targetZ - out.z) * blend;
    const front = Math.min(1, Math.max(0, facing * 6));
    orbitVisibility = 1 - blend * (1 - 0.78 * (entry + (1 - entry) * front * front * (3 - 2 * front)));
  }
  if (!orbitOnly && scatterTime !== undefined && spread > 0 && !fullSpread) {
    // Seed each path from the shard; fade it out before the shared orbit takes over.
    const drift = 0.36 * 4 * eased * (1 - eased);
    const t = scatterTime * (1 + p.spread);
    out.x += drift * Math.sin(t + p.spin);
    out.y += drift * Math.sin(t * 1.31 + p.rz * 2);
    out.z += drift * 0.35 * Math.cos(t * 0.83 + p.spin + p.rz);
  }
  let tilt = 0;
  const depth =
    shatterProgress && pointer?.depthPerUnit
      ? 1 - out.z * pointer.depthPerUnit
      : 1;
  if (!entry && !orbitOnly && !fullSpread && pointer?.strength && depth > 0.02) {
    const dx = out.x - pointer.x * depth;
    const dy = out.y - pointer.y * depth;
    const reach = pointer.radius * depth;
    const hoverReach = shatterProgress > 0 ? 5 : 3;
    const limit = reach * (orbitRadius > 0 ? hoverReach : 1);
    const distanceSq = dx * dx + dy * dy;
    if (distanceSq < limit * limit) {
      const radius = Math.sqrt(distanceSq) / reach;
      // Keep the core throw, but give neighbors a softer push even before they detach.
      const fringe = (radius - 1) / (hoverReach - 1);
      const weight = radius < 1 ? (1 - radius) ** 2 : (0.026 + 0.039 * eased) * (4 * fringe * (1 - fringe)) ** 2;
      const ripple = pointer.strength * weight *
        (orbitRadius > 0 ? Math.min(1, (FULL_SPREAD_PROGRESS - shatterProgress) * 20) : 1);
      // A small hit area launches shards beyond its edge without widening the trigger.
      const kick = BURST_CHAOS_PERCENT / 100;
      const push =
        (8.5 + (24 + p.spread * 18) * kick) *
        ripple *
        Math.min(1, 0.045 / pointer.radius);
      const turn = (p.rz - Math.PI / 2) * kick;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      out.x += (dx * cos - dy * sin) * push;
      out.y += (dy * cos + dx * sin) * push;
      tilt = p.spin * (0.48 + kick) * ripple;
    }
  }
  // Paper tumbles on multiple axes, while every angle rejoins at the orbit seam.
  const flip = orbitAngle * (p.spin < 0 ? -1 : 1) * (Math.abs(p.spin) > 1.75 ? 2 : 1);
  const flutter = orbitAngle ? 0.85 * (Math.sin(orbitAngle * 3 + p.rz) - Math.sin(p.rz)) : 0;
  if (orbitOnly) {
    // Let the small paper rock without turning its face into a speck.
    out.rx = 0.54 * Math.sin(orbitAngle * (p.spin < 0 ? 3 : 2) + p.rz);
    out.ry = 0.57 * Math.sin(orbitAngle * 3 - p.rz);
    out.rz = p.rz + flip + 0.45 * flutter;
  } else {
    out.rx = p.rx + tumble + wobble + tilt + flip;
    out.ry = p.ry - tumble * 0.65 + wobble - tilt + flutter;
    out.rz = (p.rz - Math.PI / 2) * 0.16 + tumble + gather + 0.45 * flutter;
  }
  out.scale =
    p.size *
    (0.55 + 0.45 * introAssemble) *
    (1 + 0.65 * launch + p.spread * 0.24 * fan) * orbitVisibility * (orbitOnly ? orbitConfettiFade(shatterProgress) : 1);
  return out;
}

export function computeOrbitRadius(cameraDepth, cornerSlope) {
  // Size the sphere so its projected silhouette reaches the outermost corner.
  return cameraDepth * cornerSlope / Math.hypot(1, cornerSlope);
}

export function computeTextScale({
  viewportWidth,
  viewportHeight,
  fovDeg,
  cameraZ,
}) {
  if (viewportWidth <= 0 || viewportHeight <= 0) return 0;
  const width = Math.min(640, viewportWidth * 0.85, viewportHeight * 0.83);
  return (
    (cameraZ * Math.tan((fovDeg * Math.PI) / 360) * width) / viewportHeight
  );
}
