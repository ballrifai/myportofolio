import { useEffect, useRef, useState } from 'react';

function LoopExample() {
  const [step, setStep] = useState(0);
  const total = step * (step + 1) / 2;
  return (
    <div className="mt-4 max-w-lg border-l-2 border-[#687447] pl-4">
      <p className="font-mono text-xs uppercase tracking-wide text-[#47592c]">Example exercise · Trace a C loop</p>
      <pre className="mt-3 font-mono text-[13px] leading-relaxed">{'int sum = 0;\nfor (int i = 1; i <= 3; i++) {\n    sum += i;\n}'}</pre>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button type="button" onClick={() => setStep((step + 1) % 4)}
          className="min-h-11 cursor-pointer rounded-lg bg-ink px-4 text-sm font-semibold text-paper hover:bg-[#47592c] focus-visible:outline-2 focus-visible:outline-offset-2">
          {step === 3 ? 'Reset' : 'Step through'}
        </button>
        <output aria-live="polite" className="font-mono text-sm">{step ? (total - step) + ' + ' + step + ' = ' + total : 'sum = 0'}</output>
      </div>
    </div>
  );
}

// The short version, opened under the row itself: the text, then the loop exercise or a link.
export function CareerExpand({ action, detail, example, link, onNavigate }) {
  return (
    <details className="group mt-1">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-3 text-sm font-semibold text-[#47592c] underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="group-hover:underline group-open:hidden">{action}</span>
        <span className="hidden group-hover:underline group-open:inline">Show less</span>
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeWidth="2">
          <path d="M2 8h12" /><path d="M8 2v12" className="origin-center group-open:scale-y-0 motion-safe:transition-transform" />
        </svg>
      </summary>
      <p className="max-w-[54ch] pb-1 text-[15px] leading-relaxed text-ink/80">{detail}</p>
      {example === 'loop' && <LoopExample />}
      {link && <a href={link.href} onClick={onNavigate} className="inline-flex min-h-11 items-center text-sm font-semibold text-[#47592c] underline underline-offset-4">{link.label}</a>}
    </details>
  );
}

// Where each photo sits: in front, peeking right, peeking left.
const PLACES = ['z-10', 'translate-x-[22%] scale-[0.82] brightness-95', '-translate-x-[22%] scale-[0.82] brightness-95'];

// Up to three photos; without them, three labelled boxes. Click one behind to bring it forward.
function Photos({ photos }) {
  const [front, setFront] = useState(0);
  const shots = photos.length ? photos.slice(0, 3) : [null, null, null];
  return (
    <>
      <div className="relative mt-3 aspect-16/10 w-full">
        {shots.map((shot, i) => {
          const place = (i - front + shots.length) % shots.length;
          return (
            <button key={shot?.src ?? i} type="button" aria-label={`Show photo ${i + 1}`} aria-current={place === 0} onClick={() => setFront(i)}
              className={`absolute left-[12%] top-0 grid h-full w-[76%] cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-ink/25 bg-paper text-sm text-ink/60 transition-[translate,scale,filter] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-ink motion-reduce:transition-none ${shot ? 'border-solid border-ink/10' : ''} ${PLACES[place]}`}>
              {shot ? <img src={shot.src} alt={shot.caption} className="h-full w-full object-cover" /> : 'Photo coming soon'}
            </button>
          );
        })}
      </div>
      {photos[front]?.caption && <p className="mt-3 text-sm text-ink/70">{photos[front].caption}</p>}
    </>
  );
}

// One Career & Education row, opened: a native modal, so Escape, the focus trap and returning focus come with it.
export default function CareerDetail({ item, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);
  const { title, kind, now, facts, photos = [] } = item;
  const close = () => ref.current.close();

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      aria-labelledby="career-detail-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="preview career-dialog m-auto max-h-[88svh] w-[min(44rem,92vw)] max-w-none overflow-auto rounded-[20px] border border-ink/10 bg-paper p-0 text-ink"
    >
      <div className="relative px-6 py-14 sm:px-10">
        <button type="button" onClick={close} aria-label="Close detail" className="absolute right-3 top-3 grid size-11 cursor-pointer place-items-center rounded-lg text-2xl leading-none text-ink/60 transition-colors hover:bg-ink/10 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">
          ×
        </button>
        {/* The same dot as on the timeline: round for work, square for school. */}
        <span aria-hidden="true" data-kind={kind} className="detail-dot" />
        <p className="mt-4 font-mono text-xs uppercase text-ink/60">{kind}{now && ' · Now'}</p>
        <h3 id="career-detail-title" className="mt-3 font-display text-3xl font-semibold leading-tight">{title}</h3>
        <dl className="mt-6 grid gap-x-6 gap-y-3 border-t border-ink/15 pt-6 sm:grid-cols-[6rem_1fr]">
          {facts.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="font-mono text-xs uppercase text-ink/60 sm:pt-0.5">{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-8">
          <p className="font-mono text-xs uppercase text-ink/60">Photos</p>
          <Photos photos={photos} />
        </div>
      </div>
    </dialog>
  );
}
