import { createRoot } from 'react-dom/client';
import WhoSection from './components/WhoSection.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <main>
    <a href="/#about" className="fixed left-4 top-4 z-10 inline-flex min-h-11 items-center rounded-lg border border-ink/30 bg-paper px-4 text-sm font-semibold text-ink hover:border-ink">← Back</a>
    <WhoSection />
  </main>,
);
