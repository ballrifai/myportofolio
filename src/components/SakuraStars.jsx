import { useEffect, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, OrthographicCamera, Points, Raycaster, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import { fitView } from '../logic/sakura.js';
import { fallAt, flowerAt, newFall, randomStarColor } from '../logic/stars.js';

const FLIGHT = 0.8; // seconds a chosen star takes to reach its card
const BURST = 14; // petals thrown when it lands
const HIT_RADIUS = 18;
const SHOWER = 18; // blossoms that fall to a card when it is hovered
const SHOWER_EVERY = 5; // counted over all cards: the 1st hover, then the 6th, 11th...
const DECOR = new Color('#6f86b8'); // plain stars: dim blue, so the project stars stand out
const FLOWER = new Color('#a9d4ff');

const VERTEX = `
  attribute vec3 tint;
  attribute float size, alpha, shape;
  uniform float ratio;
  varying vec3 vTint;
  varying float vAlpha, vShape;
  void main() {
    vTint = tint; vAlpha = alpha; vShape = shape;
    gl_PointSize = size * ratio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

// shape 0: glowing four-point star. shape 1: five-petal flower.
const FRAGMENT = `
  varying vec3 vTint;
  varying float vAlpha, vShape;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = length(p);
    float rays = max(0.0, 1.0 - abs(p.x * p.y) * 28.0) * max(0.0, 1.0 - d);
    float star = max(smoothstep(0.4, 0.18, d), rays) + max(0.0, 1.0 - d) * 0.45;
    float petal = 0.55 + 0.4 * abs(cos(atan(p.y, p.x) * 2.5));
    float flower = smoothstep(petal, petal - 0.2, d);
    float a = clamp(mix(star, flower, vShape), 0.0, 1.0) * vAlpha;
    if (a < 0.02) discard;
    gl_FragColor = vec4(vTint, a);
    #include <colorspace_fragment>
  }`;

function makeCloud(capacity, material) {
  const geometry = new BufferGeometry();
  for (const [name, width] of [['position', 3], ['tint', 3], ['size', 1], ['alpha', 1], ['shape', 1]]) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(capacity * width), width).setUsage(DynamicDrawUsage));
  }
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  let used = 0;
  return {
    points,
    clear() { used = 0; },
    add(x, y, color, size, alpha, shape = 0) {
      if (used >= capacity) return;
      const { position, tint, size: sizes, alpha: alphas, shape: shapes } = geometry.attributes;
      position.setXYZ(used, x, y, 0);
      tint.setXYZ(used, color.r, color.g, color.b);
      sizes.setX(used, size);
      alphas.setX(used, alpha);
      shapes.setX(used, shape);
      used++;
    },
    commit() {
      geometry.setDrawRange(0, used);
      for (const attribute of Object.values(geometry.attributes)) attribute.needsUpdate = true;
      geometry.computeBoundingSphere(); // raycasting reads this
    },
  };
}

// A project star falls until it is chosen, then flies to its card and stays there.
export default function SakuraStars({ count, selected, cards, hover, onPick, onHint, onColor }) {
  const canvasRef = useRef(null);
  // Read inside the animation, so choosing a project does not restart the sky.
  const chosen = useRef(selected);
  chosen.current = selected;

  useEffect(() => {
    const canvas = canvasRef.current;
    let renderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return undefined; // no WebGL: the tree and the project list still work
    }
    renderer.setClearColor(0, 0);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scene = new Scene();
    const camera = new OrthographicCamera(0, 1, 0, 1, 0.1, 10);
    camera.position.z = 1;
    const material = new ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ratio: { value: 1 } }, transparent: true, depthTest: false });
    const stars = makeCloud(count, material);
    const extras = makeCloud(320 + count * 12, material);
    scene.add(extras.points, stars.points);
    const raycaster = new Raycaster();
    raycaster.params.Points.threshold = HIT_RADIUS;
    const ndc = new Vector2();
    const list = Array.from({ length: count }, () => ({ color: new Color(), pass: null, x: 0, y: 0, alpha: 0 }));
    let hovers = 0; // card hovers so far, whichever card
    let lastCard = -1;
    let width = 0;
    let height = 0;
    let pointer = null;
    let hovered = -1;
    let landing = -1; // the project the sky is currently sending to its card
    let flight = null;
    let burst = [];
    let decor = [];
    let nextDecor = 0.2;
    let flowers = [];
    let frame;
    let last = 0;

    // A point on a project's card, in canvas pixels (the cards can scroll sideways).
    function onCard(index, across, down) {
      const card = cards.current[index]?.getBoundingClientRect();
      if (!card) return null;
      const rect = canvas.getBoundingClientRect();
      return { x: card.left - rect.left + card.width * across, y: card.top - rect.top + card.height * down };
    }

    function pick(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      ndc.set(((clientX - rect.left) / width) * 2 - 1, 1 - ((clientY - rect.top) / height) * 2);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(stars.points).sort((a, b) => a.distanceToRay - b.distanceToRay);
      return hits.find((hit) => list[hit.index].alpha > 0.2)?.index ?? -1;
    }

    // The height of the tree's screen; this canvas is taller and also covers the sky above it.
    const stageHeight = () => canvas.parentElement.clientHeight;

    // Sends a project star off again, in a new colour that its card takes on too.
    function setOff(i) {
      const star = list[i];
      const stage = stageHeight();
      star.pass = newFall(width, { top: height - stage, stage });
      // Nothing moves, so park it where it can be seen.
      if (still.matches) star.pass.travel = star.pass.run * (i % 2 ? 0.45 : 0.3);
      const color = randomStarColor(list.map((other) => other.worn));
      star.worn = color;
      star.color.set(color);
      onColor(i, color);
    }

    // Blossoms leave the crown, one after another, and settle on the card.
    function shower(index) {
      const stage = stageHeight();
      const { cx, groundY, scale } = fitView(width, stage);
      for (let k = 0; k < SHOWER; k++) {
        flowers.push({
          t: -Math.random() * 0.8,
          from: { x: cx + (Math.random() - 0.5) * 220 * scale, y: height - stage + groundY - (80 + Math.random() * 90) * scale },
          to: onCard(index, 0.08 + Math.random() * 0.84, Math.random() * 0.2),
        });
      }
    }

    function dropFlower(index) {
      const to = onCard(index, 0.5, 0);
      if (!still.matches && to) flowers.push({ t: 0, from: { x: list[index].x, y: list[index].y }, to });
    }

    function throwPetals({ x, y }) {
      if (still.matches) return;
      burst = Array.from({ length: BURST }, (_, k) => {
        const angle = (k / BURST) * Math.PI * 2 + Math.random();
        const speed = 60 + Math.random() * 130;
        return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60, age: 0 };
      });
    }

    function draw(seconds) {
      const motion = still.matches ? 0 : seconds;
      stars.clear();
      extras.clear();

      if (chosen.current !== landing) {
        // The star that was on a card goes back to falling.
        if (list[landing]) setOff(landing);
        landing = chosen.current ?? -1;
        flight = list[landing] ? { t: 0, from: { x: list[landing].x, y: list[landing].y } } : null;
      }

      list.forEach((star, i) => {
        if (!star.pass) {
          // The first passes are spread over the sky so there is something to see at once.
          setOff(i);
          if (!still.matches) star.pass.travel = star.pass.run * ((i + 0.5) / count) * 0.8;
        }

        if (i === landing) {
          star.alpha = 0; // not clickable here: the card takes over
          const to = onCard(i, 0, 0);
          if (!flight || !to) return;
          flight.t = still.matches ? 1 : Math.min(1, flight.t + seconds / FLIGHT);
          const eased = flight.t * flight.t * (3 - 2 * flight.t);
          star.x = flight.from.x + (to.x - flight.from.x) * eased;
          star.y = flight.from.y + (to.y - flight.from.y) * eased - Math.sin(eased * Math.PI) * 70;
          if (flight.t < 1) extras.add(star.x, star.y, star.color, 52, 1);
          else {
            throwPetals(to);
            flight = null;
          }
          return;
        }

        if (hovered !== i) star.pass.travel += star.pass.speed * motion;
        const at = fallAt(star.pass);
        if (at.done) {
          setOff(i);
          return;
        }
        star.x = at.x;
        star.y = at.y;
        star.alpha = at.fade;
        // The tail trails back the way it came, 11px a bead.
        const step = 11 / Math.hypot(1, star.pass.slope);
        for (let k = 1; k <= 8; k++) extras.add(at.x + k * step, at.y - k * step * star.pass.slope, star.color, 14 - k, at.fade * (1 - k / 9) * 0.6);
        stars.add(at.x, at.y, star.color, hovered === i ? 56 : 42, at.fade);
      });

      // Plain stars: many of them, each with its own size, speed and slant.
      if (!still.matches && (nextDecor -= seconds) < 0) {
        nextDecor = 0.06 + Math.random() * 0.16;
        decor.push({
          x: width * (0.15 + Math.random() * 1.1),
          y: Math.random() * height * 0.6,
          speed: 140 + Math.random() * 220,
          slope: 0.25 + Math.random() * 0.35,
          // About one in five is a big one, still smaller than the project stars (42).
          size: Math.random() < 0.2 ? 22 + Math.random() * 8 : 9 + Math.random() * 7,
          life: 0.9 + Math.random() * 1.3,
          age: 0,
        });
      }
      decor = decor.filter((star) => (star.age += motion) < star.life);
      for (const { x, y, speed, slope, size, life, age } of decor) {
        const fade = Math.sin((age / life) * Math.PI);
        for (let k = 0; k < 7; k++) {
          const behind = age * speed - k * Math.max(6, size * 0.5);
          extras.add(x - behind, y + behind * slope, DECOR, size * (1 - k / 8), fade * (1 - k / 7));
        }
      }

      flowers = flowers.filter((flower) => (flower.t += motion / 1.1) < 1.6);
      const wanted = hover.current;
      if (wanted !== lastCard) {
        lastCard = wanted;
        if (wanted >= 0 && !still.matches && hovers++ % SHOWER_EVERY === 0 && onCard(wanted, 0, 0)) shower(wanted);
      }
      for (const { t, from, to } of flowers) {
        if (t < 0) continue; // not its turn yet
        const at = flowerAt(t, from, to);
        extras.add(at.x, at.y, FLOWER, 20, Math.min(1, (1.6 - t) * 2), 1);
      }

      burst = burst.filter((petal) => (petal.age += motion) < 0.9);
      for (const petal of burst) {
        petal.vy += 260 * motion;
        petal.x += petal.vx * motion;
        petal.y += petal.vy * motion;
        extras.add(petal.x, petal.y, FLOWER, 14, 1 - petal.age / 0.9, 1);
      }

      stars.commit();
      extras.commit();

      const over = pointer ? pick(pointer.x, pointer.y) : -1;
      if (over !== hovered) {
        hovered = over;
        canvas.style.cursor = over >= 0 ? 'pointer' : '';
        onHint(over);
        if (over >= 0) dropFlower(over);
      }
      renderer.render(scene, camera);
    }

    function loop(now) {
      const seconds = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      draw(seconds);
      frame = requestAnimationFrame(loop);
    }

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio, 2);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      material.uniforms.ratio.value = ratio;
      camera.right = width;
      camera.bottom = height;
      camera.updateProjectionMatrix();
    }

    const move = (event) => { if (event.pointerType === 'mouse') pointer = { x: event.clientX, y: event.clientY }; };
    const leave = () => { pointer = null; };
    let pressX = 0;
    const press = (event) => { pressX = event.clientX; };
    const click = (event) => {
      if (Math.abs(event.clientX - pressX) > 6) return; // that was a drag
      const hit = pick(event.clientX, event.clientY);
      if (hit >= 0) onPick(hit);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(loop);
    });
    resize();
    visible.observe(canvas);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointerdown', press);
    canvas.addEventListener('click', click);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      visible.disconnect();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('click', click);
      stars.points.geometry.dispose();
      extras.points.geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [count, cards, hover, onPick, onHint, onColor]);

  // Taller than the tree's screen: the stars set off up in the dusk above it.
  return <canvas ref={canvasRef} className="absolute bottom-0 left-0 h-[calc(100%+45svh)] w-full" />;
}
