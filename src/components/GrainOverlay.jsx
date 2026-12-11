export default function GrainOverlay() {
  return (
    <div aria-hidden="true" className="paper-bands pointer-events-none fixed inset-0 z-10">
      <svg className="paper-grain block size-full" xmlns="http://www.w3.org/2000/svg">
        <filter id="paper-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.79" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#paper-grain)" />
      </svg>
    </div>
  );
}
