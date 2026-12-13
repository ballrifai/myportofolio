import { lazy, Suspense, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { projects } from '../logic/navigation.js';
import ProjectCards, { revealCard } from './ProjectCards.jsx';
import ProjectPreview from './ProjectPreview.jsx';
import SakuraCanvas from './SakuraCanvas.jsx';
import { randomStarColor } from '../logic/stars.js';
import aturDuitLu from '../assets/mockups/atur-duit-lu.svg';
import sigma from '../assets/mockups/sigma.svg';
import temperatureOverlay from '../assets/mockups/temperature-overlay.svg';

// Loaded apart, so three.js stays out of the main bundle.
const SakuraStars = lazy(() => import('./SakuraStars.jsx'));

const PROJECTS = [
  {
    kind: 'Web app',
    featured: true,
    summary: 'Track spending across cash, bank accounts and e-wallets.',
    description: 'A personal finance app for tracking wallets, transactions, installments, debts, and monthly budgets.',
    link: 'https://aturduitlu.vercel.app/',
    hook: "Payday was yesterday. Where'd it go?",
    images: [aturDuitLu, null, null],
    imageCaption: 'Interface mockup showing wallets and monthly budgets.',
    story: [
      { label: 'The problem', text: 'When money is spread across cash, bank accounts, and e-wallets, it’s hard to see what’s left in the monthly budget.' },
      { label: 'My role', text: 'I built the app and worked on reviewing and improving its security.' },
      { label: 'Technical choice', text: 'I paired a Flutter Web interface with a Supabase backend so people can record transactions and check their budgets in the same browser app.' },
    ],
  },
  {
    kind: 'Desktop app',
    summary: 'Find items and check stock in a minimarket warehouse.',
    description: 'A minimarket warehouse inventory app with item search, sorting, stock-out checks, and stock-taking.',
    hook: 'No more digging through the warehouse.',
    images: [sigma, null, null],
  },
  {
    kind: 'Windows tool',
    summary: 'Keep CPU and GPU temperatures in sight as you work.',
    description: 'A small Windows overlay that shows CPU and GPU temperatures on an Acer laptop, with a tray menu to move or close it.',
    hook: 'Laptop feeling spicy? Peek up top.',
    images: [temperatureOverlay, null, null],
    imageCaption: 'Illustration of the overlay with example temperature readings.',
    story: [
      { label: 'My role', text: 'I built the C++ overlay and used Windows COM/WMI to read temperatures through Acer’s built-in provider.' },
    ],
  },
].map((detail, i) => ({ ...detail, ...projects[i], stack: projects[i].stack.join(' · ') }));

export default function ProjectsSection({ opened, onOpen, onClose }) {
  const [selected, setSelected] = useState(null);
  const [hasStars, setHasStars] = useState(false);
  const [hinted, setHinted] = useState(-1); // the project whose star is under the mouse
  const cards = useRef([]);
  const paused = useRef(false);
  useLayoutEffect(() => { paused.current = opened !== null; }, [opened]);
  const projectPetals = useRef({ flowers: [], burst: [] });
  const hover = useRef(-1); // the card under the mouse, read by the sky's animation
  // Each star picks a new colour every time it falls; its card wears the same one.
  const [colors, setColors] = useState(() => PROJECTS.reduce((taken) => [...taken, randomStarColor(taken)], []));
  const recolor = useCallback((index, color) => setColors((old) => old.map((was, i) => (i === index ? color : was))), []);
  const previous = useRef(null);
  const origin = useRef(null);
  useLayoutEffect(() => {
    if (opened !== null) {
      setSelected(opened);
      revealCard(cards.current[opened]);
    } else if (previous.current !== null && location.hash === '#projects') {
      cards.current[previous.current]?.focus({ preventScroll: true });
    }
    origin.current = null;
    previous.current = opened;
  }, [opened]);
  const pickProject = useCallback((index) => {
    setSelected(index);
    revealCard(cards.current[index]);
  }, []);
  return (
    <section aria-labelledby="projects" className="bg-ink text-paper">
      <div className="relative h-svh min-h-[38rem]">
        <SakuraCanvas paused={paused} projectPetals={projectPetals}>
          <Suspense fallback={null}>
            <SakuraStars paused={paused} count={PROJECTS.length} selected={selected} cards={cards} hover={hover} projectPetals={projectPetals} onPick={pickProject} onHint={setHinted} onColor={recolor} onReady={setHasStars} />
          </Suspense>
        </SakuraCanvas>
        <div className="pointer-events-none absolute left-4 top-16 sm:left-8 xl:left-12 xl:top-24">
          <p className="mb-3 flex items-center gap-3 font-mono text-xs uppercase text-paper/60">
            02 / Selected work
            <span data-line aria-hidden="true" className="h-px w-16 origin-left bg-paper/40 sm:w-32" />
          </p>
          <h2 id="projects" tabIndex={-1} className="scroll-mt-[5.75rem] font-display text-4xl font-bold tracking-[-0.03em] xl:scroll-mt-[7.75rem] xl:text-6xl">
            Projects
          </h2>
          <p className="mt-2 text-sm text-paper/75">
            {hinted >= 0 ? (
              <span key={hinted} className="state-change inline-block font-semibold" style={{ color: colors[hinted] }}>{PROJECTS[hinted].name}</span>
            ) : selected === null && (
              <>
                <span className="min-[52rem]:hidden">{hasStars ? 'Swipe the cards or pick a star' : 'Swipe to browse projects'}</span>
                <span className="hidden min-[52rem]:inline">{hasStars ? 'Pick a star or a project' : 'Select a project to see more'}</span>
              </>
            )}
          </p>
        </div>
        <ProjectCards projects={PROJECTS} colors={colors} selected={selected} hinted={hinted} cards={cards} hover={hover} onPick={pickProject}
          onOpen={(index) => {
            setHinted(-1);
            origin.current = cards.current[index].getBoundingClientRect();
            onOpen(index);
          }} />
      </div>
      {opened !== null && <ProjectPreview project={PROJECTS[opened]} index={opened} origin={origin.current} color={colors[opened]} onOpen={onOpen} onClose={onClose} />}
    </section>
  );
}
