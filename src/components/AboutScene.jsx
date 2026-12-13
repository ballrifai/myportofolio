import dummy from '../assets/foto-dummy.svg';
import { ABOUT_PARAGRAPHS, ABOUT_TITLE } from '../logic/timeline.js';
import { WibClock } from './AboutExtras.jsx';

// Drop a photo at src/assets/foto.png (transparent background works best) and it replaces the dummy.
const photo = Object.values(import.meta.glob('../assets/foto.{png,webp,jpg,jpeg}', { eager: true, import: 'default' }))[0];

const button = 'inline-flex min-h-11 items-center whitespace-nowrap rounded-lg border px-3 text-sm sm:px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-4';

export default function AboutScene({ onNavigate }) {
  return (
    <section aria-labelledby="about-title" className="about-scene absolute inset-0 z-10 overflow-hidden text-ink">
      {/* Two equal halves in a centred frame; on phones the photo takes what the text leaves. */}
      <div className="relative mx-auto flex h-full max-w-7xl flex-col px-6 md:grid md:grid-cols-12 md:grid-rows-1 md:gap-x-8 md:px-8">
        <div className="about-copy pt-16 md:col-span-6 md:flex md:flex-col md:justify-center md:pt-12">
          <div className="relative max-w-[34rem]">
            <p aria-hidden="true" className="about-extra mb-3 font-mono text-xs uppercase text-ink/60">01 · About</p>
            <h2 id="about-title" tabIndex={-1} className="about-title w-fit whitespace-nowrap font-display font-bold leading-[0.96] tracking-[-0.04em]">
              <span className="sr-only">{ABOUT_TITLE}</span>
              <span aria-hidden="true">
                {Array.from(ABOUT_TITLE, (letter, i) => letter === ' ' ? ' ' : <span key={i} className="about-letter inline-block opacity-0">{letter}</span>)}
              </span>
            </h2>
          </div>
          <div className="about-bio mt-[clamp(0.75rem,3svh,2rem)] flex max-w-[34rem] flex-col gap-[clamp(0.5rem,1.8svh,1rem)] text-[15px] leading-relaxed md:text-base xl:text-lg">
            {ABOUT_PARAGRAPHS.map((paragraph) => (
              <p key={paragraph}>
                <span className="sr-only">{paragraph}</span>
                <span aria-hidden="true">
                  {paragraph.split(' ').map((word, i) => <span key={i}>{i > 0 ? ' ' : ''}<span className="about-word opacity-0">{word}</span></span>)}
                </span>
              </p>
            ))}
          </div>
          <div className="about-extra mt-[clamp(0.75rem,3svh,2rem)] flex flex-wrap items-center gap-x-3 gap-y-1">
            <a href="#projects" onClick={onNavigate} className={`${button} border-ink bg-ink text-paper hover:bg-ink/80`}>See projects</a>
            <a href={`${import.meta.env.BASE_URL}more.html`} className={`${button} border-ink/30 hover:border-ink`}>My story</a>
            <a href={`${import.meta.env.BASE_URL}Iqbal-Rifai-CV.pdf`} download aria-label="Download CV (PDF)"
              className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-[#47592c] underline-offset-4 hover:underline focus-visible:outline-2 sm:ml-2">
              <span className="hidden sm:inline">Download</span> CV ↓
            </a>
          </div>
        </div>
        <div className="about-stand relative flex min-h-0 flex-1 items-end justify-center md:col-span-6">
          <div className="about-figure">
            {/* Behind the photo: the name, barely there. */}
            <span aria-hidden="true" className="about-mark pointer-events-none absolute select-none whitespace-nowrap font-display font-bold leading-[0.8] tracking-[-0.05em]">ballR</span>
            <img src={photo ?? dummy} alt={photo ? 'Iqbal Rifa’i' : ''} className="about-photo relative h-full w-full object-contain object-bottom" />
          </div>
        </div>
      </div>
      <WibClock />
    </section>
  );
}
