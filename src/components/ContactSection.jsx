import { useEffect, useState } from 'react';
import useMagnet from './useMagnet.js';

const EMAIL = 'me@ballr.my.id';
const LINKS = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/iqbal-rifa-i-2751b6335/' },
  { label: 'GitHub', href: 'https://github.com/ballrifai' },
  { label: 'Instagram', href: 'https://www.instagram.com/ballrifai/' },
];
const HEADLINE = 'Let’s build something.';
const AVAILABILITY = 'Open to internships and project work on web apps and Windows tools.';
const wibTime = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(new Date());

export default function ContactSection({ onNavigate }) {
  const magnet = useMagnet();
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const [time, setTime] = useState(wibTime);

  useEffect(() => {
    const timer = setInterval(() => setTime(wibTime()), 10000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
    } catch { setManual(true); }
  }

  return (
    <section aria-labelledby="contact" className="flex min-h-svh flex-col bg-surface px-4 pt-24 text-paper sm:px-12 sm:pt-32">
      <div className="flex-1">
        <p data-reveal className="text-sm font-semibold uppercase tracking-wide text-paper/60">Contact</p>
        <h2 id="contact" tabIndex={-1} className="mt-4 max-w-5xl scroll-mt-[8.25rem] font-display text-[clamp(3rem,10vw,9rem)] font-bold leading-[0.92] tracking-[-0.04em] sm:scroll-mt-[10.25rem]">
          <span className="sr-only">{HEADLINE}</span>
          {/* Each word is its own mask, so lines still break between words. */}
          <span aria-hidden="true">
            {HEADLINE.split(' ').map((word, i) => (
              <span key={word}>{i > 0 ? ' ' : ''}<span className="-mb-[0.14em] inline-block overflow-clip pb-[0.14em] align-top">
                {Array.from(word, (letter, j) => <span key={j} className="rise-letter inline-block">{letter}</span>)}
              </span></span>
            ))}
          </span>
        </h2>
        <p data-reveal className="mt-10 flex max-w-lg items-baseline gap-2 text-olive-text">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-olive-text" />{AVAILABILITY}
        </p>
        <div data-reveal className="mt-4 flex flex-wrap items-center gap-3">
          <a ref={magnet} href={`mailto:${EMAIL}`} className="inline-flex min-h-14 items-center rounded-full bg-paper px-4 text-base sm:px-8 sm:text-lg font-bold text-ink hover:bg-[#c9d1b6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper">
            {EMAIL}
          </a>
          {manual ? (
            <input readOnly value={EMAIL} autoFocus aria-label="Select email to copy" onFocus={e => e.target.select()} className="h-11 rounded-lg border border-paper/50 px-3" />
          ) : <button type="button" onClick={copy} className="inline-flex min-h-14 min-w-31 items-center justify-center rounded-full border border-paper/40 px-4 sm:px-6 cursor-pointer font-semibold hover:border-paper focus-visible:outline-2 focus-visible:outline-offset-4">
            <span aria-live="polite">
              <span key={String(copied)} className="state-change inline-flex items-center justify-center gap-2">
                {copied && <svg className="size-4 text-olive-text" aria-hidden="true" viewBox="0 0 18 18" fill="none" strokeWidth="2" stroke="currentColor"><path d="M2 9l5 5 9-10" /></svg>}
                {copied ? 'Copied!' : 'Copy email'}
              </span>
            </span>
          </button>}
        </div>
        <ul data-reveal className="mt-8 flex flex-wrap gap-x-5 gap-y-1 sm:gap-x-8">
          {LINKS.map(({ label, href }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-sm sm:text-lg font-semibold underline decoration-paper/40 underline-offset-4 hover:decoration-paper">{label} ↗</a>
            </li>
          ))}
        </ul>
      </div>
      <footer className="mt-14 flex flex-wrap items-center justify-between gap-x-3 gap-y-3 border-t border-paper/20 py-6 text-xs sm:text-sm">
        <p className="w-full text-paper/70 md:w-auto">Designed and built by Iqbal Rifa’i with React, Three.js and GSAP.</p>
        <p className="font-mono tabular-nums">Local time <time>{time}</time> WIB</p>
        <a href="#home" onClick={onNavigate} className="inline-flex min-h-11 items-center font-semibold uppercase hover:underline focus-visible:underline">Back to top ↑</a>
      </footer>
    </section>
  );
}
