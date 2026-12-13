import { projectHash, projects } from '../logic/navigation.js';

const work = [
  { name: 'ballR', stack: ['JavaScript', 'React', 'Three.js', 'GSAP', 'Canvas'], href: import.meta.env.BASE_URL + 'more.html#motion' },
  ...projects.map((project, i) => ({ ...project, href: projectHash(i) })),
];

export default function Skills({ onNavigate }) {
  return (
    <section aria-labelledby="skills-title" className="mt-14 sm:mt-24">
      <h2 id="skills-title" data-reveal className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Skills &amp; tools</h2>
      <ul className="mt-6 border-t border-ink/20">
        {work.map(({ name, stack, href }) => (
          <li key={name} data-reveal className="border-b border-ink/15">
            <a href={href} onClick={href.startsWith('#') ? onNavigate : undefined}
              className="group grid gap-1 py-4 focus-visible:outline-2 focus-visible:outline-offset-4 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-6 sm:py-5">
              <span className="font-display text-lg font-semibold leading-snug tracking-tight sm:text-xl">{stack.join(', ')}</span>
              <span className="flex items-center justify-between gap-4 text-sm font-semibold text-[#47592c] group-hover:underline">
                {name} <span aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
