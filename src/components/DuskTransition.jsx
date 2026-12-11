// [left %, top %, delay s] for each drifting petal.
const PETALS = [
  [6, 30, 0], [15, 52, 3.1], [27, 38, 5.4], [36, 60, 1.6], [48, 33, 4.2],
  [55, 55, 6.3], [64, 42, 2.4], [73, 28, 5], [82, 58, 0.8], [90, 40, 3.8],
];

export function Petals() {
  return PETALS.map(([left, top, delay]) => (
    <span key={left} aria-hidden="true" className="petal" style={{ left: `${left}%`, top: `${top}%`, animationDelay: `-${delay}s` }} />
  ));
}

export default function DuskTransition() {
  return (
    <div className="dusk" aria-hidden="true">
      <Petals />
    </div>
  );
}
