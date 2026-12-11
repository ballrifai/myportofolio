import { HEADLINE_LEFT, HEADLINE_RIGHT, INTRO_STANZAS } from '../logic/timeline.js';

function HeadlinePart({ children, side }) {
  return (
    <span aria-hidden="true" className={`headline-part headline-${side} absolute left-0 top-0 whitespace-nowrap`}>
      {Array.from(children, (letter, i) => letter === ' ' ? ' ' : <span key={i} className="letter inline-block">{letter}</span>)}
    </span>
  );
}

export default function IntroSection() {
  return (
    <section aria-labelledby="intro-title" className="intro absolute inset-0 z-10 text-paper">
      <h1 id="intro-title" lang="en" tabIndex={-1} className="headline absolute inset-x-[var(--gutter)] font-display font-bold leading-[0.96] tracking-[-0.04em]">
        <span className="sr-only">{HEADLINE_LEFT} {HEADLINE_RIGHT}</span>
        <HeadlinePart side="left">{HEADLINE_LEFT}</HeadlinePart>
        <span className="headline-space invisible absolute" aria-hidden="true">&nbsp;</span>
        <HeadlinePart side="right">{HEADLINE_RIGHT}</HeadlinePart>
      </h1>
      <div className="narration absolute left-[var(--gutter)] flex flex-col">
        {INTRO_STANZAS.map((lines, stanza) => (
          <p key={stanza}>
            <span className="sr-only">{lines.join(' ')}</span>
            <span aria-hidden="true">
              {lines.map((line, lineIndex) => (
                <span className="block" key={lineIndex}>
                  {line.split(' ').map((word, index) => (
                    <span key={index}>{index > 0 ? ' ' : ''}<span className="word inline-block">{word}</span></span>
                  ))}
                </span>
              ))}
            </span>
          </p>
        ))}
      </div>
    </section>
  );
}
