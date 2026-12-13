import { useEffect, useState } from 'react';
import { loaderFinished } from './Loader.jsx';

export default function Wordmark() {
  // The scroll hint waits for the confetti to finish rising, then hides as soon as the page leaves the top.
  const [hint, setHint] = useState(false);
  useEffect(() => {
    let timer;
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2000;
    loaderFinished.then(() => { timer = setTimeout(() => setHint(true), delay); });
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
    <div aria-hidden="true" className="scroll-hint pointer-events-none absolute inset-x-[var(--gutter)] top-14 z-10 flex justify-between gap-4 font-mono text-[10px] uppercase text-[#5c6b3c] sm:text-xs">
      <span>©2026 · Indonesia</span>
      <span>Informatics student</span>
    </div>
    <div className="wordmark pointer-events-none absolute bottom-3.5 left-1/2 z-10 -translate-x-1/2">
      <svg viewBox="0 0 905 101" role="img" aria-label="Iqbal Rifa'i" className="mx-auto block w-full">
        <path fillRule="evenodd" d="M0 0H34V101H0ZM44 0H132V101H44ZM76 26V75H100V26ZM95 62H117L139 101H111ZM149 0H217L235 16V40L225 50L237 61V85L219 101H149ZM181 23V40H202V23ZM181 61V78H204V61ZM259 0H325L337 101H306V79H278V101H247ZM281 24V52H303V24ZM347 0H379V73H429V101H347ZM471 0H539L558 18V47L542 62L564 101H528L510 68H503V101H471ZM503 24V44H526V24ZM574 0H608V101H574ZM618 0H704V28H650V41H695V66H650V101H618ZM726 0H792L804 101H773V79H745V101H714ZM748 24V52H770V24ZM826 0H849L839 28H819ZM871 0H905V101H871Z" />
      </svg>
      <div aria-hidden="true" className={`absolute bottom-full left-1/2 mb-[clamp(1rem,5svh,3rem)] -translate-x-1/2 transition-opacity duration-700 ${hint ? 'opacity-100' : 'opacity-0'}`}>
        <div className="scroll-hint flex flex-col items-center gap-2 whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.2em] text-[#687447]">
          <span className="mb-2 font-sans text-sm font-medium normal-case tracking-normal text-[#47592c] sm:mb-4 sm:text-lg">I build web apps and Windows tools.</span>
          Scroll to explore
          <span className="scroll-hint-line block h-8 w-px overflow-hidden bg-[#687447]/20"><span className="block h-1/2 w-full bg-[#687447]" /></span>
          <svg viewBox="0 0 10 5" className="-mt-2 w-2.5 overflow-visible" fill="none" stroke="#687447" strokeWidth="1"><path d="M0.5 0.5 5 4.5 9.5 0.5" /></svg>
        </div>
      </div>
    </div>
    </>
  );
}
