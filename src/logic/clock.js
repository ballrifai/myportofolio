// Digits drawn with box lines, three characters wide and three rows tall.
const DIGITS = [
  ['┌─┐', '│ │', '└─┘'], ['─┐ ', ' │ ', '─┴─'], ['──┐', '┌─┘', '└──'], ['──┐', '──┤', '──┘'], ['│ │', '└─┤', '  │'],
  ['┌──', '└─┐', '──┘'], ['┌──', '├─┐', '└─┘'], ['──┐', '  │', '  │'], ['┌─┐', '├─┤', '└─┘'], ['┌─┐', '└─┤', '──┘'],
];
const COLON = [' ', '·', '·'];

// HH:MM in Jakarta (WIB is UTC+7 all year), drawn in characters: one string per row.
export function asciiTime(date) {
  const time = new Date(date.getTime() + 7 * 3600_000).toISOString().slice(11, 16);
  return COLON.map((colon, row) => Array.from(time, (mark) => (mark === ':' ? colon : DIGITS[mark][row])).join(' '));
}
