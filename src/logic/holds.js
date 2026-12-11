// Places where scrolling down waits for a moment. No DOM, so node can test it.

// The hold in force, or null. `at` is when the page reached it (null: not reached yet), `ms` how
// long it holds from then, and `give` how far past it still counts as being there.
export function pickHold(holds, target, now, give) {
  return holds.find((hold) => target <= hold.y + give && (hold.at === null || now - hold.at < hold.ms)) ?? null;
}
