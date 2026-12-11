import { useEffect, useRef } from 'react';
import { pose } from '../logic/walk.js';

// A stick figure above the timeline. It walks to the step being hovered and eases to a stop otherwise.
const SPEED = 190; // px a second at full stride
const EASE = 520; // how fast it speeds up and slows down, px a second squared
const CYCLE = 70; // px covered by one left and right step

const line = ([a, b, c]) => `M${a}L${b}L${c}`;

// The parts of a pose as paths.
const shapes = ({ hip, shoulder, head, legs, arms }) => ({
  farArm: line(arms[1]),
  farLeg: line(legs[1]),
  body: `M${hip}L${shoulder}`,
  nearLeg: line(legs[0]),
  nearArm: line(arms[0]),
  head,
});

// `to` is where to go, as a share of the width; undefined means stop. `start` is where it first stands.
export default function Walker({ to, start, color }) {
  const walk = useRef(null);
  const track = useRef(null);
  // Kept between renders, so a change of direction carries on from the same stride.
  const motion = useRef({ at: start, speed: 0, phase: 0 });

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = walk.current;
    const state = motion.current;
    let frame;
    let last;
    const draw = (amount) => {
      const { head, ...paths } = shapes(pose(state.phase, amount));
      for (const [name, d] of Object.entries(paths)) root.querySelector(`[data-part="${name}"]`).setAttribute('d', d);
      const circle = root.querySelector('circle');
      circle.setAttribute('cx', head[0]);
      circle.setAttribute('cy', head[1]);
    };
    const step = (now) => {
      const seconds = Math.min(0.05, (now - (last ?? now)) / 1000);
      last = now;
      const width = root.clientWidth || 1; // 0 while hidden on short screens
      const gap = to === undefined ? 0 : (to - state.at) * width;
      // Never faster than it can still brake before arriving.
      const wanted = Math.sign(gap) * Math.min(SPEED, Math.sqrt(2 * EASE * Math.abs(gap)));
      state.speed += Math.max(-EASE * seconds, Math.min(EASE * seconds, wanted - state.speed));
      let moved = state.speed * seconds;
      const arrived = still || (Math.abs(gap) <= Math.max(1, Math.abs(moved)) && Math.abs(state.speed) < SPEED / 3);
      if (arrived) {
        moved = gap;
        state.speed = 0;
      }
      state.at += moved / width;
      state.phase += Math.abs(moved) / CYCLE;
      track.current.style.translate = `${state.at * 100}% 0`;
      if (state.speed) root.style.setProperty('--face', Math.sign(state.speed));
      draw(Math.min(1, (Math.abs(state.speed) / SPEED) * 1.5));
      if (!arrived) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);

  const first = shapes(pose(0, 0));
  const limb = (name) => <path data-part={name} d={first[name]} />;
  return (
    <div ref={walk} aria-hidden="true" className="walk" style={{ color }}>
      <div ref={track} className="walk-track" style={{ translate: `${start * 100}% 0` }}>
        <svg viewBox="0 0 60 100" className="walk-man" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round">
          <g opacity="0.45">{limb('farArm')}{limb('farLeg')}</g>
          <path data-part="body" d={first.body} strokeWidth="7" />
          <circle cx={first.head[0]} cy={first.head[1]} r="10" fill="currentColor" stroke="none" />
          {limb('nearLeg')}{limb('nearArm')}
        </svg>
      </div>
    </div>
  );
}
