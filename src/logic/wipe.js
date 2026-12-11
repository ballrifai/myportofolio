// The curved curtain between pages, in a 100 x 100 box. t goes 0 to 1 twice:
// first it rises to cover the screen, then (leaving) its tail follows it off the top.
export function wipePath(t, leaving = false) {
  const edge = 100 - t * 100;
  const peak = edge - Math.sin(t * Math.PI) * 30; // the edge bulges most half way
  return leaving
    ? `M0 0H100V${edge}Q50 ${peak} 0 ${edge}Z`
    : `M0 100V${edge}Q50 ${peak} 100 ${edge}V100Z`;
}
