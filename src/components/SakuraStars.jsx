import { useEffect, useRef } from 'react';
import { BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, OrthographicCamera, Points, Raycaster, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import { fitView } from '../logic/sakura.js';
import { fallAt, newFall, randomStarColor } from '../logic/stars.js';

const FLIGHT = 0.8; // seconds a chosen star takes to reach its card
const BURST = 14; // petals thrown when it lands
const HIT_RADIUS = 24;
const SHOWER = 40; // blossoms that fall to a card when it is hovered
const SHOWER_EVERY = 5; // counted over all cards: the 1st hover, then the 6th, 11th...
const DECOR = new Color('#6f86b8'); // plain stars: dim blue, so the project stars stand out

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

// Shape 0: decoration, 1: interactive project star.
const FRAGMENT = `
  varying vec3 vTint;
  varying float vAlpha, vShape;
  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = length(p);
    float rays = max(0.0, 1.0 - abs(p.x * p.y) * 28.0) * max(0.0, 1.0 - d);
    vec3 color = vTint;
    float a;
    if (vShape > 0.5) {
      // A soft dark edge masks the bright ASCII beneath the coloured glow.
      float halo = 1.0 - smoothstep(0.05, 0.78, d);
      float core = 1.0 - smoothstep(0.105, 0.21, d);
      float flare = pow(rays, 2.0);
      color = vTint * (0.23 * halo * halo + flare + core);
      color = mix(color, vec3(1.0), 0.75 * core * flare);
      a = max(0.88 * (1.0 - smoothstep(0.28, 1.0, d)), max(core, rays));
    } else {
      a = max(1.0 - smoothstep(0.18, 0.4, d), rays) + max(0.0, 1.0 - d) * 0.45;
    }
    a = min(a, 1.0) * vAlpha;
    if (a < 0.02) discard;
    gl_FragColor = vec4(color, a);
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
export default function SakuraStars({ paused, count, selected, cards, hover, projectPetals, onPick, onHint, onColor, onReady }) {
  const canvasRef = useRef(null);
  // Read inside the animation, so choosing a project does not restart the sky.
  const chosen = useRef(selected);
  chosen.current = selected;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (new URLSearchParams(location.search).get('webgl') === '0') return;
    let renderer;
    try {
      renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return undefined; // no WebGL: the tree and the project list still work
    }
    renderer.setClearColor(0, 0);
    onReady(true);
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
    let landing = null; // the project the sky is currently sending to its card
    let flight = null;
    let decor = [];
    let nextDecor = 0.2;
    let frame;
    let last = 0;
    let dirty = true;

    // Card effects share the tree's origin. The star canvas extends above it.
    function onCard(index, across, down) {
      const card = cards.current[index]?.getBoundingClientRect();
      if (!card) return null;
      const rect = canvas.parentElement.getBoundingClientRect();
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

    function makePass(index, progress) {
      const stage = stageHeight();
      const pass = newFall(width, { top: height - stage, stage, index, count });
      pass.travel = pass.run * (still.matches ? (index % 2 ? 0.24 : 0.35) : progress);
      return pass;
    }

    // Sends a project star off again, in a new colour that its card takes on too.
    function setOff(i, progress = 0) {
      const star = list[i];
      star.pass = makePass(i, progress);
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
        projectPetals.current.flowers.push({
          t: -Math.random() * 0.8,
          from: { x: cx + (Math.random() - 0.5) * 220 * scale, y: groundY - (80 + Math.random() * 90) * scale },
          to: onCard(index, 0.08 + Math.random() * 0.84, Math.random() * 0.2),
        });
      }
    }

    function dropFlower(index) {
      const to = onCard(index, 0.5, 0);
      if (!still.matches && to) {
        const { x, y } = list[index];
        projectPetals.current.flowers.push({ t: 0, from: { x, y: y - (height - stageHeight()) }, to });
      }
    }

    function throwPetals({ x, y }) {
      if (still.matches) return;
      projectPetals.current.burst = Array.from({ length: BURST }, (_, k) => {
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
        landing = chosen.current;
        flight = list[landing] ? { t: 0, from: { x: list[landing].x, y: list[landing].y } } : null;
      }

      list.forEach((star, i) => {
        if (!star.pass) {
          // The first passes are spread over the sky so there is something to see at once.
          setOff(i, ((i + 0.5) / count) * 0.8);
        }

        if (i === landing) {
          star.alpha = 0; // not clickable here: the card takes over
          const to = onCard(i, 0, 0);
          if (!flight || !to) return;
          flight.t = still.matches || paused.current ? 1 : Math.min(1, flight.t + seconds / FLIGHT);
          const eased = flight.t * flight.t * (3 - 2 * flight.t);
          star.x = flight.from.x + (to.x - flight.from.x) * eased;
          const targetY = to.y + height - stageHeight();
          star.y = flight.from.y + (targetY - flight.from.y) * eased - Math.sin(eased * Math.PI) * 70;
          if (flight.t < 1) extras.add(star.x, star.y, star.color, 52, 1);
          else {
            throwPetals(to);
            flight = null;
          }
          return;
        }

        if (hovered !== i) star.pass.travel += star.pass.speed * motion;
        const at = fallAt(star.pass);
        star.alpha = at.fade;
        if (at.done) {
          setOff(i);
          return;
        }
        star.x = at.x;
        star.y = at.y;
        // The tail trails back the way it came, 11px a bead.
        const step = 11 / Math.hypot(1, star.pass.slope);
        for (let k = 1; k <= 8; k++) extras.add(at.x + k * step, at.y - k * step * star.pass.slope, star.color, 14 - k, at.fade * (1 - k / 9) * 0.6);
      });
      // Raycaster returns the vertex index. Keep every slot, including
      // invisible stars in flight, aligned with its original project.
      list.forEach((star, i) => {
        stars.add(star.x, star.y, star.color, hovered === i ? 84 : 68, star.alpha, 1);
      });

      // Plain stars: many of them, each with its own size, speed and slant.
      if (!still.matches && (nextDecor -= seconds) < 0) {
        nextDecor = 0.06 + Math.random() * 0.16;
        decor.push({
          x: width * (0.15 + Math.random() * 1.1),
          y: Math.random() * height * 0.6,
          speed: 140 + Math.random() * 220,
          slope: 0.25 + Math.random() * 0.35,
          // About one in five is a big one, still smaller than the project stars.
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

      const wanted = hover.current;
      if (wanted !== lastCard) {
        lastCard = wanted;
        if (wanted >= 0 && !still.matches && hovers++ % SHOWER_EVERY === 0 && onCard(wanted, 0, 0)) shower(wanted);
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
      // A still sky only needs a new frame for picking, resizing or a new selection.
      if (dirty || landing !== chosen.current || (!still.matches && !paused.current)) {
        draw(seconds);
        dirty = false;
      }
      frame = requestAnimationFrame(loop);
    }

    function resize() {
      dirty = true;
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
      list.forEach((star, i) => {
        if (star.pass) star.pass = makePass(i, star.pass.travel / star.pass.run);
      });
    }

    const move = (event) => {
      if (event.pointerType !== 'mouse') return;
      pointer = { x: event.clientX, y: event.clientY };
      dirty = true;
    };
    const leave = () => { pointer = null; dirty = true; };
    let pressX = 0;
    const press = (event) => { pressX = event.clientX; };
    const click = (event) => {
      if (Math.abs(event.clientX - pressX) > 6) return; // that was a drag
      const hit = pick(event.clientX, event.clientY);
      if (hit >= 0) onPick(hit);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    still.addEventListener('change', resize);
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
      still.removeEventListener('change', resize);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('pointerdown', press);
      canvas.removeEventListener('click', click);
      stars.points.geometry.dispose();
      extras.points.geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, [paused, count, cards, hover, projectPetals, onPick, onHint, onColor, onReady]);

  // Taller than the tree's screen: the stars set off up in the dusk above it.
  return <canvas ref={canvasRef} className="absolute bottom-0 left-0 h-[calc(100%+45svh)] w-full" />;
}
