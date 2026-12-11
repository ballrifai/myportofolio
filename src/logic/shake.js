// Tells a shake from a plain drag: quick back-and-forth strokes. No DOM, so node can test it.
const STROKE = 16; // pixels back from the furthest point before it counts as a turn
const TURNS = 3; // this many turns...
const WITHIN = 900; // ...inside this many milliseconds is a shake

// move(dx, now) gives 0, or at each turn of a shake the way (-1 left, 1 right)
// the drag was going before the shaking started.
export function makeShake() {
  let x = 0;
  let edge = 0; // furthest point reached this way
  let way = 0;
  let before = 0;
  let turns = [];
  return {
    move(dx, now) {
      x += dx;
      if (way === 0) {
        if (Math.abs(x) >= STROKE) {
          way = Math.sign(x);
          edge = x;
        }
        return 0;
      }
      if ((x - edge) * way >= 0) {
        edge = x;
        return 0;
      }
      if ((edge - x) * way < STROKE) return 0;
      turns = turns.filter((time) => now - time < WITHIN);
      if (!turns.length) before = way;
      turns.push(now);
      way = -way;
      edge = x;
      return turns.length >= TURNS ? before : 0;
    },
  };
}
