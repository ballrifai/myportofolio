import { createRoot } from 'react-dom/client';
import WhoSection from './components/WhoSection.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <main className="bg-ink text-paper">
    <WhoSection />
  </main>,
);
