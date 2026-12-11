import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Hand-offs between the sections, tied to the scroll so they play both ways. Only children and
// clip-paths move: App.jsx measures the sections' own boxes. Returns a function that undoes it all.
export function setupTransitions(root) {
  const q = (selector) => root.querySelector(selector);
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const projects = q('section[aria-labelledby="projects"]');
    const contact = q('section[aria-labelledby="contact"]');
    const scrub = (trigger, start, end) => gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger, start, end, scrub: true } });

    // Career & Educational Journey: each row draws its line down to the next row's dot, and a dot
    // fills as the scroll reaches it. Without this the line is complete and the dots are filled.
    const journey = q('.journey');
    if (journey) {
      journey.classList.add('journey-live');
      journey.querySelectorAll('.journey-row').forEach((row) => {
        const dot = row.querySelector('.journey-dot');
        ScrollTrigger.create({ trigger: dot, start: 'center 60%', toggleClass: { targets: dot, className: 'is-lit' } });
        const fill = row.querySelector('.journey-fill');
        if (fill) {
          gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none',
            scrollTrigger: { trigger: dot, start: 'center 60%', end: () => `+=${row.offsetHeight}`, scrub: true, invalidateOnRefresh: true } });
        }
      });
    }

    // "Selected work": the rule draws itself, then the heading comes up from behind a mask.
    scrub(projects, 'top 85%', 'top 5%')
      .fromTo(projects.querySelector('[data-line]'), { scaleX: 0 }, { scaleX: 1 }, 0)
      .fromTo(projects.querySelector('#projects'), { clipPath: 'inset(100% -5% -15% -5%)', y: 48 }, { clipPath: 'inset(-15% -5% -15% -5%)', y: 0 }, 0.15)
      // The hint under the heading travels with it, so the two never overlap. Its opacity stays with React.
      .fromTo(projects.querySelector('#projects + p'), { y: 48 }, { y: 0 }, 0.15);

    // Contact opens from a rounded card to the whole screen, and its headline rises letter by letter.
    scrub(contact, 'top bottom', 'top 10%')
      .fromTo(contact, { clipPath: 'inset(8% 4% 0% 4% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, 0);
    scrub(contact, 'top 65%', 'top 5%')
      .fromTo(contact.querySelectorAll('.rise-letter'), { yPercent: 120 }, { yPercent: 0, stagger: 0.05 }, 0);
    return () => journey?.classList.remove('journey-live');
  });
  return () => media.revert();
}
