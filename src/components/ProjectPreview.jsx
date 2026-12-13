import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import useMagnet from './useMagnet.js';

// Where each picture of the stack sits: in front, peeking right, peeking left.
const PLACES = ['z-10', 'translate-x-[22%] scale-[0.82] opacity-50', '-translate-x-[22%] scale-[0.82] opacity-50'];

// Up to three screenshots; a null shows a labelled box. Swipe, drag or click one behind to bring it forward.
function Gallery({ name, images, caption }) {
  const [front, setFront] = useState(0);
  const start = useRef(null);
  const count = images.length;
  return (
    <div className="gallery min-w-0">
      <div
        className="relative aspect-16/10 w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={(event) => { start.current = event.clientX; }}
        onPointerMove={(event) => {
          // Capturing once it is clearly a drag also keeps the release from counting as a click.
          if (start.current !== null && Math.abs(event.clientX - start.current) > 10) event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={(event) => {
          const moved = start.current === null ? 0 : event.clientX - start.current;
          start.current = null;
          if (Math.abs(moved) > 40) setFront((front + (moved < 0 ? 1 : count - 1)) % count);
        }}
        onPointerCancel={() => { start.current = null; }}
      >
        {images.map((src, i) => {
          const place = (i - front + count) % count;
          return (
            <button
              key={i}
              type="button"
              aria-label={`Show ${name} screenshot ${i + 1}`}
              aria-current={place === 0}
              onClick={() => setFront(i)}
              className={`absolute left-[12%] top-0 grid h-full w-[76%] cursor-[inherit] place-items-center overflow-hidden rounded-xl border border-paper/10 bg-raised text-sm text-paper/65 transition-[translate,scale,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-paper motion-reduce:transition-none ${PLACES[place]}`}
            >
              {src ? <img src={src} alt="" draggable={false} className="h-full w-full object-cover" /> : `Screenshot ${i + 1} coming soon`}
            </button>
          );
        })}
      </div>
      {/* Kept in the layout on the other slides, so nothing jumps. */}
      {caption && <p className={`mt-2 text-sm text-paper/65 ${front === 0 ? '' : 'invisible'}`}>{caption}</p>}
    </div>
  );
}

// A native modal dialog: Escape, focus trapping and focus return come with it.
export default function ProjectPreview({ project, index, origin, color, onClose }) {
  const ref = useRef(null);
  const magnet = useMagnet();
  const from = useRef(origin);
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    const rect = from.current;
    if (!rect || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Start at the card's real position, including the deck's horizontal offset.
    const end = dialog.getBoundingClientRect();
    const dx = rect.left + rect.width / 2 - end.left - end.width / 2;
    const dy = rect.top + rect.height / 2 - end.top - end.height / 2;
    dialog.animate([
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + rect.width / end.width + ',' + rect.height / end.height + ')', opacity: 0.25 },
      { transform: 'none', opacity: 1 },
    ], { duration: 320, easing: 'cubic-bezier(.2,.75,.2,1)' });
  }, []);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = project.name + ' | Iqbal Rifa’i';
    return () => { document.title = previousTitle; };
  }, [project.name]);
  const { name, kind, description, stack, hook, link, github, images, featured, imageCaption, story } = project;
  const close = () => ref.current.close();

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      aria-labelledby="preview-title"
      onClose={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="preview project-dialog m-auto max-h-[88svh] w-[min(72rem,92vw)] max-w-none overflow-auto rounded-[20px] border border-paper/10 bg-surface p-0 text-paper [scrollbar-width:none]"
    >
      <div className="relative px-8 py-16">
        <button type="button" onClick={close} aria-label="Close preview" className="absolute right-3 top-3 grid size-11 cursor-pointer place-items-center rounded-lg text-2xl leading-none text-paper/65 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-2 focus-visible:outline-paper">
          ×
        </button>
        <div className="grid items-center gap-8 md:grid-cols-[1fr_1.6fr_1fr]">
          <div>
            {/* The same colour as the project's star. */}
            <span aria-hidden="true" className="text-2xl leading-none" style={{ color }}>✦</span>
            <p className="mt-3 font-mono text-xs uppercase text-paper/65">
              {featured ? 'Featured project' : `0${index + 1}`} · {kind}
            </p>
            <h3 id="preview-title" className="mt-3 font-display text-3xl font-semibold leading-tight">{name}</h3>
            <p className="mt-4 font-mono text-xs uppercase text-paper/50">What it does</p>
            <p className="mt-1 leading-relaxed text-paper/65">{description}</p>
            <p className="mt-4 font-mono text-xs text-olive-text">{stack}</p>
            {link && (
              <a ref={magnet} href={link} target="_blank" rel="noreferrer" className="mt-6 inline-flex h-11 items-center rounded-lg bg-paper px-5 font-semibold text-ink transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper">
                Open app ↗
              </a>
            )}
          </div>
          <Gallery name={name} images={images} caption={imageCaption} />
          <div>
            <p className="font-display text-2xl leading-snug">{hook}</p>
            {story && (
              <dl className="mt-5 space-y-4">
                {story.map(({ label, text }) => (
                  <div key={label}>
                    <dt className="font-mono text-xs uppercase text-olive-text">{label}</dt>
                    <dd className="mt-1 text-sm leading-relaxed text-paper/65">{text}</dd>
                  </div>
                ))}
              </dl>
            )}
            {github && (
              <a href={github} target="_blank" rel="noreferrer" className="mt-6 inline-block py-2 underline underline-offset-4">
                GitHub ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
