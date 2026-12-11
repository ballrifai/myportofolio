// How the project stars move. No DOM, so node can test it.
// Red, yellow, green, cyan, blue (no purple): far enough apart to tell the projects apart.
export const STAR_COLORS = [355, 45, 120, 185, 220].map((hue) => `hsl(${hue}, 95%, 72%)`);
// One of the colours no project is wearing; `taken` includes the star's own, so it always changes.
export function randomStarColor(taken = [], random = Math.random) {
  const free = STAR_COLORS.filter((color) => !taken.includes(color));
  return free[Math.floor(random() * free.length)];
}

// One fall across the sky, different every time. It sets off near the top, right of the heading,
// takes any slant down to the left, and is gone before the cards. `top` and `stage` are where the
// tree's screen begins in the canvas and how tall it is.
export function newFall(width, { top, stage }, random = Math.random) {
  const x = width * (0.38 + random() * 0.57);
  const y = top + stage * (0.06 + random() * 0.12);
  const slope = 0.22 + random() * 0.4; // how far it drops for each pixel it moves left
  const floor = top + stage * 0.72;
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
