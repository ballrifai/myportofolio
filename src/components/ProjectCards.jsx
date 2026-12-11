import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

// One upright card per project, in front of the tree; more than three scroll sideways.
// First click lights a card, a second click on the lit card opens its preview.
export default function ProjectCards({ projects, colors, selected, hinted, cards, hover, onPick, onOpen }) {
  // A small peek follows the mouse over a card: its picture, if there is one, and its hook.
  const [peek, setPeek] = useState(-1);
  const peekRef = useRef(null);
  const follow = useRef(null);
  useEffect(() => {
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.35;
    const to = (axis) => gsap.quickTo(peekRef.current, axis, { duration, ease: 'power3.out' });
    follow.current = { x: to('x'), y: to('y') };
  }, []);
  const track = (event, i) => {
    if (event.pointerType !== 'mouse') return;
    // Where the mouse is on the card, 0 to 1: .holo tilts towards it and moves the shine.
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    for (const [name, value] of [['--rx', `${(0.5 - y) * 16}deg`], ['--ry', `${(x - 0.5) * 16}deg`], ['--mx', `${x * 100}%`], ['--my', `${y * 100}%`]]) {
      event.currentTarget.style.setProperty(name, value);
    }
    // Half the 16rem peek plus a margin, so it never leaves the screen.
    const room = 136;
    follow.current.x(Math.max(room, Math.min(window.innerWidth - room, event.clientX)));
    follow.current.y(event.clientY);
    setPeek(i);
  };
  // Only the picked card has a peek.
  const shown = peek === selected ? projects[peek] : undefined;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
      <ul className="deck pointer-events-auto flex max-w-[min(100%,calc(3*13rem+2*1.5rem+4rem))] gap-6 overflow-x-auto px-8 py-6">
        {projects.map(({ name, kind, stack, featured }, i) => {
          const lit = selected === i;
          return (
            // --from: how many places this card is from the middle of the row.
            <li key={name} className="shrink-0" style={{ '--from': (projects.length - 1) / 2 - i }}>
              <button
                type="button"
                ref={(element) => { cards.current[i] = element; }}
                aria-pressed={lit}
                data-hint={hinted === i}
                style={{ '--star': colors[i] }}
                onPointerEnter={() => { hover.current = i; }}
                onPointerMove={(event) => track(event, i)}
                onPointerLeave={(event) => { hover.current = -1; setPeek(-1); for (const name of ['--rx', '--ry']) event.currentTarget.style.removeProperty(name); }}
                onFocus={() => { hover.current = i; }}
                data-cursor={lit ? 'Open' : undefined}
                onClick={() => { if (lit) { setPeek(-1); onOpen(i); } else onPick(i); }}
                // Lit: a lighter surface, and a hairline border in the star's colour.
                className="holo group relative flex h-[min(15rem,32svh)] w-[min(13rem,24vw)] min-w-36 cursor-pointer flex-col justify-end rounded-2xl border border-paper/10 bg-ink/45 p-5 text-left backdrop-blur-[2px] [text-shadow:0_1px_4px_rgb(0_0_0/0.9)] transition-[border-color,background-color,translate,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-paper/30 data-[hint=true]:border-(--star) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper aria-pressed:-translate-y-1 aria-pressed:border-(--star) aria-pressed:bg-raised/85 motion-reduce:transition-none"
              >
                {/* The star that flew here; it appears as the flying one arrives. */}
                <span aria-hidden="true" className="absolute -left-3 -top-4 text-4xl leading-none text-(--star) opacity-0 group-aria-pressed:opacity-100 group-aria-pressed:delay-700 motion-reduce:group-aria-pressed:delay-0">
                  ✦
                </span>
                <span className="absolute left-5 top-4 font-mono text-[11px] uppercase text-paper/60">
                  {featured ? 'Featured' : `0${i + 1}`} · {kind}
                </span>
                <span className="font-display text-xl font-semibold leading-tight">{name}</span>
                <span className="mt-2 font-mono text-xs text-olive-text">{stack}</span>
                <span className="mt-4 text-xs text-paper/70">{lit ? 'Click again to preview' : 'Click to catch its star'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {/* Three cards no longer fit below this width. */}
      <p aria-hidden="true" className="absolute bottom-1 right-4 font-mono text-[10px] uppercase text-paper/60 min-[544px]:hidden">Swipe →</p>
      <div ref={peekRef} aria-hidden="true" className="fixed left-0 top-0 z-30">
        {/* Held above the pointer, clear of the round cursor label. */}
        <div className={`absolute bottom-14 left-0 w-64 -translate-x-1/2 overflow-hidden rounded-xl border border-paper/10 bg-raised transition-opacity duration-200 ${shown ? 'opacity-100' : 'opacity-0'}`}>
          {shown?.images?.[0] && <img src={shown.images[0]} alt="" className="aspect-16/10 w-full object-cover" />}
          <p className="p-4 font-display text-lg leading-snug">{shown?.hook}</p>
        </div>
      </div>
    </div>
  );
}
