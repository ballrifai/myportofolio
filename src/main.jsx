import { createRoot } from 'react-dom/client';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import App from './App.jsx';
import './styles.css';

// App positions shared links once the animated sections have been measured.
ScrollTrigger.clearScrollMemory('manual');
if (!location.hash) window.scrollTo(0, 0);

createRoot(document.getElementById('root')).render(<App />);
