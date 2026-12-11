import { useEffect, useRef } from 'react';
import { KIND, buildSakura, fitView, grownView, rasterize, sprout } from '../logic/sakura.js';
import { makeShake } from '../logic/shake.js';

// Per kind (bark, blossom, ground, petal, sprout): colours from dim to bright, each with its characters.
const STYLES = [
  [['#4a2c2e', '.:'], ['#6d4244', ':|'], ['#9a6864', '=|'], ['#cc9c8c', '=#']],
  [['#2766b0', '-.'], ['#3d8ad8', '-:'], ['#5aaaf2', '=-'], ['#86c8ff', '=-'], ['#b6dfff', '=+'], ['#e8f5ff', '#=']],
  [['#1d4a80', '-.'], ['#2b68ac', '--'], ['#438fda', '=-'], ['#6cb4f5', '-=']],
  [['#4a6f96', '..'], ['#7fb0e0', '*.'], ['#d6ecff', '**']],
  [['#3f6b3a', '-:'], ['#6a9a52', '=-'], ['#a3cf7a', '=+'], ['#dff2b8', '#=']],
];
const PETAL = 3;
const PETALS = 150;
const DRAG_TURN = 0.006; // radians for each pixel dragged
const PILE_SECONDS = 120; // on the page this long, the carpet under the tree is complete
// It starts as a light scatter and fills while the visitor stays.
const piled = () => Math.min(1, 0.03 + performance.now() / 1000 / PILE_SECONDS);
const GROW_SECONDS = 4; // scrolling down waits at Projects while it grows...
const LINGER_SECONDS = 1; // ...and this much longer, to look at the finished tree
const SPROUT_END = 0.45; // the young trunk has overtaken the sprout by here
const SHAKEN = 26; // blossoms that come loose at each turn of a shake

// Every character drawn once into one image; drawing the tree is then just copying tiles.
function makeAtlas(tile) {
  const canvas = document.createElement('canvas');
  const offsets = [];
  let count = 0;
  for (const levels of STYLES) {
    offsets.push(levels.map(() => (count += 2) - 2));
  }
  canvas.width = count * tile;
  canvas.height = tile;
  const context = canvas.getContext('2d');
  context.font = `700 ${Math.round(tile * 1.7)}px Consolas, ui-monospace, monospace`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  let slot = 0;
  for (const [color, characters] of STYLES.flat()) {
    context.fillStyle = color;
    for (const character of characters) context.fillText(character, (slot++ + 0.5) * tile, tile / 2);
  }
  return { canvas, offsets };
}

export default function SakuraCanvas({ children }) {
  const rootRef = useRef(null);
  const treeRef = useRef(null);
  const petalRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const treeCanvas = treeRef.current;
    const petalCanvas = petalRef.current;
    const treeContext = treeCanvas.getContext('2d');
    const petalContext = petalCanvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const tree = buildSakura();
    let width = 0;
    let height = 0;
    let tile = 6;
    let atlas;
    let buffer;
    let shootBuffer;
    let view;
    let petals = [];
    let loose = []; // blossoms shaken off; they fall once and are gone
    let shake = makeShake();
    let spin = 0;
    let dragX = null;
    let drawnAngle = null;
    let drawnGrow = null;
    let drawnPile = 0;
    let grown = still.matches ? 1 : 0; // grows each time the visitor comes down to it
    let seen = false;
    let linger = LINGER_SECONDS;
    let frame;
    let last = 0;

    function stamp(context, kind, level, variant, x, y) {
      const levels = atlas.offsets[kind];
      const slot = levels[Math.max(0, Math.min(levels.length - 1, level))] + variant;
      context.drawImage(atlas.canvas, slot * tile, 0, tile, tile, x, y, tile, tile);
    }

    function drawTree(angle) {
      drawnAngle = angle;
      drawnGrow = grown;
      drawnPile = piled();
      // App holds the scroll here while this is set.
      if (grown < 1) root.closest('section')?.setAttribute('data-holding', '');
      const cols = Math.ceil(width / tile);
      const rows = Math.ceil(height / tile);
      if (buffer?.winner.length !== cols * rows) buffer = shootBuffer = undefined;
      buffer = rasterize(tree, { ...view, angle, grow: grown, pile: drawnPile }, tile, cols, rows, buffer);
      treeContext.clearRect(0, 0, width, height);
      paint(tree, buffer, cols);
      if (grown < SPROUT_END) {
        const shoot = sprout(grown);
        const { groundY } = grownView(view, grown);
        shootBuffer = rasterize(shoot, { ...view, angle, groundY }, tile, cols, rows, shootBuffer);
        paint(shoot, shootBuffer, cols);
      }
    }

    function paint(points, { winner, depths }, cols) {
      for (let k = 0; k < winner.length; k++) {
        const i = winner[k];
        if (i < 0) continue;
        const kind = points.kind[i];
        // Nearer characters are lighter.
        const light = points.tone[i] + depths[k] * 0.0025;
        stamp(treeContext, kind, Math.floor(light * STYLES[kind].length), i & 1, (k % cols) * tile, Math.floor(k / cols) * tile);
      }
    }

    // A petal starts in the crown, drifts right, rests on the ground, then starts again.
    function newPetal() {
      const { cx, groundY, scale } = view;
      return {
        x: cx + (Math.random() - 0.5) * 180 * scale,
        y: groundY - (60 + Math.random() * 90) * scale,
        vx: (8 + Math.random() * 20) * scale,
        vy: (10 + Math.random() * 14) * scale,
        ground: groundY + (Math.random() - 0.4) * 36 * scale,
        phase: Math.random() * 7,
        rest: 1 + Math.random() * 3,
      };
    }

    function stepPetal(petal, seconds, time) {
      if (petal.y < petal.ground) {
        petal.x += (petal.vx + Math.sin(time * 2 + petal.phase) * 12 * view.scale) * seconds;
        petal.y += petal.vy * seconds;
      } else if ((petal.rest -= seconds) < 0) Object.assign(petal, newPetal());
    }

    // `way` is -1 or 1: the side the loose blossoms are thrown to.
    function shakeOff(way) {
      if (grown < 1 || loose.length > 400) return;
      const { scale } = view;
      for (let i = 0; i < SHAKEN; i++) {
        loose.push({ ...newPetal(), vx: way * (30 + Math.random() * 55) * scale, vy: (35 + Math.random() * 40) * scale, rest: Math.random() });
      }
    }

    function drawPetals(seconds, time) {
      petalContext.clearRect(0, 0, width, height);
      if (grown < 1) return; // nothing falls until the tree is grown
      petals.forEach((petal, i) => {
        if (petal.wait > 0) { petal.wait -= seconds; return; }
        stepPetal(petal, seconds, time);
        stamp(petalContext, PETAL, i % 3, i & 1, petal.x, petal.y);
      });
      loose = loose.filter((petal) => petal.rest > 0);
      loose.forEach((petal, i) => {
        if (petal.y < petal.ground) {
          petal.x += (petal.vx + Math.sin(time * 5 + petal.phase) * 18 * view.scale) * seconds;
          petal.y += petal.vy * seconds;
        } else petal.rest -= seconds;
        stamp(petalContext, KIND.blossom, 3 + (i % 3), i & 1, petal.x, petal.y);
      });
    }

    function loop(now) {
      const seconds = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (seen && grown < 1) {
        grown = Math.min(1, grown + seconds / GROW_SECONDS);
        // The finished tree starts to shed, a few petals at a time.
        if (grown === 1) petals = petals.map(() => ({ ...newPetal(), wait: Math.random() * 6 }));
      }
      // The extra moment only counts once the section fills the screen.
      if (grown === 1 && linger > 0 && root.getBoundingClientRect().top <= 8 && (linger -= seconds) <= 0) {
        root.closest('section')?.removeAttribute('data-holding');
      }
      if (!still.matches) drawPetals(seconds, now / 1000);
      if (drawnAngle === null || grown !== drawnGrow || piled() - drawnPile > 0.015 || Math.abs(spin - drawnAngle) > 0.004) drawTree(spin);
      frame = requestAnimationFrame(loop);
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = Math.round(treeCanvas.clientWidth * ratio);
      height = Math.round(treeCanvas.clientHeight * ratio);
      if (!width || !height) return;
      for (const canvas of [treeCanvas, petalCanvas]) Object.assign(canvas, { width, height });
      tile = Math.round(Math.max(6, Math.round(treeCanvas.clientWidth / 240)) * ratio);
      atlas = makeAtlas(tile);
      view = fitView(width, height);
      loose = [];
      // Let each petal fall for a random while so they do not start in one clump.
      petals = Array.from({ length: PETALS }, () => {
        const petal = newPetal();
        stepPetal(petal, Math.random() * 8, 0);
        return petal;
      });
      drawTree(spin);
      drawPetals(0, 0);
    }

    // The front of the tree follows the mouse while it is held down.
    // Shaking it back and forth also knocks blossoms off.
    const hold = (event) => {
      if (event.button !== 0) return;
      dragX = event.clientX;
      shake = makeShake();
    };
    const release = () => { dragX = null; };
    const drag = (event) => {
      if (dragX === null || still.matches) return;
      const dx = event.clientX - dragX;
      spin += dx * DRAG_TURN;
      const way = shake.move(dx, event.timeStamp);
      if (way) shakeOff(way);
      dragX = event.clientX;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(treeCanvas);
    // Only animate while the section is on screen.
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting && atlas) frame = requestAnimationFrame(loop);
    });
    // Start growing once half of the tree's screen is in view. Back up towards About, with the
    // tree gone below the screen, it returns to nothing so it can grow again.
    const arrived = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.49) seen = true;
      else if (!entry.isIntersecting && entry.boundingClientRect.top > 0 && !still.matches) {
        seen = false;
        grown = 0;
        linger = LINGER_SECONDS;
        loose = [];
        // Wipe it now, so the full tree does not flash when it scrolls back in.
        drawTree(spin);
        drawPetals(0, 0);
      }
    }, { threshold: [0, 0.5] });
    resize();
    visible.observe(treeCanvas);
    arrived.observe(treeCanvas);
    root.addEventListener('pointerdown', hold);
    window.addEventListener('pointermove', drag);
    for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, release);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      visible.disconnect();
      arrived.disconnect();
      root.removeEventListener('pointerdown', hold);
      window.removeEventListener('pointermove', drag);
      for (const type of ['pointerup', 'pointercancel', 'blur']) window.removeEventListener(type, release);
    };
  }, []);

  return (
    <div ref={rootRef} aria-hidden="true" className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing bg-[radial-gradient(ellipse_60%_55%_at_50%_55%,#000_55%,transparent)]">
      <canvas ref={treeRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={petalRef} className="absolute inset-0 h-full w-full" />
      {children}
      <p className="grow-hint pointer-events-none absolute right-4 top-16 font-mono text-[11px] uppercase text-paper/60 sm:right-12 sm:top-24">
        Growing… one moment
      </p>
    </div>
  );
}
