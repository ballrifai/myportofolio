// The shapes of the welcome's ASCII night view. No DOM, so node can test them.

// Height in rows of each column: the tallest of the peaks ([column, height]), a row down every two columns.
export function ridge(columns, peaks) {
  return Array.from({ length: columns }, (_, c) => Math.round(Math.max(0, ...peaks.map(([at, height]) => height - Math.abs(c - at) / 2))));
}

const SIT = 10; // seconds sitting before each walk
const WALK = 3; // seconds a walk takes
const REACH = 8; // columns walked
const FACES = ['o.o ', ' o.o', 'o.o ', ' o.o'];

// The cat after `t` seconds: three lines of text and how many columns left of home it is.
export function catAt(t) {
  const turn = SIT + WALK;
  const round = Math.floor(t / turn);
  const into = t - round * turn;
  const leaving = round % 2 === 0; // out to the left, home the next time
  const walked = Math.min(1, Math.max(0, (into - SIT) / WALK));
  const shift = -Math.round((leaving ? walked : 1 - walked) * REACH) || 0;
  if (into >= SIT) {
    const step = Math.floor(into * 6) % 2;
    const legs = step ? ' /  \\   /  \\ ' : '  ||     ||  ';
    const lines = leaving
      ? [' /\\_/\\       ', '( o.o )_____/', legs]
      : ['       /\\_/\\ ', '\\_____( o.o )', legs];
    return { lines, shift, reach: REACH };
  }
  // Sitting: it looks about, blinks, and swings its tail.
  const face = t % 4 > 3.82 ? '-.- ' : FACES[Math.floor(t / 2.5) % FACES.length];
  const tail = ['  _', '  )', '  ~', '  )'][Math.floor(t * 2) % 4];
  return { lines: [' /\\_/\\', `( ${face})`, ` > ^ <${tail}`], shift, reach: REACH };
}
