import { useState } from 'react';
import { BudgetExample } from './ProjectExamples.jsx';
import TreeStudy from './TreeStudy.jsx';
import Walker from './Walker.jsx';

const STEPS = [
  {
    id: 'foundations', year: 2022, name: 'Foundations', title: 'Finding my grid',
    text: 'I started high school at SMAN 9 Bekasi. My first steps into building for the web were about type and grids. How could I keep a page readable on a phone?',
    caption: 'Layout study · ballR on two screens',
  },
  {
    id: 'systems', year: 2024, name: 'Systems', title: 'Following the data',
    text: 'I got curious about what happens behind a screen. If one value changes, what else has to change? Today, I can show that with a lunch purchase in Atur Duit Lu.',
    caption: 'Atur Duit Lu · Interactive example',
  },
  {
    id: 'motion', year: 2026, name: 'Motion', title: 'How I built this',
    text: 'I turned a cherry tree into a menu for my work. The stars let you explore, and the project cards keep every project within reach by keyboard.',
  },
];

function LayoutStudy() {
  return (
    <div aria-hidden="true" className="flex w-full items-end justify-center gap-[5%]">
      {[12, 4].map(columns => (
        <div key={columns} className="relative flex flex-col justify-between overflow-hidden rounded-md border border-paper/50 bg-paper p-[3%] text-ink"
          style={{ width: columns === 12 ? '72%' : '23%', aspectRatio: columns === 12 ? '1.55' : '0.6' }}>
          <div className="absolute inset-0" style={{
            background: 'linear-gradient(90deg, #88995938 80%, transparent 80%)',
            backgroundSize: 100 / columns + '% 100%',
          }} />
          <div className="relative flex items-center justify-between border-b border-ink/50 pb-[3%] text-[1.8cqw]">
            <span>✦</span><span className="h-px w-1/5 bg-ink" />
          </div>
          <strong className="relative text-center font-display leading-none tracking-[-0.08em]" style={{ fontSize: columns === 12 ? '21cqw' : '6.4cqw' }}>ballR</strong>
          <div className="relative flex justify-between border-t border-ink/50 pt-[3%] font-mono text-[1.9cqw]">
            <span>{columns} COL</span><span>↓</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function WhoSection() {
  const [active, setActive] = useState(() => Math.max(0, STEPS.findIndex(({ id }) => '#' + id === location.hash)));
  function choose(index) {
    if (active === index) return;
    setActive(index);
    history.replaceState(null, '', '#' + STEPS[index].id);
  }
  const step = STEPS[active];
  function moveChapter(event) {
    const count = STEPS.length;
    const next = { ArrowLeft: (active + count - 1) % count, ArrowRight: (active + 1) % count, Home: 0, End: count - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(next);
    document.getElementById('chapter-' + STEPS[next].year).focus({ preventScroll: true });
  }
  return (
    <section aria-labelledby="who-title" className="who-stage flex min-h-svh flex-col overflow-hidden">
      <div className="story-frame relative mx-auto flex w-full max-w-6xl grow flex-col px-5 pt-3 pb-7 sm:px-10 sm:pt-6 sm:pb-10">
        <nav aria-label="Story navigation" className="flex items-center justify-between border-b border-paper/20 pb-2 text-sm font-semibold">
          <a href={`${import.meta.env.BASE_URL}#about`} className="inline-flex min-h-11 items-center hover:underline">← Back to About</a>
          <a href={`${import.meta.env.BASE_URL}#projects`} className="inline-flex min-h-11 items-center text-olive-text hover:underline">Explore projects →</a>
        </nav>
        <div className="order-last">
          <Walker to={(active + 0.5) / STEPS.length} start={0.5 / STEPS.length} color="var(--color-olive-text)" />
          <ol role="tablist" aria-label="Story chapters" aria-orientation="horizontal" className="grid grid-cols-3">
            {STEPS.map(({ year, name }, i) => (
              <li key={year} role="presentation">
                <button type="button" role="tab" id={'chapter-' + year} aria-controls="chapter-panel" aria-selected={active === i}
                  tabIndex={active === i ? 0 : -1} onKeyDown={moveChapter}
                  onPointerEnter={(event) => { if (event.pointerType === 'mouse' && !document.activeElement.closest('#chapter-panel')) choose(i); }}
                  onClick={() => choose(i)}
                  className="group block w-full cursor-pointer border-l border-olive-text text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-paper">
                  <span className="block pb-1 pl-2 font-mono text-xs text-olive-text">{year}</span>
                  <span className="flex min-h-11 items-center justify-center bg-raised text-[11px] font-semibold uppercase group-aria-selected:bg-olive-text group-aria-selected:text-ink motion-safe:transition-colors sm:text-sm">
                    {name}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div role="tabpanel" id="chapter-panel" aria-labelledby={'chapter-' + step.year} className="story-chapter grid grow items-center gap-5 py-5 sm:py-8 md:grid-cols-2 md:gap-12 lg:gap-20">
          <div key={step.id} aria-live="polite" aria-atomic="true" className="chapter-reveal">
            <p className="mb-3 font-mono text-xs uppercase tracking-wide text-olive-text">01 / My story · {step.year}</p>
            <h1 id="who-title" className="font-display text-[clamp(2.15rem,5vw,4.25rem)] font-bold leading-none tracking-[-0.045em]">{step.title}</h1>
            <p className="mt-4 max-w-[45ch] text-[15px] leading-relaxed text-paper/85 sm:text-lg">{step.text}</p>
          </div>
          {active === 2 ? <TreeStudy /> : (
            <figure key={step.id + '-visual'} className="chapter-reveal mx-auto w-full max-w-md md:max-w-full">
              <div className="relative grid min-h-52 items-center [container-type:inline-size] sm:min-h-64">
                {active === 0 ? <LayoutStudy /> : <BudgetExample />}
              </div>
              <figcaption className="mt-3 text-center font-mono text-xs text-paper/70">{step.caption}</figcaption>
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}
