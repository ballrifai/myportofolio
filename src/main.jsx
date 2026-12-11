import { createRoot } from 'react-dom/client';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import App from './App.jsx';
import './styles.css';

// Every page load (refresh or a shared #section link) starts at the cover: no restored scroll position, no leftover #section.
// ScrollTrigger keeps its own copy of the scroll position, so clear it through its API.
ScrollTrigger.clearScrollMemory('manual');
history.replaceState(null, '', location.pathname + location.search);
window.scrollTo(0, 0);

createRoot(document.getElementById('root')).render(<App />);
