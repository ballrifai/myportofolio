import { useEffect, useRef, useState } from 'react';

const BARS = 61;
const DURATION = 1200;
// Only cover visits use a loader. Direct links skip straight to the requested section.
function shouldShow() {
  return !matchMedia('(prefers-reduced-motion: reduce)').matches;
}
// Decided once per page load (React may run state initializers twice in development).
const firstVisit = !location.hash && shouldShow();
// styles.css and App.jsx hold the page still while <html> carries data-loading.
if (firstVisit) document.documentElement.dataset.loading = '';
let finishLoader;
// The cover's confetti waits for this before rising into place.
export const loaderFinished = firstVisit ? new Promise((resolve) => { finishLoader = resolve; }) : Promise.resolve();

// Page loader: a sphere of olive bars fills left to right, then the cover takes over.
export default function Loader() {
  const [show, setShow] = useState(firstVisit);
  const [done, setDone] = useState(false);
  const [pct, setPct] = useState(0);
  const start = useRef(0);

  useEffect(() => {
    if (!show) return undefined;
    let frame;
    const tick = (now) => {
      start.current ||= now;
      const p = Math.min(100, Math.round((now - start.current) / DURATION * 100));
      setPct(p);
      if (p < 100) frame = requestAnimationFrame(tick);
      else setTimeout(() => {
        setDone(true);
        finishLoader?.();
        delete document.documentElement.dataset.loading;
      }, 150);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [show]);

  if (!show) return null;
  const filled = Math.round(pct / 100 * BARS);
  return (
    // It leaves upward behind a curved edge, while the cover's confetti rises under it.
    <div aria-hidden="true" onTransitionEnd={() => done && setShow(false)}
      className={`loader fixed inset-0 z-50 flex flex-col bg-paper px-[var(--gutter,16px)] py-6 text-ink transition-[clip-path] duration-700 ease-[cubic-bezier(0.76,0,0.24,1)] sm:px-12 ${done ? '[clip-path:inset(0_0_100%_0_round_0_0_50%_50%/0_0_12%_12%)]' : '[clip-path:inset(0_0_0_0_round_0_0_0%_0%/0_0_0%_0%)]'}`}>
      <div className="flex justify-between font-mono text-xs uppercase">
        <span>ballR</span><span>Iqbal Rifa’i</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-8">
        <svg viewBox="0 0 122 122" className="w-[min(60vw,42svh)]">
          {Array.from({ length: BARS }, (_, i) => {
            const x = i * 2 + 1;
            const h = 2 * Math.sqrt(Math.max(0, 61 ** 2 - (x - 61) ** 2));
            return <rect key={i} x={x - 0.6} y={61 - h / 2} width="1.2" height={h} fill={i < filled ? '#687447' : '#0d0d0d'} />;
          })}
        </svg>
        <p className="font-mono text-sm tabular-nums text-[#687447]">{pct}%</p>
      </div>
    </div>
  );
}
