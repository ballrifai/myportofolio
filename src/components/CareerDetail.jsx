import { useEffect, useRef, useState } from 'react';

// Where each photo sits: in front, peeking right, peeking left (as in the project cards).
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

// A list under a small label; nothing is drawn while there is nothing to list.
function Block({ label, children }) {
  return (
    <div className="mt-8">
      <p className="font-mono text-xs uppercase text-ink/60">{label}</p>
      {children}
    </div>
  );
}

// One row of Career & Educational Journey, opened. Built like the project preview (a native modal
// dialog, so Escape, the focus trap and returning focus come with it), but in the paper colours of its section.
export default function CareerDetail({ item, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);
  const { title, kind, now, facts, about, activities = [], outcomes = [], photos = [] } = item;
  const close = () => ref.current.close();

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      aria-labelledby="career-detail-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="preview m-auto max-h-[88svh] w-[min(44rem,92vw)] max-w-none overflow-auto rounded-[20px] border border-ink/10 bg-paper p-0 text-ink"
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
        {about && (
          <Block label="What we do">
            <p className="mt-3 leading-relaxed text-ink/80">{about}</p>
          </Block>
        )}
        {activities.length > 0 && (
          <Block label="Activities">
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink/80">{activities.map((text) => <li key={text}>{text}</li>)}</ul>
          </Block>
        )}
        {outcomes.length > 0 && (
          <Block label="What I gained">
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-ink/80">{outcomes.map((text) => <li key={text}>{text}</li>)}</ul>
          </Block>
        )}
        <Block label="Photos">
          <Photos photos={photos} />
        </Block>
      </div>
    </dialog>
  );
}
