export const projects = [
  { id: 'atur-duit-lu', name: 'Atur Duit Lu', stack: ['Flutter Web', 'Supabase'] },
  { id: 'sigma', name: 'SIGMA', stack: ['Java', 'MySQL'] },
  { id: 'temperature-overlay', name: 'Temperature Overlay', stack: ['C++', 'Windows'] },
];

export function projectHash(index) {
  return '#projects/' + projects[index].id;
}

export function projectIndex(hash) {
  const index = projects.findIndex((_, i) => projectHash(i) === hash);
  return index < 0 ? null : index;
}

export function sectionHash(hash) {
  if (hash.startsWith('#projects/')) return '#projects';
  return ['#intro', '#about', '#career', '#projects', '#contact'].includes(hash) ? hash : '#home';
}

export function adjacentProject(index, step) {
  return (index + projects.length + step) % projects.length;
}
