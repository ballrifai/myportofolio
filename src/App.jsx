import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import AboutScene from './components/AboutScene.jsx';
import AsciiScene from './components/AsciiScene.jsx';
import ProjectsSection from './components/ProjectsSection.jsx';
import ContactSection from './components/ContactSection.jsx';
import ExperienceSection from './components/ExperienceSection.jsx';
import DuskTransition from './components/DuskTransition.jsx';
import Loader from './components/Loader.jsx';
import Header from './components/Header.jsx';
import GrainOverlay from './components/GrainOverlay.jsx';
import CursorLabel from './components/CursorLabel.jsx';
import IntroSection from './components/IntroSection.jsx';
import Wordmark from './components/Wordmark.jsx';
import { clamp01, computeHeadlineTransforms, computeOpeningState, orbitScroll } from './logic/timeline.js';
import { wipePath } from './logic/wipe.js';
import { projectHash, projectIndex, sectionHash } from './logic/navigation.js';
import { pickHold } from './logic/holds.js';
import { setupTransitions } from './logic/transitions.js';

gsap.registerPlugin(ScrollTrigger);
// three.js is most of the bundle: load it separately so the page and loader appear first.
const GIVE = 90; // pixels the page can be pulled past a stop while it is held
// From the welcome until Experience fills the screen, the wheel moves less and settles slower, so the hand-offs have weight.
const HEAVY = { wheel: 0.35, lerp: 0.05 };
const LERP = 0.09; // elsewhere; 0.05 everywhere felt late
const ParticleSphereCanvas = lazy(() => import('./components/ParticleSphereCanvas.jsx'));

export default function App() {
  const [project, setProject] = useState(() => projectIndex(location.hash));

  function openProject(index) {
    // The row immediately below a detail in history is always the project list.
    if (projectIndex(location.hash) === null) {
      if (location.hash !== '#projects') history.pushState(null, '', '#projects');
      history.pushState({ fromDeck: true }, '', projectHash(index));
    } else {
      history.replaceState(history.state, '', projectHash(index));
    }
    setProject(index);
  }

  function closeProject() {
    if (history.state?.fromDeck) history.back();
    else {
      history.replaceState(null, '', '#projects');
      setProject(null);
    }
  }

  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const frameRef = useRef({ reducedMotion: false });
  const jumpRef = useRef(null);
  const curtainRef = useRef(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const introAnchor = track.querySelector('#intro');
    const aboutAnchor = track.querySelector('#about');
    const scene = stage.querySelector('.about-scene');
    const intro = stage.querySelector('.intro');
    const aboutTitle = scene.querySelector('#about-title');
    const aboutLetters = [...scene.querySelectorAll('.about-letter')];
    const aboutWords = [...scene.querySelectorAll('.about-word')];
    const nav = document.querySelector('.club-nav');
    const contact = document.querySelector('section[aria-labelledby="contact"]');
    const projects = document.querySelector('section[aria-labelledby="projects"]');
    const dusk = document.querySelector('.dusk');
    const journey = document.querySelector('section[aria-labelledby="experience-title"]');
    const navLinks = [...nav.querySelectorAll('a')];
    const progress = document.querySelector('.scroll-progress');
    let activeSection;
    const headline = stage.querySelector('.headline');
    const left = headline.querySelector('.headline-left');
    const right = headline.querySelector('.headline-right');
    const space = headline.querySelector('.headline-space');
    const letters = [...headline.querySelectorAll('.letter')];
    const narration = stage.querySelector('.narration');
    const words = [...narration.children].map((stanza) => [...stanza.querySelectorAll('.word')]);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let start = 0;
    let maxScroll = 0;
    let width = 0;
    let height = 0;
    let aboutLength = 0;
    let aboutTitleWidth = 0;
    let aboutTitleRest = { x: 0, y: 0 };
    let metrics;
    let previousScroll;
    let restoreFrame;
    let stopping = false;
    let lenis;
    let finishNavigation;
    let wipe;
    let spring;
    let trigger;
    // Places where scrolling down waits a moment, top to bottom: the finished welcome, then the
    // finished About (photo and bio are in at 95% of its scroll), then the Journey panel filling the screen.
    const holds = [
      { top: () => start + maxScroll - aboutLength, ms: 900, at: null },
      { top: () => start + maxScroll - 0.05 * aboutLength, ms: 1500, at: null },
      { top: () => journey.getBoundingClientRect().top + window.scrollY, ms: 1000, at: null },
    ];

    function paint() {
      const scrollY = window.scrollY - start;
      if (scrollY === previousScroll) return;
      previousScroll = scrollY;
      // Read layout before any style writes below.
      const contactTop = contact.getBoundingClientRect().top;
      const projectsTop = projects.getBoundingClientRect().top;
      const careerTop = journey.getBoundingClientRect().top;
      const duskTop = dusk.getBoundingClientRect().top + 0.28 * dusk.offsetHeight; // where it turns dark
      const pageLength = document.documentElement.scrollHeight - window.innerHeight;
      // Each stop's clock starts when the page gets there.
      // Going a screen back above a stop sets it again.
      holds.forEach((hold) => {
        const top = hold.top();
        if (window.scrollY < top - height) hold.at = null;
        else if (hold.at === null && window.scrollY >= top - 4) hold.at = performance.now();
      });
      const s = computeOpeningState({ scrollY, maxScroll, aboutLength, viewportWidth: width, viewportHeight: height, reducedMotion: media.matches });
      // The scrollbar is hidden, so this line says how far down the page is.
      progress.style.scale = `${clamp01(window.scrollY / pageLength)} 1`;
      // A faint ring of confetti stays in orbit behind the narration, so the dark is not empty.
      const particles = Math.max(s.canvasOpacity, media.matches ? 0 : 0.16 * s.wordmarkOpacity);
      frameRef.current = { ...s, canvasOpacity: particles, reducedMotion: media.matches };
      const css = stage.style;
      css.setProperty('--stage-bg', `rgb(${s.bgRgb.join(' ')})`);
      // On the root: the grain overlay now covers the whole page, outside the stage.
      document.documentElement.style.setProperty('--shade', s.shade);
      css.setProperty('--particle-opacity', particles);
      css.setProperty('--scene-opacity', s.sceneOpacity);
      css.setProperty('--word-opacity', s.canvasOpacity); // the no-WebGL word leaves completely
      // The chapter label and the link arrive with the last word of the bio.
      css.setProperty('--about-extra', s.aboutWordOpacities.at(-1));
      css.setProperty('--mark-width', `${s.wordmarkWidthPx}px`);
      css.setProperty('--mark-opacity', s.wordmarkOpacity);
      css.setProperty('--hint-opacity', s.progress > 0 ? 0 : 1);
      css.setProperty('--headline-top', `${s.headlineTopPct}%`);
      css.setProperty('--headline-opacity', s.headlineOpacity);
      css.setProperty('--narration-opacity', s.narrationOpacity);
      css.setProperty('--narration-lift', s.narrationLift);
      css.setProperty('--photo-rise', s.photoRise);
      css.setProperty('--photo-opacity', s.photoOpacity);
      css.setProperty('--sheet', s.sheet);
      const aboutShown = s.aboutOpacity >= 0.5;
      if (scene.inert === aboutShown) scene.inert = !aboutShown;
      if (intro.inert !== aboutShown) {
        if (aboutShown && intro.contains(document.activeElement)) stage.focus({ preventScroll: true });
        intro.inert = aboutShown;
      }
      // 1 while the cards are still below the screen, 0 once Projects fills it.
      projects.style.setProperty('--deck', clamp01(projectsTop / (height * 0.3)));
      // Below the opening the header sits over page content, so it needs its own background.
      nav.classList.toggle('is-solid', window.scrollY > start + maxScroll + 1);
      nav.style.opacity = s.nav.opacity;
      // From the dusk down the page is dark, so the header turns ink with paper text.
      const overNight = duskTop <= nav.offsetHeight;
      nav.classList.toggle('is-dark', overNight);
      nav.style.color = s.nav.light || overNight ? '#fffcf5' : '#0d0d0d';
      // The header marks the section that fills the middle of the screen.
      const section = contactTop <= height / 2 ? '#contact' : projectsTop <= height / 2 ? '#projects' : careerTop <= height / 2 ? '#about' : aboutShown ? '#about' : '#home';
      if (section !== activeSection) {
        activeSection = section;
        navLinks.forEach((link) => (link.hash === section ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
      }
      if (nav.inert !== !s.nav.interactive) {
        if (!s.nav.interactive && nav.contains(document.activeElement)) stage.focus({ preventScroll: true });
        nav.inert = !s.nav.interactive;
        nav.setAttribute('aria-hidden', String(!s.nav.interactive));
      }
      const { leftX, rightX, rightY } = computeHeadlineTransforms({ ...metrics, splitT: s.splitT, isMobile: s.isMobile });
      // In the about phase "welcome to" leaves up-left and "my portfolio" up-right.
      const exitX = s.headlineExit * width * 0.35;
      const exitY = s.headlineExit * height * 0.6;
      left.style.transform = `translate(${leftX - exitX}px, ${-exitY}px)`;
      right.style.transform = `translate(${rightX + exitX}px, ${rightY - exitY}px)`;
      // About rises at the welcome title's start spot, then glides to where "welcome to" ended.
      const titleStay = 1 - s.aboutTitleMove;
      const titleX = titleStay * ((width - aboutTitleWidth) / 2 - aboutTitleRest.x);
      const titleY = titleStay * (s.aboutTitleStartPct / 100 * height - aboutTitleRest.y);
      aboutTitle.style.transform = `translate(${titleX}px, ${titleY}px)`;
      aboutLetters.forEach((letter, i) => {
        letter.style.transform = `translateY(${s.aboutLetterOffsets[i]}px)`;
        letter.style.opacity = s.aboutLetterOpacity[i];
      });
      aboutWords.forEach((word, i) => { word.style.opacity = s.aboutWordOpacities[i]; });
      letters.forEach((letter, i) => {
        letter.style.transform = `translateY(${s.letterOffsets[i]}px)`;
        letter.style.opacity = s.letterOpacity[i];
      });
      words.forEach((stanza, i) => stanza.forEach((word, j) => { word.style.opacity = s.wordOpacities[i][j]; }));
      stage.dataset.progress = s.progress.toFixed(4);
    }

    function measure() {
      width = stage.clientWidth;
      height = stage.clientHeight;
      aboutLength = 2.4 * height; // .scroll-track in styles.css holds the extra
      aboutTitleWidth = aboutTitle.offsetWidth;
      // Where the title rests, from the layout alone: transforms do not move offsetLeft and offsetTop.
      aboutTitleRest = { x: 0, y: 0 };
      for (let element = aboutTitle; element && element !== scene; element = element.offsetParent) {
        aboutTitleRest.x += element.offsetLeft;
        aboutTitleRest.y += element.offsetTop;
      }
      start = track.getBoundingClientRect().top + window.scrollY;
      maxScroll = Math.max(0, track.offsetHeight - Math.max(height, window.innerHeight));
      introAnchor.style.top = `${maxScroll - aboutLength}px`;
      aboutAnchor.style.top = `${maxScroll}px`;
      const readTitle = () => ({
        rowWidth: headline.clientWidth,
        leftWidth: left.getBoundingClientRect().width,
        leftHeight: left.getBoundingClientRect().height,
        rightWidth: right.getBoundingClientRect().width,
        spacePx: space.getBoundingClientRect().width,
      });
      headline.style.fontSize = '';
      metrics = readTitle();
      const naturalWidth = metrics.leftWidth + metrics.spacePx + metrics.rightWidth;
      if (metrics.rowWidth > 0 && naturalWidth > metrics.rowWidth - 2) {
        headline.style.fontSize = `${parseFloat(getComputedStyle(headline).fontSize) * (metrics.rowWidth - 2) / naturalWidth}px`;
        metrics = readTitle();
      }
      previousScroll = null;
      paint();
    }

    // The header hides while scrolling down. It returns on any scroll up, or once the page has
    // been still for 1.5 seconds.
    let idleTimer;
    let lastY = window.scrollY;
    function hideNav() {
      const up = window.scrollY < lastY;
      lastY = window.scrollY;
      nav.classList.toggle('is-hidden', !up);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => nav.classList.remove('is-hidden'), 1500);
    }

    function tick(time) { lenis?.raf(time * 1000); }

    // Scrolling down waits at the stops above. It still gives like a rubber band, so the page
    // never feels dead. Up and the menu links stay free.
    function currentHold() {
      holds.forEach((hold) => { hold.y = hold.top(); });
      const hold = pickHold(holds, lenis.targetScroll, performance.now(), GIVE + 10);
      return hold && { y: hold.y, still: () => hold.at === null || performance.now() - hold.at < hold.ms };
    }

    // Says why a push did nothing; it goes once the pushing stops or gets through.
    let heldTimer;
    function showHeld(held) {
      clearTimeout(heldTimer);
      document.documentElement.toggleAttribute('data-held', held);
      if (held) heldTimer = setTimeout(() => showHeld(false), 1600);
    }

    function holdScroll(input) {
      if ('loading' in document.documentElement.dataset) { // nothing moves while loading
        if (input.event.cancelable) input.event.preventDefault();
        return false;
      }
      const welcome = start + orbitScroll(0.28) * (maxScroll - aboutLength);
      const heavy = lenis.targetScroll >= welcome && lenis.targetScroll < start + maxScroll + height;
      lenis.options.lerp = heavy ? HEAVY.lerp : LERP;
      if (heavy) input.deltaY *= HEAVY.wheel;
      if (input.deltaY < 0) clearTimeout(spring); // going up cancels the pull back
      if (input.deltaY <= 0) {
        if (input.deltaY < 0) showHeld(false);
        return true;
      }
      const hold = currentHold();
      const room = hold ? hold.y - lenis.targetScroll : 0;
      if (!hold || room < -GIVE - 10) { // nothing holds here, or already past it
        showHeld(false);
        return true;
      }
      if (room > 2) {
        input.deltaY = Math.min(input.deltaY, room); // arrive exactly at the stop
        return true;
      }
      showHeld(true);
      clearTimeout(spring);
      spring = setTimeout(() => {
        if (hold.still()) lenis?.scrollTo(hold.y, { duration: 0.5, easing: (t) => 1 - (1 - t) ** 3 });
      }, 140);
      // The further it is stretched, the less each push moves it. Touch scrolls natively, so it just stops.
      const give = input.deltaY * 0.3 * Math.max(0, 1 + room / GIVE);
      if (give > 0.5 && !input.event.type.startsWith('touch')) {
        input.deltaY = give;
        return true;
      }
      if (input.event.cancelable) input.event.preventDefault();
      return false;
    }

    function setMotionPreference() {
      lenis?.destroy();
      // lerp: how fast the page catches up with the wheel.
      lenis = media.matches ? null : new Lenis({ smoothWheel: true, lerp: LERP, wheelMultiplier: 1, virtualScroll: holdScroll });
      lenis?.on('scroll', () => { ScrollTrigger.update(); paint(); });
      finishNavigation?.();
      previousScroll = null;
      paint();
    }

    function goTo(anchor, immediate = false) {
      const destination = document.getElementById(anchor.slice(1));
      if (!destination || 'loading' in document.documentElement.dataset) return;
      const home = anchor === '#home';
      clearTimeout(spring);
      showHeld(false);
      measure();
      const below = anchor === '#career' || anchor === '#projects' || anchor === '#contact';
      const endOf = () => {
        if (home) return start;
        if (!below) return start + maxScroll - (anchor === '#intro' ? aboutLength : 0);
        const top = destination.closest('section').getBoundingClientRect().top + window.scrollY;
        return Math.min(top, document.documentElement.scrollHeight - window.innerHeight);
      };
      const target = endOf();
      const focus = () => {
        if (stopping || finishNavigation !== focus) return;
        finishNavigation = undefined;
        const end = endOf();
        if (Math.abs(window.scrollY - end) > 1) {
          if (lenis) lenis.scrollTo(end, { immediate: true, force: true });
          else window.scrollTo({ top: end, behavior: 'instant' });
        }
        paint();
        const targetHeading = { '#about': aboutTitle, '#career': journey.querySelector('h2') };
        (targetHeading[anchor] || destination).focus({ preventScroll: true });
      };
      finishNavigation = focus;
      wipe?.kill();
      curtainRef.current.setAttribute('d', wipePath(0));
      if (!immediate && lenis && Math.abs(window.scrollY - target) > 1) {
        // A curved curtain covers the screen, the page jumps behind it, and the curtain moves on.
        const sweep = (leaving) => {
          const at = { t: 0 };
          return gsap.to(at, { t: 1, duration: 0.55, ease: 'power3.inOut',
            onUpdate: () => curtainRef.current.setAttribute('d', wipePath(at.t, leaving)) });
        };
        wipe = gsap.timeline().add(sweep(false)).call(focus).add(sweep(true));
      } else {
        focus();
      }
    }

    jumpRef.current = (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.currentTarget.hash;
      event.preventDefault();
      if ('loading' in document.documentElement.dataset) return;
      const index = projectIndex(anchor);
      if (index !== null) {
        goTo('#projects', true);
        openProject(index);
        return;
      }
      // Sections keep their URL; push before scrolling so Back returns to where the click happened.
      // Home drops the hash, or a reload would land on the section left behind.
      const hash = anchor === '#home' ? '' : anchor;
      if (location.hash !== hash) history.pushState(null, '', hash || location.pathname + location.search);
      goTo(anchor);
    };
    // Back and Forward change the address; take the page there too.
    const popped = () => {
      const index = projectIndex(location.hash);
      const leavingDetail = !!document.querySelector('.project-dialog');
      setProject(index);
      // Keep the row and its focus stationary on Back from a project.
      if (leavingDetail && location.hash === '#projects') return;
      goTo(sectionHash(location.hash), leavingDetail || index !== null);
    };

    const restore = () => {
      measure();
      cancelAnimationFrame(restoreFrame);
      restoreFrame = requestAnimationFrame(() => {
        measure();
        stage.dataset.ready = 'true';
      });
    };
    // Projects and Contact content fades up the first time it scrolls into view.
    const reveal = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      reveal.unobserve(entry.target);
    }), { threshold: 0.15 });
    document.querySelectorAll('[data-reveal]').forEach((element) => reveal.observe(element));
    measure();
    setMotionPreference();
    const undoTransitions = setupTransitions(document.querySelector('main'));
    trigger = ScrollTrigger.create({ trigger: track, start: () => start, end: () => start + maxScroll,
      onUpdate: paint, onRefreshInit: measure, onRefresh: paint });
    const resized = () => { measure(); ScrollTrigger.refresh(); };
    const observer = new ResizeObserver(resized);
    observer.observe(stage);
    observer.observe(track);
    observer.observe(journey.querySelector('.journey'));
    window.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('scroll', hideNav, { passive: true });
    window.addEventListener('resize', resized, { passive: true });
    window.addEventListener('pageshow', restore);
    window.addEventListener('popstate', popped);
    media.addEventListener('change', setMotionPreference);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0); // keeps Lenis and the scrubbed hand-offs in step after a slow frame
    document.fonts.ready.then(() => { if (!stopping) resized(); });
    restore();
    if (location.hash) {
      // A heading inside the hidden opening stage cannot receive keyboard focus.
      stage.dataset.ready = 'true';
      goTo(sectionHash(location.hash), true);
    }
    return () => {
      stopping = true;
      cancelAnimationFrame(restoreFrame);
      gsap.ticker.remove(tick);
      window.removeEventListener('scroll', paint);
      window.removeEventListener('scroll', hideNav);
      clearTimeout(idleTimer);
      window.removeEventListener('resize', resized);
      window.removeEventListener('pageshow', restore);
      window.removeEventListener('popstate', popped);
      media.removeEventListener('change', setMotionPreference);
      observer.disconnect();
      reveal.disconnect();
      trigger.kill();
      undoTransitions();
      lenis?.destroy();
      wipe?.kill();
      clearTimeout(spring);
      showHeld(false);
    };
  }, []);

  return (
    <>
    <Loader />
    {/* Grain sits over the whole page, under the header. */}
    <GrainOverlay />
    <CursorLabel />
    {/* Upright in the side margin, where it covers nothing; the difference blend reads on night and paper. */}
    <p aria-hidden="true" className="scroll-again pointer-events-none fixed bottom-6 right-0.5 z-30 whitespace-nowrap font-mono text-[10px] uppercase leading-none text-white mix-blend-difference [writing-mode:vertical-rl]">Scroll again →</p>
    <div aria-hidden="true" className="scroll-progress pointer-events-none fixed left-0 top-0 z-40 h-0.5 w-full origin-left scale-x-0 bg-[#8a9a5b]" />
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="curtain pointer-events-none fixed inset-0 z-30 h-full w-full">
      <path ref={curtainRef} />
    </svg>
    <main id="home" tabIndex={-1} aria-label="ballR">
      <Header onNavigate={(event) => jumpRef.current?.(event)} />
      <div ref={trackRef} className="scroll-track relative">
        <div ref={stageRef} className="stage sticky top-0 isolate h-svh overflow-clip" tabIndex={-1}>
          <Suspense fallback={null}><ParticleSphereCanvas frameRef={frameRef} /></Suspense>
          <AsciiScene frameRef={frameRef} />
          {/* The paper coming back for About: two cream waves, one just ahead of the other. */}
          <div aria-hidden="true" className="wave wave-lead" />
          <div aria-hidden="true" className="wave" />
          <IntroSection />
          <AboutScene onNavigate={(event) => jumpRef.current?.(event)} />
          <Wordmark />
        </div>
        <div id="intro" className="pointer-events-none absolute" />
        <div id="about" className="pointer-events-none absolute" />
      </div>
      <ExperienceSection onNavigate={(event) => jumpRef.current?.(event)} />
      <DuskTransition />
      <ProjectsSection opened={project} onOpen={openProject} onClose={closeProject} />
      <ContactSection onNavigate={(event) => jumpRef.current?.(event)} />
    </main>
    </>
  );
}
