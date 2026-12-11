// From LinkedIn, newest first.
const ITEMS = [
  { year: '2026 – now', title: 'Programming Concept Practicum Lab Assistant', place: 'Universitas Sebelas Maret', kind: 'Career' },
  { year: '2025 – now', title: 'Informatics', place: 'Universitas Sebelas Maret', kind: 'Education' },
  { year: '2022 – 2025', title: 'High school', place: 'SMAN 9 Bekasi', kind: 'Education' },
];

export default function ExperienceSection() {
  return (
    <section aria-labelledby="experience-title" className="flex min-h-svh flex-col justify-center bg-paper px-6 py-24 text-ink">
      <div className="mx-auto w-full max-w-3xl">
        <h2 id="experience-title" data-reveal className="font-display text-4xl font-bold tracking-[-0.03em] sm:text-6xl">Career &amp; Educational Journey</h2>
        <ol className="mt-10 border-t border-ink/15">
          {ITEMS.map(({ year, title, place, kind }) => (
            <li key={title} data-reveal className="grid gap-1 border-b border-ink/15 py-6 sm:grid-cols-[9rem_1fr] sm:gap-6">
              <p className="font-mono text-xs uppercase text-ink/60 sm:pt-1.5">{year}</p>
              <div>
                <h3 className="font-display text-xl font-semibold leading-tight sm:text-2xl">{title}</h3>
                <p className="mt-1 text-sm text-ink/70">{place}</p>
                <p className="mt-2 font-mono text-[11px] uppercase text-ink/60">{kind}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
