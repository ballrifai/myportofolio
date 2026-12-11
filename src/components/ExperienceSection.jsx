import { useState } from 'react';
import CareerDetail from './CareerDetail.jsx';

const LINKEDIN = 'https://www.linkedin.com/in/iqbal-rifa-i-2751b6335/';

// From LinkedIn, newest first. `note` sits under the big year. `about` (What we do), `activities`, `outcomes` and
// `photos` ({ src, caption }) fill the detail when there is something to show; empty ones are left out.
const ITEMS = [
  { year: '2026', note: 'Since Sep 2026', title: 'Programming Concept Practicum Lab Assistant', place: 'Universitas Sebelas Maret', kind: 'Career', now: true,
    facts: [['Role', 'Programming Concept Practicum Lab Assistant'], ['Where', 'Universitas Sebelas Maret'], ['When', 'Sep 2026 – now']],
    about: '', activities: [], outcomes: [], photos: [] },
  { year: '2025', note: 'Until now', title: 'Informatics', place: 'Universitas Sebelas Maret', kind: 'Education',
    facts: [['Study', 'Informatics'], ['Where', 'Universitas Sebelas Maret'], ['When', '2025 – now']],
    about: '', activities: [], outcomes: [], photos: [] },
  { year: '2022', note: 'Until 2025', title: 'High school', place: 'SMAN 9 Bekasi', kind: 'Education',
    facts: [['Study', 'High school'], ['Where', 'SMAN 9 Bekasi'], ['When', '2022 – 2025']],
    about: '', activities: [], outcomes: [], photos: [] },
];

// The dots, the line between them and the hairlines are drawn while scrolling: see transitions.js and styles.css.
export default function ExperienceSection() {
  const [open, setOpen] = useState(-1);
  return (
    <section aria-labelledby="experience-title" className="flex min-h-svh flex-col justify-center bg-paper px-6 py-24 text-ink">
      <div className="mx-auto w-full max-w-3xl">
        <h2 id="experience-title" data-reveal className="font-display text-4xl font-bold tracking-[-0.03em] sm:text-6xl">Career &amp; Educational Journey</h2>
        <p data-reveal className="mt-4 max-w-xl text-ink/70">Informatics student at Universitas Sebelas Maret, and a lab assistant for the programming practicum.</p>
        <ol className="journey mt-10 border-t border-ink/15">
          {ITEMS.map(({ year, note, title, place, kind, now }, i) => (
            <li key={title} data-reveal className="journey-row relative pl-9">
              <span aria-hidden="true" data-kind={kind} className="journey-dot" />
              {i < ITEMS.length - 1 && <span aria-hidden="true" className="journey-seg"><span className="journey-fill" /></span>}
              <button type="button" aria-haspopup="dialog" onClick={() => setOpen(i)}
                className="group grid w-full cursor-pointer gap-1 py-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:grid-cols-[9rem_1fr] sm:gap-6">
                <span>
                  <span className="block font-display text-3xl leading-9 text-ink/50">{year}</span>
                  <span className="block font-mono text-[11px] uppercase text-ink/60">{note}</span>
                </span>
                <span>
                  <span className="block"><span data-cursor="More" data-cursor-tone="dark" className="font-display text-xl font-semibold leading-tight underline decoration-transparent decoration-1 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-ink group-focus-visible:decoration-ink sm:text-2xl">{title}</span></span>
                  <span className="mt-1 block text-sm text-ink/70">{place}</span>
                  <span className="mt-2 block font-mono text-[11px] uppercase text-ink/60">{kind}{now && ' · Now'}<span className="hidden [@media(hover:none)]:inline"> · More +</span></span>
                </span>
              </button>
            </li>
          ))}
        </ol>
        <a href={LINKEDIN} target="_blank" rel="noreferrer" className="mt-8 inline-block py-2 font-semibold underline decoration-ink/40 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">LinkedIn →</a>
      </div>
      {open >= 0 && <CareerDetail item={ITEMS[open]} onClose={() => setOpen(-1)} />}
    </section>
  );
}
