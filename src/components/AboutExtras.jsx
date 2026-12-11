import { useEffect, useState } from 'react';
import { asciiTime } from '../logic/clock.js';

const META = [['Role', 'Informatics Student / Web Dev'], ['Focus', 'Web Apps, UI Motion & Tools'], ['Based in', 'Indonesia']];

export function AboutMeta() {
  return (
    <dl className="about-more about-extra mt-[clamp(0.75rem,3svh,2rem)] grid max-w-[34rem] grid-cols-3 gap-3 border-t border-ink/15 pt-3 font-mono text-[11px] leading-snug">
      {META.map(([label, value]) => (
        <div key={label}>
          <dt className="mb-1 uppercase text-ink/60">{label}</dt>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function WibClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // Only minutes show, so wake just as the next one starts.
    let timer;
    const next = () => { timer = setTimeout(() => { setNow(new Date()); next(); }, 60_000 - (Date.now() % 60_000)); };
    next();
    return () => clearTimeout(timer);
  }, []);
  return (
    <div aria-hidden="true" className="about-extra pointer-events-none absolute right-6 top-12 flex items-end gap-2 text-[#5c6b3c] md:right-8">
      {/* 1.17 is Consolas' own line height, so the box lines join from row to row. */}
      <pre className="m-0 font-[Consolas,Menlo,monospace] text-[10px] leading-[1.17] md:text-xs md:leading-[1.17]">
        {asciiTime(now).join('\n')}
      </pre>
      <span className="font-mono text-[10px] leading-none">WIB</span>
    </div>
  );
}
