import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import ProjectCards from './ProjectCards.jsx';
import ProjectPreview from './ProjectPreview.jsx';
import SakuraCanvas from './SakuraCanvas.jsx';
import { randomStarColor } from '../logic/stars.js';
import aturDuitLu from '../assets/mockups/atur-duit-lu.svg';
import sigma from '../assets/mockups/sigma.svg';
import temperatureOverlay from '../assets/mockups/temperature-overlay.svg';

// Loaded apart, so three.js stays out of the main bundle.
const SakuraStars = lazy(() => import('./SakuraStars.jsx'));

// images: up to three, front first; a null shows a "coming soon" box. Swap in real screenshots here.
const PROJECTS = [
  {
    name: 'Atur Duit Lu',
    kind: 'Web app',
    featured: true,
    description: 'A personal finance app for tracking wallets, transactions, installments, debts, and monthly budgets.',
    stack: 'Flutter Web · Supabase',
    link: 'https://aturduitlu.vercel.app/',
    hook: "Payday was yesterday. Where'd it go?",
    images: [aturDuitLu],
    imageCaption: 'Interface mockup showing wallets and monthly budgets.',
    story: [
      { label: 'The problem', text: 'When money is spread across cash, bank accounts, and e-wallets, it’s hard to see what’s left in the monthly budget.' },
      { label: 'My role', text: 'I built the app and worked on reviewing and improving its security.' },
      { label: 'Technical choice', text: 'I paired a Flutter Web interface with a Supabase backend so people can record transactions and check their budgets in the same browser app.' },
    ],
  },
  {
    name: 'SIGMA',
    kind: 'Desktop app',
    description: 'A minimarket warehouse inventory app with item search, sorting, stock-out checks, and stock-taking.',
    stack: 'Java · MySQL',
    hook: 'No more digging through the warehouse.',
    images: [sigma, null, null],
  },
  {
    name: 'Temperature Overlay',
    kind: 'Windows tool',
    description: 'A small Windows overlay that shows CPU and GPU temperatures on an Acer laptop, with a tray menu to move or close it.',
    stack: 'C++ · Windows',
    hook: 'Laptop feeling spicy? Peek up top.',
    images: [temperatureOverlay],
    imageCaption: 'Illustration of the overlay with example temperature readings.',
    story: [
      { label: 'My role', text: 'I built the C++ overlay and used Windows COM/WMI to read temperatures through Acer’s built-in provider.' },
    ],
  },
];

export default function ProjectsSection() {
  const [selected, setSelected] = useState(null);
  const [hinted, setHinted] = useState(-1); // the project whose star is under the mouse
  const cards = useRef([]);
  const hover = useRef(-1); // the card under the mouse, read by the sky's animation
  // Each star picks a new colour every time it falls; its card wears the same one.
  const [colors, setColors] = useState(() => PROJECTS.reduce((taken) => [...taken, randomStarColor(taken)], []));
  const recolor = useCallback((index, color) => setColors((old) => old.map((was, i) => (i === index ? color : was))), []);
  const [opened, setOpened] = useState(null); // the project shown in the preview
  return (
    <section aria-labelledby="projects" className="bg-ink text-paper">
      <div className="relative h-svh min-h-128">
        <SakuraCanvas>
          <Suspense fallback={null}>
            <SakuraStars count={PROJECTS.length} selected={selected} cards={cards} hover={hover} onPick={setSelected} onHint={setHinted} onColor={recolor} />
          </Suspense>
        </SakuraCanvas>
        <ProjectCards projects={PROJECTS} colors={colors} selected={selected} hinted={hinted} cards={cards} hover={hover} onPick={setSelected} onOpen={setOpened} />
        <div className="pointer-events-none absolute left-4 top-16 sm:left-12 sm:top-24">
          <p className="mb-3 flex items-center gap-3 font-mono text-xs uppercase text-paper/60">
            02 / Selected work
            <span data-line aria-hidden="true" className="h-px w-16 origin-left bg-paper/40 sm:w-32" />
          </p>
          <h2 id="projects" tabIndex={-1} className="font-display text-4xl font-bold tracking-[-0.03em] focus-visible:outline-2 focus-visible:outline-offset-4 sm:text-6xl">
            Projects
          </h2>
          {/* Goes once a project has been picked. */}
          <p className={`mt-2 text-sm text-paper/70 transition-opacity duration-500 ${selected === null ? '' : 'opacity-0'}`}>
            Pick a star or a project
          </p>
        </div>
      </div>
      {opened !== null && <ProjectPreview project={PROJECTS[opened]} index={opened} color={colors[opened]} onClose={() => setOpened(null)} />}
    </section>
  );
}
