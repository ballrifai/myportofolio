import { createRoot } from 'react-dom/client';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import App from './App.jsx';
import './styles.css';

// Every page load (refresh or a shared #section link) starts at the cover: no restored scroll position, no leftover #section.
// ScrollTrigger keeps its own copy of the scroll position, so clear it through its API.
ScrollTrigger.clearScrollMemory('manual');
// One exception: "Back" from the More page, which asks for About once (a flag set by the More link).
const back = sessionStorage.getItem('returnTo') === '#about' && location.hash === '#about';
sessionStorage.removeItem('returnTo');
history.replaceState(null, '', location.pathname + location.search + (back ? '#about' : ''));
if (!back) window.scrollTo(0, 0);

createRoot(document.getElementById('root')).render(<App />);
