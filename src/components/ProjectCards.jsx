// Scroll just the strip, so a star never pulls the entire page along with it.
export function revealCard(card) {
  const deck = card.closest('.deck');
  if (deck.scrollWidth <= deck.clientWidth) return;
  const { left, width } = card.getBoundingClientRect();
  // Absolute positions avoid a fractional scrollBy snapping to the adjacent card.
  deck.scrollTo({
    left: deck.scrollLeft + left - deck.getBoundingClientRect().left + (width - deck.clientWidth) / 2,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
}

export default function ProjectCards({ projects, colors, selected, hinted, cards, hover, onPick, onOpen }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
      <ul className="deck pointer-events-auto flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain px-6 py-6 lg:px-8 lg:py-8">
        {projects.map(({ name, kind, stack, summary, featured }, i) => (
          <li key={name} className="shrink-0 snap-center" style={{ '--from': (projects.length - 1) / 2 - i }}>
            <button
              type="button"
              ref={(element) => { cards.current[i] = element; }}
              aria-haspopup={selected === i ? 'dialog' : undefined}
              aria-pressed={selected === i}
              data-selected={selected === i}
              data-hint={hinted === i}
              style={{ '--star': colors[i] }}
              onPointerEnter={() => { hover.current = i; }}
              onPointerLeave={() => { hover.current = -1; }}
              onFocus={(event) => {
                hover.current = i;
                // Don't slide the button away from a finger between pointerdown and click.
                if (event.currentTarget.matches(':focus-visible')) revealCard(event.currentTarget);
              }}
              onBlur={() => { hover.current = -1; }}
              onClick={() => selected === i ? onOpen(i) : onPick(i)}
              className="holo group relative flex min-h-[13rem] w-(--card-width) flex-col rounded-2xl border border-paper/20 bg-surface/90 px-5 py-4 text-left backdrop-blur-sm transition-[border-color,background-color,translate] hover:border-paper/50 hover:bg-raised data-[hint=true]:border-(--star) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper data-[selected=true]:border-(--star) data-[selected=true]:bg-raised motion-safe:data-[selected=true]:-translate-y-1 motion-reduce:transition-none"
            >
              <span aria-hidden="true" className="absolute -left-3 -top-4 text-4xl leading-none text-(--star) opacity-0 group-data-[selected=true]:opacity-100 motion-safe:group-data-[selected=true]:delay-700">✦</span>
              <span className="flex w-full items-center justify-between font-mono text-[11px] uppercase text-paper/65">
                {kind}
                {featured && <span className="text-olive-text">Featured</span>}
              </span>
              <span className="mt-2 font-display text-xl font-semibold leading-tight tracking-tight">{name}</span>
              <span className="mt-1.5 text-sm leading-5 text-paper/80">{summary}</span>
              <span className="mt-auto mb-3 pt-2 font-mono text-xs text-olive-text">{stack}</span>
              <span className="flex w-full items-center justify-between border-t border-paper/15 pt-2 text-sm font-semibold group-data-[selected=true]:text-(--star)">
                {selected === i ? 'View project' : 'Select project'}
                {selected === i ? (
                  <span className="project-hint text-xs font-medium text-paper">
                    <span className="group-focus-visible:hidden">
                      <span className="pointer-coarse:hidden">Click again</span>
                      <span className="hidden pointer-coarse:inline">Tap again</span>
                    </span>
                    <span className="hidden group-focus-visible:inline">Press Enter again</span>
                  </span>
                ) : (
                  <span aria-hidden="true" className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1">→</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
