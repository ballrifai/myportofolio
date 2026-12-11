import { loaderFinished } from './Loader.jsx';
import { useEffect, useRef, useState } from 'react';
import { Color, DoubleSide, DynamicDrawUsage, InstancedMesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { FULL_SPREAD_PROGRESS, PARTICLE_WORD, SHARD_PALETTE, SILHOUETTE_PROGRESS, addOrbitConfetti, computeOrbitRadius, computeTextScale, confettiCameraDepth, confettiEntryFrame, evaluateParticleTransform, generateTextParticles, orbitConfettiFade, shouldSkipIntroAssembly } from '../logic/particles.js';

const FOV = 42;
const CAMERA_Z = 7;
const FONT = '700 144px "Space Grotesk", system-ui, sans-serif';
const COLORS = SHARD_PALETTE.map((color) => new Color(color));

function makeTiles() {
  const mask = document.createElement('canvas');
  mask.width = 560;
  mask.height = 180;
  const context = mask.getContext('2d');
  if (!context) return [];
  context.font = FONT;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(PARTICLE_WORD, mask.width / 2, mask.height / 2);
  return generateTextParticles(context.getImageData(0, 0, mask.width, mask.height));
}

export default function ParticleSphereCanvas({ frameRef }) {
  const canvasRef = useRef(null);
  const [fallback, setFallback] = useState(() => new URLSearchParams(window.location.search).get('webgl') === '0');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (fallback) return;
    let stopped = false;
    let dispose;
    async function setup() {
      // Match the mask to the display face if loaded; system font keeps offline use readable.
      try { await document.fonts.load(FONT, PARTICLE_WORD); } catch { /* system fallback */ }
      if (stopped) return;
      const canvas = canvasRef.current;
      const word = makeTiles();
      if (!word.length) { setFallback(true); return; }
      const wordCount = word.length;
      const tiles = addOrbitConfetti(word);
      let renderer;
      try {
        renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
      } catch {
        setFallback(true);
        return;
      }
      renderer.setClearColor(0, 0);
      const scene = new Scene();
      const camera = new PerspectiveCamera(FOV, 1, 0.08, 40);
      camera.position.z = CAMERA_Z;
      const geometry = new PlaneGeometry(1, 1);
      const material = new MeshBasicMaterial({ side: DoubleSide, toneMapped: false });
      const mesh = new InstancedMesh(geometry, material, tiles.length);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      const halfDiagonals = tiles.map(({ aspect }) => Math.hypot(aspect, 1) * 0.5);
      for (let i = 0; i < tiles.length; i++) mesh.setColorAt(i, COLORS[tiles[i].color]);
      scene.add(mesh);
      camera.updateMatrixWorld();
      const stage = canvas.closest('.stage');
      const raycaster = new Raycaster();
      const plane = new Plane(new Vector3(0, 0, 1));
      const ndc = new Vector2();
      const viewMin = new Vector2();
      const viewMax = new Vector2();
      const hit = new Vector3();
      const pointer = { x: 0, y: 0, radius: 0, strength: 0, depthPerUnit: 0 };
      const pointerTarget = new Vector2();
      let pointerActive = false;
      let lastDraw;
      let screenX = 0;
      let screenY = 0;
      let coverRadius = 0;
      let burstRadius = 0;
      let pointerMoved = false;

      function projectPointer() {
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const zoom = window.devicePixelRatio || 1;
        ndc.set((screenX / zoom - rect.left) / rect.width * 2 - 1, 1 - (screenY / zoom - rect.top) / rect.height * 2);
        if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) { leavePointer(); return; }
        raycaster.setFromCamera(ndc, camera);
        if (!raycaster.ray.intersectPlane(plane, hit)) return;
        pointerTarget.set(hit.x / scale, hit.y / scale);
        if (!pointerActive || !frameRef.current.shatterProgress) {
          pointer.x = pointerTarget.x;
          pointer.y = pointerTarget.y;
        }
        pointerActive = true;
        dirty = true;
      }

      function movePointer(event) {
        if (event.pointerType !== 'mouse' || !scale || frameRef.current.reducedMotion) return;
        // Retain device-space coordinates when page zoom changes CSS pixels.
        const zoom = window.devicePixelRatio || 1;
        screenX = event.clientX * zoom;
        screenY = event.clientY * zoom;
        pointerMoved = true;
      }

      function leavePointer() {
        pointerActive = false;
        pointerMoved = false;
      }
      const tile = new Object3D();
      const pose = {};
      let scale = 0;
      let orbitRadius = 0;
      let orbitFrame;
      let frame;
      let previousShatter = -1;
      let dirty = true;
      let introDone = shouldSkipIntroAssembly({ scrollY: window.scrollY, reducedMotion: frameRef.current.reducedMotion });
      let started;
      let waitingForLoader = true;
      loaderFinished.then(() => { waitingForLoader = false; started = undefined; });
      let silhouetteStarted;
      let idleTime = 0;
      let scatterTime = 0;
      let spreadTime = 0;
      let speed = 0; // how fast the opening is being scrolled; the orbit spins along
      let lastProgress = 0;
      let previousIdleFrame;
      let previousReducedMotion;

      function resize() {
        const { clientWidth: width, clientHeight: height } = canvas;
        if (!width || !height) return;
        camera.setViewOffset(width, height, 0, height * (width < 768 ? 0.02 : 0.04), width, height);
        const zoom = window.devicePixelRatio || 1;
        renderer.setPixelRatio(Math.min(2, zoom));
        renderer.setSize(width, height, false);
        scale = computeTextScale({ viewportWidth: width, viewportHeight: height, fovDeg: FOV, cameraZ: CAMERA_Z });
        camera.getViewBounds(1, viewMin, viewMax);
        const cornerSlope = Math.max(viewMin.length(), viewMax.length());
        const depth = CAMERA_Z / scale;
        orbitRadius = computeOrbitRadius(depth, cornerSlope);
        orbitFrame = {
          left: viewMin.x * depth,
          top: viewMax.y * depth,
          width: (viewMax.x - viewMin.x) * depth,
          height: (viewMax.y - viewMin.y) * depth,
          depth,
        };
        const pixelsPerUnit = scale * canvas.getBoundingClientRect().height * zoom / (2 * CAMERA_Z * Math.tan(FOV * Math.PI / 360));
        coverRadius = Math.min(0.045, 9 / pixelsPerUnit);
        burstRadius = Math.min(0.065, 14 / pixelsPerUnit);
        pointer.depthPerUnit = scale / CAMERA_Z;
        if (pointerActive) projectPointer();
        dirty = true;
      }

      function draw(time) {
        frame = requestAnimationFrame(draw);
        if (waitingForLoader) started = time;
        started ??= time;
        const state = frameRef.current;
        if (state.progress > 0 || state.reducedMotion) introDone = true;
        if (!scale || !state.canvasOpacity || document.hidden) {
          previousIdleFrame = undefined;
          lastDraw = undefined;
          return;
        }
        const { reducedMotion } = state;
        if (state.shatterProgress >= SILHOUETTE_PROGRESS && !reducedMotion) silhouetteStarted ??= time;
        else silhouetteStarted = undefined;
        const shatterProgress = confettiEntryFrame(state.shatterProgress, time - (silhouetteStarted ?? time));
        const cameraDepth = confettiCameraDepth(shatterProgress, orbitFrame.depth, orbitRadius);
        const outside = cameraDepth === orbitFrame.depth;
        const cameraZ = outside ? CAMERA_Z : cameraDepth * scale;
        if (camera.position.z !== cameraZ) {
          camera.position.z = cameraZ;
          camera.updateMatrixWorld();
        }
        const idle = state.progress === 0 && !reducedMotion;
        const fullSpread = shatterProgress >= FULL_SPREAD_PROGRESS;
        const orbiting = fullSpread && !reducedMotion;
        const scattering = shatterProgress > 0 && !fullSpread && !reducedMotion;
        if (pointerMoved && outside) {
          pointerMoved = false;
          projectPointer();
        }
        pointer.radius = shatterProgress ? burstRadius : coverRadius;
        const dt = Math.min(40, time - (lastDraw ?? time - 16));
        lastDraw = time;
        const previousStrength = pointer.strength;
        const targetStrength = pointerActive && !reducedMotion && outside ? 1 : 0;
        if (targetStrength && (pointer.x !== pointerTarget.x || pointer.y !== pointerTarget.y)) {
          const dx = pointerTarget.x - pointer.x;
          const dy = pointerTarget.y - pointer.y;
          if (!shatterProgress || dx * dx + dy * dy < (pointer.radius * 0.02) ** 2) {
            pointer.x = pointerTarget.x;
            pointer.y = pointerTarget.y;
          } else {
            const follow = 1 - Math.exp(-dt / 24);
            pointer.x += dx * follow;
            pointer.y += dy * follow;
          }
          dirty = true;
        }
        pointer.strength += (targetStrength - pointer.strength) * (1 - Math.exp(-dt / 90));
        if (reducedMotion || Math.abs(pointer.strength - targetStrength) < 0.001) {
          pointer.strength = targetStrength;
        }
        if (idle && previousIdleFrame !== undefined) idleTime += (time - previousIdleFrame) / 1000;
        previousIdleFrame = idle ? time : undefined;
        scatterTime = scattering ? scatterTime + dt / 1000 : 0;
        speed += (Math.min(3, Math.abs(state.progress - lastProgress) * 400) - speed) * 0.08;
        lastProgress = state.progress;
        spreadTime = orbiting && previousShatter >= FULL_SPREAD_PROGRESS ? spreadTime + (dt / 1000) * (1 + speed) : 0;
        if (!dirty && !idle && !scattering && !orbiting && shatterProgress === previousShatter && reducedMotion === previousReducedMotion && pointer.strength === previousStrength) return;
        dirty = false;
        previousShatter = shatterProgress;
        previousReducedMotion = reducedMotion;
        const elapsed = Math.max(0, time - started) / 1000;
        if (elapsed >= 2) introDone = true;
        const introAssemble = introDone ? 1 : 1 - (1 - elapsed / 2) ** 3;
        const motion = { shatterProgress, introAssemble, idleTime: reducedMotion ? 0 : idleTime, pointer, scatterTime: scattering ? scatterTime : undefined, spreadTime, orbitRadius, orbitFrame, wordCount };
        mesh.count = orbitConfettiFade(shatterProgress) > 0 ? tiles.length : wordCount;
        for (let i = 0; i < mesh.count; i++) {
          evaluateParticleTransform(tiles, i, motion, pose);
          tile.position.set(pose.x * scale, pose.y * scale, pose.z * scale);
          tile.rotation.set(pose.rx, pose.ry, pose.rz);
          const size = pose.scale * scale;
          const aspect = tiles[i].aspect;
          const clearance = cameraZ - tile.position.z - camera.near;
          const fit = size ? Math.min(1, Math.max(0, clearance) / Math.max(size * halfDiagonals[i], outside ? 0 : 0.35)) : 0;
          tile.scale.set(size * aspect * fit, size * fit, 1);
          tile.updateMatrix();
          mesh.setMatrixAt(i, tile.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        renderer.render(scene, camera);
        canvas.dataset.drawCalls = renderer.info.render.calls;
      }

      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      window.addEventListener('resize', resize, { passive: true });
      stage.addEventListener('pointermove', movePointer, { passive: true });
      stage.addEventListener('pointerleave', leavePointer);
      window.addEventListener('blur', leavePointer);
      const contextLost = () => setFallback(true);
      canvas.addEventListener('webglcontextlost', contextLost);
      resize();
      frame = requestAnimationFrame(draw);
      setReady(true);
      dispose = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        window.removeEventListener('resize', resize);
        stage.removeEventListener('pointermove', movePointer);
        stage.removeEventListener('pointerleave', leavePointer);
        window.removeEventListener('blur', leavePointer);
        canvas.removeEventListener('webglcontextlost', contextLost);
        mesh.dispose();
        geometry.dispose();
        material.dispose();
        renderer.dispose();
      };
    }
    setup();
    return () => { stopped = true; dispose?.(); };
  }, [fallback, frameRef]);

  return (
    <div className="particle-word pointer-events-none absolute inset-0 z-2" role="img" aria-label={PARTICLE_WORD}
      data-renderer={fallback || !ready ? 'text' : 'webgl'}>
      {(fallback || !ready) && <span className="particle-fallback absolute left-1/2 -translate-1/2 whitespace-nowrap font-display font-bold">{PARTICLE_WORD}</span>}
      {!fallback && <canvas ref={canvasRef} className="block size-full" aria-hidden="true" />}
    </div>
  );
}
