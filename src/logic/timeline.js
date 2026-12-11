export const PAPER = [255, 252, 245];
export const INK = [13, 13, 13];
export const HEADLINE_LEFT = 'welcome to';
export const HEADLINE_RIGHT = 'my portfolio';
const letterCounts = [HEADLINE_LEFT, HEADLINE_RIGHT].map((text) => Array.from(text.replace(/\s/g, '')).length);
export const INTRO_STANZAS = [
  ["I'm Iqbal Rifa'i.", 'I build web apps and small tools.'],
];
export const ABOUT_TITLE = 'About me';
export const ABOUT_PARAGRAPHS = [
  "I'm Iqbal Rifa'i, an Informatics student building web apps and small tools for everyday problems.",
  'I built Atur Duit Lu to track personal finances and made a Windows overlay for checking laptop temperatures at a glance.',
  "I enjoy building interfaces around real tasks. I'm also exploring machine learning and cyber security.",
];
const aboutLetterCount = ABOUT_TITLE.replace(/\s/g, '').length;
const aboutWordCount = ABOUT_PARAGRAPHS.join(' ').split(' ').length;
export const INTRO_LINKS = ['About', 'Projects', 'Contact'];

// Figma start/group duration/stagger in ms. Fit each sequence to its scroll phase.
const DESKTOP_LETTERS = [[2950, 200, 90], [3120, 175.676, 79.054]];
const MOBILE_LETTERS = [[2900, 169.231, 76.154], [3050, 148.649, 66.892]];
const DESKTOP_WORDS = [[5050, 121.429, 48.571]];
const MOBILE_WORDS = [[4800, 107.143, 42.857]];
const wordCounts = INTRO_STANZAS.map((lines) => lines.join(' ').split(' ').length);

export const clamp01 = (value) => Number.isNaN(value) ? 0 : Math.min(1, Math.max(0, value));
export function rangeProgress(value, start, end) {
  if (!Number.isFinite(value) || !Number.isFinite(start) || !Number.isFinite(end)) return 0;
  return end <= start ? Number(value >= start) : clamp01((value - start) / (end - start));
}
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) ** 2;
const stagger = ([start, length, step], index, time) => easeOut(rangeProgress(time, start + step * index, start + step * index + length));
const endTime = ([start, length, step], count) => start + step * (count - 1) + length;

const ORBIT = [0.21, 0.42];
const ORBIT_STRETCH = 3; // change .scroll-track in styles.css along with this
const total = 1 + (ORBIT_STRETCH - 1) * (ORBIT[1] - ORBIT[0]);
const knotA = ORBIT[0] / total;
const knotB = (ORBIT[0] + ORBIT_STRETCH * (ORBIT[1] - ORBIT[0])) / total;
export function slowOrbit(t) {
  if (t <= knotA) return t / knotA * ORBIT[0];
  if (t <= knotB) return ORBIT[0] + (t - knotA) / (knotB - knotA) * (ORBIT[1] - ORBIT[0]);
  return ORBIT[1] + (t - knotB) / (1 - knotB) * (1 - ORBIT[1]);
}
// Inverse of slowOrbit: the share of the opening's scroll where a given progress happens.
export function orbitScroll(p) {
  if (p <= ORBIT[0]) return p / ORBIT[0] * knotA;
  if (p <= ORBIT[1]) return knotA + (p - ORBIT[0]) / (ORBIT[1] - ORBIT[0]) * (knotB - knotA);
  return knotB + (p - ORBIT[1]) / (1 - ORBIT[1]) * (1 - knotB);
}

export function computeOpeningState({ scrollY, maxScroll, aboutLength = 0, viewportWidth, viewportHeight, reducedMotion = false }) {
  const openingEnd = maxScroll - aboutLength;
  // The orbit inside the sphere (progress 0.21-0.42), up to the welcome, gets 4.5 times its share of scroll.
  const progress = slowOrbit(openingEnd > 0 ? rangeProgress(scrollY, 0, openingEnd) : 0);
  const aboutT = aboutLength > 0 ? rangeProgress(scrollY, openingEnd, maxScroll) : 0;
  // About phase, like the welcome: old copy leaves, paper returns, the title rises letter by letter
  // at the bottom, moves up-left, then the photo and the bio words arrive.
  const narrationOut = smooth(rangeProgress(aboutT, 0, 0.15));
  const headlineExit = smooth(rangeProgress(aboutT, 0.03, 0.25));
  const paperBack = smooth(rangeProgress(aboutT, 0.1, 0.28));
  // With motion, paper comes back as a wave rising over the dark instead of a fade.
  const sheet = reducedMotion ? 0 : smooth(rangeProgress(aboutT, 0.08, 0.32));
  const aboutIn = smooth(rangeProgress(aboutT, 0.3, 0.45));
  const titleMove = smooth(rangeProgress(aboutT, 0.5, 0.68));
  const photoIn = smooth(rangeProgress(aboutT, 0.62, 0.9));
  const bioIn = rangeProgress(aboutT, 0.72, 0.95);
  const aboutLetterOpacity = Array.from({ length: aboutLetterCount }, (_, i) =>
    reducedMotion ? aboutIn : easeOut(rangeProgress(aboutT, 0.3 + i * 0.012, 0.36 + i * 0.012)));
  const aboutWordOpacities = Array.from({ length: aboutWordCount }, (_, i) =>
    reducedMotion ? smooth(bioIn) : easeOut(rangeProgress(bioIn, i / aboutWordCount * 0.7, i / aboutWordCount * 0.7 + 0.3)));
  const isMobile = viewportWidth < 768;
  const gutter = isMobile ? 12 : 16;
  const coverWidth = Math.max(0, viewportWidth - 2 * gutter);
  const minMark = Math.min(coverWidth, Math.max(76, coverWidth * 0.075));
  const coverMark = Math.max(minMark, Math.min(coverWidth, viewportWidth * 0.42));
  const shade = smooth(rangeProgress(progress, 0.18, 0.42));
  const darkNav = 1 - easeOut(rangeProgress(progress, 0.28, 0.42));
  const lightNav = easeOut(rangeProgress(progress, 0.55, 0.68));
  const navOpacity = darkNav || lightNav;
  const splitT = reducedMotion ? 1 : smooth(rangeProgress(progress, 0.55, 0.80));
  const headlineOpacity = (1 - headlineExit) ** 2 * (reducedMotion
    ? smooth(rangeProgress(progress, 0.38, 0.53))
    : rangeProgress(progress, 0.30, 0.34));
  const letters = isMobile ? MOBILE_LETTERS : DESKTOP_LETTERS;
  const words = isMobile ? MOBILE_WORDS : DESKTOP_WORDS;
  const letterEnd = Math.max(...letters.map((track, i) => endTime(track, letterCounts[i])));
  const letterTime = mix(letters[0][0], letterEnd, rangeProgress(progress, 0.30, 0.52));
  const wordTime = mix(words[0][0], endTime(words[0], wordCounts[0]), rangeProgress(progress, 0.74, 1));
  const letterOpacity = letters.flatMap((track, group) =>
    Array.from({ length: letterCounts[group] }, (_, i) => reducedMotion ? 1 : stagger(track, i, letterTime)));
  const narrationOpacity = (1 - narrationOut) * smooth(rangeProgress(progress, 0.74, reducedMotion ? 0.88 : 0.80));
  const headlineTopPct = mix(isMobile ? 82 : 82.25, isMobile ? 20.25 : 31.25, splitT);
  return {
    progress, isMobile, gutter, headlineTopPct, splitT, headlineOpacity, narrationOpacity,
    aboutOpacity: aboutIn,
    aboutLetterOpacity,
    aboutLetterOffsets: aboutLetterOpacity.map((opacity) => reducedMotion ? 0 : (1 - opacity) * Math.min(isMobile ? 42 : 56, viewportHeight * 0.12)),
    aboutTitleMove: reducedMotion ? 1 : titleMove,
    aboutTitleStartPct: isMobile ? 82 : 82.25,
    aboutWordOpacities,
    headlineExit: reducedMotion ? 0 : headlineExit,
    narrationLift: reducedMotion ? 0 : narrationOut,
    photoRise: reducedMotion ? 1 : photoIn,
    photoOpacity: reducedMotion ? photoIn : Number(aboutT > 0),
    bgRgb: PAPER.map((channel, i) => Math.round(mix(mix(channel, INK[i], shade), channel, reducedMotion ? paperBack : Number(sheet >= 0.9)))),
    sheet,
    shade,
    // The ASCII night view: in once the page is dark, out under the paper (or faded without motion).
    sceneOpacity: smooth(rangeProgress(progress, 0.42, 0.6)) * (reducedMotion ? 1 - paperBack : Number(sheet < 1)),
    nav: { opacity: navOpacity, light: lightNav > 0 && (reducedMotion ? paperBack < 0.35 : sheet < 0.9), interactive: navOpacity >= 0.8 },
    wordmarkWidthPx: reducedMotion
      ? mix(coverMark, minMark, rangeProgress(progress, 0.36, 0.49) >= 0.5 ? 1 : 0)
      : mix(coverMark, minMark, smooth(rangeProgress(progress, 0, 0.45))),
    wordmarkOpacity: (1 - smooth(rangeProgress(aboutT, 0, 0.12))) * (reducedMotion ? 1 - Math.sin(Math.PI * rangeProgress(progress, 0.36, 0.49)) : 1),
    shatterProgress: reducedMotion ? 0 : rangeProgress(progress, 0, 0.42),
    canvasOpacity: 1 - smooth(rangeProgress(progress, reducedMotion ? 0.20 : 0.30, reducedMotion ? 0.42 : 0.34)),
    letterOffsets: letterOpacity.map((opacity) => (1 - opacity) * Math.min(isMobile ? 42 : 56, viewportHeight * 0.12)),
    letterOpacity,
    wordOpacities: words.map((track, group) =>
      Array.from({ length: wordCounts[group] }, (_, i) => reducedMotion ? 1 : mix(0.15, 1, stagger(track, i, wordTime)))),
  };
}

export function computeHeadlineTransforms({ rowWidth, leftWidth, leftHeight, rightWidth, spacePx, splitT, isMobile }) {
  const centerLeft = Math.max(0, (rowWidth - leftWidth - spacePx - rightWidth) / 2);
  return {
    leftX: mix(centerLeft, 0, splitT),
    rightX: mix(centerLeft + leftWidth + spacePx, rowWidth - rightWidth, splitT),
    rightY: (leftHeight + 10) * splitT,
  };
}
