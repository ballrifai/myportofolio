// How the project stars move. No DOM, so node can test it.
// Red, yellow, green, cyan, blue (no purple): far enough apart to tell the projects apart.
export const STAR_COLORS = [355, 45, 120, 185, 220].map((hue) => `hsl(${hue}, 95%, 72%)`);
// One of the colours no project is wearing; `taken` includes the star's own, so it always changes.
export function randomStarColor(taken = [], random = Math.random) {
  const free = STAR_COLORS.filter((color) => !taken.includes(color));
  return free[Math.floor(random() * free.length)];
}

// Paths fan out to the left. Each successive star starts farther right and
// descends more steeply, so even a star paused by the pointer stays clear.
export function newFall(width, { top, stage, index = 0, count = 1 }, random = Math.random) {
  const lane = index / Math.max(1, count - 1);
  const x = width * (0.41 + 0.51 * lane + random() * 0.027);
  // On smaller screens, keep the first pass clear of the heading and hint.
  const start = stage * (0.15 + 0.035 * lane + random() * 0.014);
  const y = top + (width < 1280 ? Math.max(192 + 32 * lane, start) : start);
  const slope = 0.4 + 0.17 * lane + random() * 0.055;
  const floor = top + Math.min(stage * 0.72, stage - 238);
  const run = Math.min(x, (floor - y) / slope); // pixels it will travel leftwards
  return { x, y, slope, floor, run, speed: 90 + random() * 70, travel: 0 };
}

// Where that star is now. It fades in as it sets off and out as it nears the edge or the floor.
export function fallAt({ x, y, slope, travel, floor }) {
  const at = { x: x - travel, y: y + travel * slope };
  const margin = Math.min(travel, at.x, floor - at.y);
  return { ...at, fade: Math.max(0, Math.min(1, margin / 100)), done: at.x <= 0 || at.y >= floor };
}

// A flower floating from `from` to `to`, swaying on the way (t from 0 to 1).
export function flowerAt(t, from, to) {
  if (t >= 1) return { x: to.x, y: to.y };
  return {
    x: from.x + (to.x - from.x) * t + Math.sin(t * Math.PI * 3) * 24 * (1 - t),
    y: from.y + (to.y - from.y) * t * t,
  };
}
