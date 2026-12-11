import { useEffect, useRef, useState } from 'react';
import useMagnet from './useMagnet.js';

// Where each picture of the stack sits: in front, peeking right, peeking left.
const PLACES = ['z-10', 'translate-x-[22%] scale-[0.82] opacity-50', '-translate-x-[22%] scale-[0.82] opacity-50'];

// Up to three screenshots; without them, labelled boxes. Pick one behind to bring it forward.
function Gallery({ name, images = [], caption }) {
  const [front, setFront] = useState(0);
  if (images.length === 1 && images[0]) {
    return (
      <figure className="gallery">
        <img src={images[0]} alt={name + ' interface'} className="aspect-16/10 w-full rounded-xl border border-paper/10 bg-raised object-contain" />
        {caption && <figcaption className="mt-2 text-sm text-paper/65">{caption}</figcaption>}
      </figure>
    );
  }
  const shots = images.length ? images.slice(0, 3) : [null, null, null];
  return (
    <div className="gallery relative aspect-16/10 w-full">
      {shots.map((src, i) => {
        const place = (i - front + shots.length) % shots.length;
        return (
          <button
            key={src ?? i}
            type="button"
            aria-label={`Show ${name} screenshot ${i + 1}`}
            aria-current={place === 0}
            onClick={() => setFront(i)}
            className={`absolute left-[12%] top-0 grid h-full w-[76%] cursor-pointer place-items-center overflow-hidden rounded-xl border border-paper/10 bg-raised text-sm text-paper/65 transition-[translate,scale,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-paper motion-reduce:transition-none ${PLACES[place]}`}
          >
            {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : `Screenshot ${i + 1} coming soon`}
          </button>
        );
      })}
    </div>
  );
}

// A native modal dialog: Escape, focus trapping and focus return come with it.
export default function ProjectPreview({ project, index, color, onClose }) {
  const ref = useRef(null);
  const magnet = useMagnet();
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);
  const { name, kind, description, stack, hook, link, github, images, featured, imageCaption, story } = project;
  const close = () => ref.current.close();

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      aria-labelledby="preview-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      className="preview m-auto max-h-[88svh] w-[min(72rem,92vw)] max-w-none overflow-auto rounded-[20px] border border-paper/10 bg-surface p-0 text-paper"
    >
      <div className="relative px-8 py-16">
        <button type="button" onClick={close} aria-label="Close preview" className="absolute right-3 top-3 grid size-11 cursor-pointer place-items-center rounded-lg text-2xl leading-none text-paper/65 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-2 focus-visible:outline-paper">
          ×
        </button>
        <div className={story
          ? 'grid items-start gap-8 lg:grid-cols-[1fr_1.6fr_1fr]'
          : 'grid items-center gap-8 md:grid-cols-[1fr_1.6fr_1fr]'}>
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
                Live demo ↗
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
