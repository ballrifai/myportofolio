// The stick figure's pose, in its 60 x 100 drawing, facing right.
export const THIGH = 20;
export const SHIN = 20;
export const GROUND = 96;
const STEP = 11; // how far a foot reaches ahead of and behind the hip

// Where the knee goes so that a leg of fixed bones joins hip and foot. It bends forward.
function knee(hip, foot) {
  const dx = foot[0] - hip[0];
  const dy = foot[1] - hip[1];
  const reach = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.01);
  const angle = Math.atan2(dy, dx) - Math.acos((THIGH ** 2 + reach ** 2 - SHIN ** 2) / (2 * THIGH * reach));
  return [hip[0] + THIGH * Math.cos(angle), hip[1] + THIGH * Math.sin(angle)];
}

// Half the cycle on the ground sliding back, half in the air swinging forward.
function footAt(t, amount, rest) {
  const swing = t >= 0.5;
  const u = (t % 0.5) * 2;
  const x = swing ? -STEP * Math.cos(Math.PI * u) : STEP * (1 - 2 * u);
  const lift = swing ? 8 * Math.sin(Math.PI * u) : 0;
  return [30 + amount * x + (1 - amount) * rest, GROUND - amount * lift];
}

// An arm from the shoulder; `swing` is its angle from hanging straight, forward positive.
function arm(shoulder, swing, bend) {
  const elbow = [shoulder[0] + 14 * Math.sin(swing), shoulder[1] + 14 * Math.cos(swing)];
  return [shoulder, elbow, [elbow[0] + 13 * Math.sin(swing + bend), elbow[1] + 13 * Math.cos(swing + bend)]];
}

// `phase` counts strides (1 = left and right), `amount` goes from 0 standing to 1 in full stride.
export function pose(phase, amount) {
  const t = ((phase % 1) + 1) % 1;
  // The hips rise as one leg passes under them.
  const hip = [30, GROUND - 38.6 + amount * 1.2 * Math.cos(4 * Math.PI * t)];
  const shoulder = [30 + 3 * amount, hip[1] - 24];
  const swing = 0.6 * amount * Math.cos(2 * Math.PI * t);
  const bend = 0.2 + 0.35 * amount;
  const leg = (offset, rest) => {
    const foot = footAt((t + offset) % 1, amount, rest);
    return [hip, knee(hip, foot), foot];
  };
  return {
    hip,
    shoulder,
    head: [shoulder[0] + amount, shoulder[1] - 14],
    legs: [leg(0, 4), leg(0.5, -4)], // near, far
    arms: [arm(shoulder, -swing + (1 - amount) * 0.12, bend), arm(shoulder, swing - (1 - amount) * 0.12, bend)],
  };
}
