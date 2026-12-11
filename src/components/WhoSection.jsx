import { useState } from 'react';
import { Petals } from './DuskTransition.jsx';
import Walker from './Walker.jsx';

// Follows the Figma "Hover Steps" frames: hovering a step lights its segment, fades the disciplines,
// tints the heading and shows that step's line.
const DISCIPLINES = ['Interface', 'Motion', 'Frontend', 'Systems', 'Product'];
const STEPS = [
  { year: 2022, name: 'Foundations',
    text: 'Started by dissecting grids, typography, and component craft, turning static layouts into responsive web interfaces.' },
  { year: 2024, name: 'Systems',
    text: 'Moved deeper into full-stack architecture, data models, and state flows, building tools that hold up under real usage.' },
  { year: 2026, name: 'Motion',
    text: 'Now combining visual restraint with micro-interactions and physics, making interfaces feel immediate and alive.' },
];
// Segment widths as drawn in the frame, and the middle of each as a share of the bar.
const WIDTHS = [287, 403, 288];
const COLUMNS = { gridTemplateColumns: WIDTHS.map((w) => `${w}fr`).join(' ') };
const MIDDLES = WIDTHS.map((w, i) => (WIDTHS.slice(0, i).reduce((sum, x) => sum + x, 0) + w / 2) / 978);

export default function WhoSection() {
  const [active, setActive] = useState(-1);
  const step = STEPS[active];
  return (
    <section aria-labelledby="who-title" className="who bg-ink text-paper">
      <div className="who-stage flex h-svh min-h-128 flex-col overflow-hidden">
        <Petals />

        <div className="who-content relative flex flex-1 flex-col items-center pt-16 pb-8 sm:pt-20 sm:pb-12">
          {/* Disciplines, heading and line sit together in the middle. */}
          <div className="flex w-full flex-1 flex-col items-center justify-center px-4 text-center">
            <div data-rise>
              <div className={`transition-opacity duration-500 ${step ? 'opacity-10' : ''}`}>
                <p className="text-[11px] font-bold uppercase tracking-wide text-paper/60">Selected disciplines :</p>
                <ul className="mt-1 flex flex-wrap justify-center gap-x-2 text-sm font-bold uppercase">
                  {DISCIPLINES.map((name, i) => (
                    <li key={name}>{name}{i < DISCIPLINES.length - 1 && <span aria-hidden="true"> /</span>}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div data-rise className="mt-8 flex w-full flex-col items-center">
              {/* Same chapter as About, carried on. */}
              <p className="mb-2 font-mono text-xs uppercase text-olive-text">01 · About</p>
              <h2 id="who-title" className={`font-display text-5xl font-bold tracking-[-0.03em] transition-colors duration-500 sm:text-7xl ${step ? 'text-olive-text' : ''}`}>
                How it’s going
              </h2>
              <p aria-live="polite" className="mt-5 min-h-24 max-w-2xl text-sm font-bold italic leading-relaxed text-paper/75 sm:text-lg">
                {step?.text}
              </p>
            </div>
          </div>

          <div className="w-full px-4 sm:px-12">
            <Walker to={MIDDLES[active]} start={MIDDLES[0]} color={step ? 'var(--color-olive-text)' : undefined} />
            <p className={`mb-3 text-center text-xs font-bold uppercase text-olive-text transition-opacity duration-300 ${step ? 'opacity-0' : ''}`}>
              - <span className="pointer-coarse:hidden">Hover</span><span className="hidden pointer-coarse:inline">Tap</span> the steps -
            </p>
            {/* A mouse leaving the bar goes back to the resting state; a tap stays. */}
            <ol className="grid" style={COLUMNS}
              onPointerLeave={(event) => { if (event.pointerType === 'mouse') setActive(-1); }}
              onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(-1); }}>
              {STEPS.map(({ year, name }, i) => (
                <li key={year}>
                  <button type="button" aria-pressed={active === i} onPointerEnter={() => setActive(i)} onFocus={(event) => { setActive(i); }} onClick={() => setActive(i)}
                    className="group block w-full cursor-pointer border-l-2 border-olive-text text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-paper">
                    <span className="block pb-1 pl-1.5 text-xs font-bold text-olive-text">{year}</span>
                    <span className="block bg-raised py-3 text-center text-[11px] font-bold uppercase transition-colors duration-300 group-aria-pressed:bg-olive-text group-aria-pressed:text-ink sm:text-sm">
                      {name}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
