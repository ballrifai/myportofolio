import { INTRO_LINKS } from '../logic/timeline.js';

const roll = 'block transition-[translate] duration-300 ease-out group-hover:-translate-y-full group-focus-visible:-translate-y-full motion-reduce:transition-none';

export default function Header({ onNavigate }) {
  return (
    <nav aria-label="Portfolio navigation" className="club-nav fixed inset-x-0 top-0 z-20 flex h-12 px-[var(--gutter)] items-center justify-between gap-1 whitespace-nowrap font-bold">
      {['Home', ...INTRO_LINKS].map((label) => (
        <a key={label} href={`#${label.toLowerCase()}`} onClick={onNavigate}
          className="nav-link group relative inline-flex min-h-11 min-w-11 items-center justify-center uppercase focus-visible:outline-2 focus-visible:outline-offset-2">
          {/* On hover the label rolls up and a copy slides in from below. */}
          <span className="relative block overflow-hidden">
            <span className={roll}>{label}</span>
            <span aria-hidden="true" className={`absolute inset-x-0 top-full ${roll}`}>{label}</span>
          </span>
        </a>
      ))}
    </nav>
  );
}
