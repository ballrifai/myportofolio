import { useRef, useState } from 'react';

const control = 'min-h-11 cursor-pointer rounded-lg bg-[#b4d9ff] px-4 text-sm font-semibold text-[#102339] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper';

export function BudgetExample() {
  const [logged, setLogged] = useState(false);
  const spent = logged ? 18 : 0;
  return (
    <div className="rounded-xl border border-white/10 bg-[#192232] p-5 text-[#f3f7ff] sm:p-8">
      <p className="font-mono text-xs uppercase tracking-wide text-[#b4d9ff]">Monthly food budget</p>
      <div aria-live="polite" aria-atomic="true">
        <p className="mt-2 text-sm text-[#bfcede]">
          <strong className="mr-1 font-display text-4xl tracking-tight text-white sm:text-5xl">Rp {90 - spent}k</strong> left of Rp 300k
        </p>
        <div aria-hidden="true" className="my-4 h-2 overflow-hidden rounded-full bg-white/15">
          <div className="h-full bg-[#85bcf0] motion-safe:transition-[width]" style={{ width: (210 + spent) / 3 + '%' }} />
        </div>
        <p className="flex justify-between text-sm text-[#bfcede]">Cash balance <span className="font-semibold tabular-nums text-white">Rp {240 - spent}k</span></p>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4">
        <p className="text-sm">Lunch · Rp 18k</p>
        <button type="button" className={control} onClick={() => setLogged(!logged)}>{logged ? 'Undo lunch' : 'Log lunch'}</button>
      </div>
    </div>
  );
}

export function OverlayExample() {
  const tray = useRef(null);
  const [menu, setMenu] = useState(false);
  const [right, setRight] = useState(false);
  return (
    <div className="relative flex min-h-64 flex-col justify-between overflow-hidden rounded-xl border border-white/15 bg-[#162237]">
      <svg aria-hidden="true" viewBox="0 0 480 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <circle cx="134" cy="122" r="38" fill="#a1bde1" />
        <path d="M0 210L135 117L184 149L290 79L480 214V260H0Z" fill="#436897" />
        <path d="M0 154L55 135L217 201L384 102L480 130V260H0Z" fill="#2b486b" />
        <path d="M0 222L133 165L292 214L480 165V260H0Z" fill="#182e49" />
      </svg>
      <p className="relative m-4 w-fit rounded-md bg-black/80 px-3 py-2 font-mono text-sm motion-safe:transition-[left,translate] motion-safe:duration-500"
        style={{ left: right ? 'calc(100% - 2rem)' : '0', translate: right ? '-100%' : '0' }}>
        <span className="text-[#90e7b0]">CPU 65°C</span> · <span className="text-[#ffc591]">GPU 58°C</span>
        <span className="sr-only" aria-live="polite">{right ? 'Top right' : 'Top left'}</span>
      </p>
      <div className="relative flex items-center justify-end gap-3 bg-[#101928] px-3 py-1 text-sm">
        <button ref={tray} className="min-h-11 cursor-pointer px-2 text-[#b4d9ff] hover:underline" type="button"
          aria-expanded={menu} onClick={() => setMenu(!menu)}>Tray menu {menu ? '⌄' : '⌃'}</button>
        {menu && (
          <button className={control + ' absolute right-3 bottom-full mb-1'} type="button"
            onClick={() => {
              tray.current.focus({ preventScroll: true });
              setRight(!right);
              setMenu(false);
            }}>Move overlay {right ? 'left' : 'right'}</button>
        )}
        <span className="font-mono text-xs">14:32</span>
      </div>
    </div>
  );
}
