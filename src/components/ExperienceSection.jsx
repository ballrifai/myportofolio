import { useState } from 'react';
import Skills from './Skills.jsx';
import CareerDetail, { CareerExpand } from './CareerDetail.jsx';

// Newest first. A row opens its detail; `photos` ({ src, caption }) show there, "coming soon" until there are some.
const ITEMS = [
  {
    period: 'Sep 2026 – Present', title: 'Programming Concept Practicum Lab Assistant', place: 'Universitas Sebelas Maret', kind: 'Career', now: true, action: 'View experience',
    facts: [['Role', 'Programming Concept Practicum Lab Assistant'], ['Where', 'Universitas Sebelas Maret'], ['When', 'Sep 2026 – now']],
    detail: 'I help students work through C exercises in the Programming Concept Practicum. Topics range from reading input and making decisions with switch to writing loops and functions.',
    example: 'loop', photos: [],
  },
  {
    period: '2025 – Present', title: 'Informatics', place: 'Universitas Sebelas Maret', kind: 'Education', now: true, action: 'View studies',
    facts: [['Study', 'Informatics'], ['Where', 'Universitas Sebelas Maret'], ['When', '2025 – now']],
    detail: 'My interests include machine learning and cybersecurity. Outside class, I built a Windows tool that lets me check the temperature of my laptop without leaving the app I’m using.',
    link: { href: '#projects/temperature-overlay', label: 'View Temperature Overlay' }, photos: [],
  },
  {
    period: '2022 – 2025', title: 'High school', place: 'SMAN 9 Bekasi', kind: 'Education',
    facts: [['Study', 'High school'], ['Where', 'SMAN 9 Bekasi'], ['When', '2022 – 2025']], photos: [],
  },
];

export default function ExperienceSection({ onNavigate }) {
  const [open, setOpen] = useState(-1);
  return (
    <section id="career" aria-labelledby="experience-title" className="min-h-svh bg-paper px-5 pt-[max(5rem,50svh-19rem)] pb-16 text-ink sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <h2 id="experience-title" tabIndex={-1} data-reveal className="font-display text-[clamp(1.875rem,7.9vw,3.75rem)] font-bold leading-tight tracking-[-0.04em]">Career &amp; Education</h2>
        <ol className="journey mt-8 border-t border-ink/15 sm:mt-12">
          {ITEMS.map(({ period, title, place, kind, action, detail, example, link }, i) => (
            <li key={title} data-reveal className="journey-row relative py-6 pl-9">
              <span aria-hidden="true" data-kind={kind} className="journey-dot" />
              {i < ITEMS.length - 1 && <span aria-hidden="true" className="journey-seg"><span className="journey-fill" /></span>}
              {/* Hover shows a "More" tag by the pointer; a click opens the detail. */}
              <button type="button" aria-haspopup="dialog" data-cursor="More" data-cursor-tone="dark" onClick={() => setOpen(i)}
                className="group grid w-full cursor-pointer gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:grid-cols-[12rem_1fr] sm:gap-x-6">
                <span className="font-mono text-xs leading-6 text-ink/70 sm:text-sm">{period}</span>
                <span>
                  <span className="block font-display text-xl font-semibold leading-tight tracking-tight underline decoration-transparent decoration-1 underline-offset-4 transition-[text-decoration-color] group-hover:decoration-ink group-focus-visible:decoration-ink sm:text-2xl">{title}</span>
                  <span className="mt-1 block text-sm text-ink/70 sm:text-base">{place}</span>
                  <span className="mt-2 hidden text-sm font-semibold text-[#47592c] [@media(hover:none)]:block">More +</span>
                </span>
              </button>
              {detail && (
                <div className="sm:pl-[13.5rem]">
                  <CareerExpand action={action} detail={detail} example={example} link={link} onNavigate={onNavigate} />
                </div>
              )}
            </li>
          ))}
        </ol>
        <a href="https://www.linkedin.com/in/iqbal-rifa-i-2751b6335/" target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center font-semibold underline decoration-ink/40 underline-offset-4 hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-4">LinkedIn ↗</a>
        <Skills onNavigate={onNavigate} />
      </div>
      {open >= 0 && <CareerDetail item={ITEMS[open]} onClose={() => setOpen(-1)} />}
    </section>
  );
}
