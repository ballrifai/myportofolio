import { useEffect, useRef } from 'react';
import { catAt, ridge } from '../logic/ascii.js';

const MOON = ['  .--.', ' (    )', "  `--'"];
// Mountains: [share of the width, share of the tallest height].
const BACK = [[0.12, 0.7], [0.36, 1], [0.6, 0.55], [0.82, 0.9]];
const FRONT = [[0.04, 0.4], [0.24, 0.62], [0.5, 0.35], [0.7, 0.55], [0.94, 0.45]];

// The night view behind the welcome: moon, mountains and a cat. It sits under the paper waves,
// so About covers it; --scene-opacity handles the rest.
export default function AsciiScene({ frameRef }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let size = 14;
    let cell = 8;
    let line = 16;
    let frame;
    let last = 0;

    function write(text, x, y, color, alpha = 1) {
      context.globalAlpha = alpha;
      context.fillStyle = color;
      context.fillText(text, x, y);
    }
    // A shape that hides what is behind it, row by row between its first and last character.
    function solid(lines, x, y, color, alpha) {
      lines.forEach((text, i) => {
        const start = text.length - text.trimStart().length;
        context.clearRect(x + start * cell, y + i * line, (text.trimEnd().length - start) * cell, line);
        write(text, x, y + i * line, color, alpha);
      });
    }

    function draw(t) {
      context.clearRect(0, 0, width, height);
      const columns = Math.ceil(width / cell);
      const moonX = width * 0.76;
      solid(MOON, moonX, Math.max(56, height * 0.09), '#fffcf5', 0.9);

      // The mountains.
      const tall = Math.max(4, Math.min(11, Math.floor(height * 0.22 / line)));
      const shore = height - 5 * line - 30;
      const heights = [BACK, FRONT].map((peaks) => ridge(columns, peaks.map(([x, h]) => [Math.round(x * columns), Math.round(h * tall)])));
      heights.forEach((range, depth) => {
        for (let c = 0; c < columns; c++) {
          const h = range[c];
          const y = shore - h * line;
          if (depth === 1 && h > 0) context.clearRect(c * cell, y - line / 2, cell, h * line + line / 2);
          const next = range[c + 1] ?? h;
          // A rise and a level stretch sit above their height, a fall below it.
          write(next > h ? '/' : next < h ? '\\' : '_', c * cell, next < h ? y : y - line, depth ? '#7c8c52' : '#4a5632');
        }
      });
      const cat = catAt(still.matches ? 0 : t);
      const catX = width - 12 - 14 * cell + cat.shift * cell;
      solid(cat.lines, Math.max(0, catX), shore + line, '#fffcf5', 0.95);
      context.globalAlpha = 1;
    }

    function loop(now) {
      frame = requestAnimationFrame(loop);
      // 20 frames a second is plenty for text, and nothing is drawn while it cannot be seen.
      if (now - last < 50 || !(frameRef.current.sceneOpacity > 0)) return;
      last = now;
      draw(now / 1000);
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      Object.assign(canvas, { width: Math.round(width * ratio), height: Math.round(height * ratio) });
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      size = Math.round(Math.max(11, Math.min(15, width / 85)));
      context.font = `700 ${size}px Consolas, ui-monospace, monospace`;
      context.textBaseline = 'top';
      cell = context.measureText('M').width;
      line = Math.round(size * 1.15);
      draw(still.matches ? 0 : performance.now() / 1000);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    const start = () => {
      cancelAnimationFrame(frame);
      if (still.matches) draw(0);
      else frame = requestAnimationFrame(loop);
    };
    start();
    still.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      still.removeEventListener('change', start);
    };
  }, [frameRef]);

  return <canvas ref={ref} aria-hidden="true" className="ascii-scene pointer-events-none absolute inset-0 h-full w-full" />;
}
