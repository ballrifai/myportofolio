import { useEffect, useState } from 'react';
import useMagnet from './useMagnet.js';

const EMAIL = 'me@ballr.my.id';
// Add LinkedIn here once the address is known.
const LINKS = [
  { label: 'GitHub', href: 'https://github.com/ballrifai' },
  { label: 'Instagram', href: 'https://www.instagram.com/ballrifai/' },
];
const HEADLINE = 'Let’s build something.';
const AVAILABILITY = 'Open for internships & projects';
const wibTime = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' }).format(new Date());

export default function ContactSection({ onNavigate }) {
  const magnet = useMagnet();
  const [copied, setCopied] = useState(false);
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
    } catch { window.location.href = `mailto:${EMAIL}`; }
  }

  return (
    <section aria-labelledby="contact" className="flex min-h-svh flex-col bg-surface px-4 pt-24 text-paper sm:px-12 sm:pt-32">
      <div className="flex-1">
        <p data-reveal className="text-sm font-semibold uppercase tracking-wide text-paper/60">Contact</p>
        <h2 id="contact" tabIndex={-1} className="mt-4 max-w-5xl font-display text-[clamp(3rem,10vw,9rem)] font-bold leading-[0.92] tracking-[-0.04em] focus-visible:outline-2 focus-visible:outline-offset-4">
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
        <div data-reveal className="mt-12 flex flex-wrap items-center gap-4">
          <a ref={magnet} href={`mailto:${EMAIL}`} className="inline-flex min-h-14 items-center rounded-full bg-paper px-8 text-lg font-bold text-ink hover:bg-[#c9d1b6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper">
            {EMAIL}
          </a>
          <button type="button" onClick={copy} className="inline-flex min-h-14 items-center rounded-full border border-paper/40 px-6 font-semibold hover:border-paper focus-visible:outline-2 focus-visible:outline-offset-4">
            <span aria-live="polite">{copied ? 'Copied!' : 'Copy email'}</span>
          </button>
        </div>
        <ul data-reveal className="mt-10 flex gap-8">
          {LINKS.map(({ label, href }) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noreferrer" className="inline-block py-2 text-lg font-semibold underline decoration-paper/40 underline-offset-4 hover:decoration-paper">{label} ↗</a>
            </li>
          ))}
        </ul>
      </div>
      <footer className="mt-24 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-paper/20 py-6 text-sm">
        <p className="flex items-center gap-2"><span aria-hidden="true" className="size-2 rounded-full bg-[#9CA988]" />{AVAILABILITY}</p>
        <p className="font-mono tabular-nums">Local time <time>{time}</time> WIB</p>
        <a href="#home" onClick={onNavigate} className="inline-flex min-h-10 items-center font-semibold uppercase hover:underline focus-visible:underline">Back to top ↑</a>
      </footer>
    </section>
  );
}
