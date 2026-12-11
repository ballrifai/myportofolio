// Jalankan di preview setelah mengaktifkan tautan About dari cover.
export function assertAboutDestination() {
  const targets = document.querySelectorAll('#about');
  const marker = targets[0];
  if (targets.length !== 1 || !marker.closest('.scroll-track')) {
    throw new Error('About must be a unique marker at the end of the opening track.');
  }
  assertAboutDeepLink();
  const heading = document.getElementById('about-title');
  if (document.activeElement !== heading) throw new Error('About heading must receive focus after activation.');
  return { hash: location.hash, focus: heading.id };
}

// Jalankan setelah membuka URL #about dari dokumen baru.
export function assertAboutDeepLink() {
  const bounds = document.getElementById('about-title')?.getBoundingClientRect();
  const scene = document.querySelector('.about-scene');
  if (location.hash !== '#about' || !bounds || bounds.top < 0 || bounds.bottom > innerHeight || scene.inert) {
    throw new Error('Opening #about must show the About heading.');
  }
  return { hash: location.hash, top: bounds.top, scrollY };
}
