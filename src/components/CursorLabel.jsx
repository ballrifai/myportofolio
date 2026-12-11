import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// Mouse users get a round label that follows the pointer over anything marked data-cursor.
export default function CursorLabel() {
  const ref = useRef(null);
  const [label, setLabel] = useState('');

  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = document.documentElement;
    root.classList.add('has-cursor-label');
    const x = gsap.quickTo(ref.current, 'x', { duration: 0.35, ease: 'power3.out' });
    const y = gsap.quickTo(ref.current, 'y', { duration: 0.35, ease: 'power3.out' });
    let px = -100;
    let py = -100;
    // Also re-check on scroll: the page can move under a still pointer.
    const update = () => setLabel(document.elementFromPoint(px, py)?.closest('[data-cursor]')?.dataset.cursor ?? '');
    const move = (event) => { px = event.clientX; py = event.clientY; x(px); y(py); update(); };
    const leave = (event) => { if (!event.relatedTarget) setLabel(''); };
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
      <div className={`flex size-20 -translate-1/2 items-center justify-center rounded-full bg-paper text-[11px] font-bold uppercase tracking-wide text-ink transition-[scale] duration-300 ${label ? 'scale-100' : 'scale-0'}`}>
        {label}
      </div>
    </div>
  );
}
