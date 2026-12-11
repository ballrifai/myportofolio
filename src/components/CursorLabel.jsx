import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// Mouse users get a round label that follows the pointer over anything marked data-cursor.
export default function CursorLabel() {
  const ref = useRef(null);
  const [cursor, setCursor] = useState({ label: '', tone: '' });

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = document.documentElement;
    root.classList.add('has-cursor-label');
    const x = gsap.quickTo(ref.current, 'x', { duration: 0.35, ease: 'power3.out' });
    const y = gsap.quickTo(ref.current, 'y', { duration: 0.35, ease: 'power3.out' });
    let px = -100;
    let py = -100;
    // Also re-check on scroll: the page can move under a still pointer.
    const update = () => {
      const { cursor: label = '', cursorTone: tone = '' } = document.elementFromPoint(px, py)?.closest('[data-cursor]')?.dataset ?? {};
      setCursor((was) => (was.label === label && was.tone === tone ? was : { label, tone }));
    };
    const move = (event) => { px = event.clientX; py = event.clientY; x(px); y(py); update(); };
    const leave = (event) => { if (!event.relatedTarget) setCursor({ label: '', tone: '' }); };
    // A click can add or change data-cursor under a still pointer; look again once React has drawn it.
    const clicked = () => requestAnimationFrame(update);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('click', clicked);
    document.addEventListener('pointerout', leave);
    return () => {
      root.classList.remove('has-cursor-label');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('scroll', update);
      window.removeEventListener('click', clicked);
      document.removeEventListener('pointerout', leave);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-40">
      {/* tone "dark" is for the cream panels: the real pointer stays, with a small tag above it. */}
      <div className={`flex items-center justify-center rounded-full font-bold uppercase tracking-wide transition-[scale] duration-300 ${cursor.tone === 'dark' ? 'h-[18px] translate-x-2 -translate-y-7 bg-ink px-2 text-[10px] text-paper' : '-translate-1/2 size-20 bg-paper text-[11px] text-ink'} ${cursor.label ? 'scale-100' : 'scale-0'}`}>
        {cursor.label}
      </div>
    </div>
  );
}
