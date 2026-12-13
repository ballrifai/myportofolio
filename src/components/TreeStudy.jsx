import { useState } from 'react';
import { projectHash, projects } from '../logic/navigation.js';
import SakuraCanvas from './SakuraCanvas.jsx';

const stages = [
  ['Points', 'I project the trunk and canopy from 3D onto a flat grid.'],
  ['ASCII', 'The nearest point in each cell wins. Its brightness picks a character.'],
  ['Blossoms', 'Blue glyphs shade the petals. Warmer tones bring out the branches.'],
  ['Stars', 'Each star opens a project. Pick one to try it.'],
];
const positions = [
  { left: '30%', top: '32%', color: '#ffd479' },
  { left: '52%', top: '16%', color: '#7fe3ff' },
  { left: '71%', top: '46%', color: '#c3a6ff' },
];

export default function TreeStudy() {
  const [phase, setPhase] = useState(0);
  const [stage, description] = stages[phase];
  return (
    <figure className="tree-study mx-auto flex flex-col w-full max-w-lg">
      <div className="grid grid-cols-4 border-t border-paper/25" role="group" aria-label="Tree construction">
        {stages.map(([name], i) => (
          <button key={name} type="button" aria-pressed={phase === i} onClick={() => setPhase(i)}
            className="min-h-11 cursor-pointer border-t-2 border-transparent font-mono text-[11px] text-paper/70 hover:text-paper focus-visible:outline-2 aria-pressed:border-[#8bc6ff] aria-pressed:text-[#a9d7ff] motion-safe:transition-colors sm:text-sm">
            {name}
          </button>
        ))}
      </div>
      <div className="relative order-first h-[clamp(10rem,27svh,19rem)] md:h-[clamp(15rem,37svh,21rem)]">
        <SakuraCanvas illustration={stage} />
        {stage === 'Stars' && projects.map(({ name }, i) => (
          <a key={name} href={'/' + projectHash(i)} style={positions[i]} aria-label={'Open ' + name}
            className="group absolute grid size-11 -translate-1/2 place-items-center rounded-full text-3xl focus-visible:outline-2">
            <span aria-hidden="true" className="[text-shadow:0_0_10px_currentColor]">✦</span>
            <span className="absolute top-full z-10 hidden w-max rounded bg-ink px-2 py-1 text-xs text-paper group-hover:block group-focus-visible:block">{name}</span>
          </a>
        ))}
      </div>
      <figcaption aria-live="polite" className="min-h-10 text-center text-[13px] leading-5 text-paper/80 sm:text-sm">
        <span key={stage} className="state-change inline-block">{description}</span>
      </figcaption>
    </figure>
  );
}
