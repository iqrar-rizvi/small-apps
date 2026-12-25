import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);

// An installed copy opens with no network. Registered after load so it never slows the first visit.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  addEventListener('load', () => navigator.serviceWorker.register('/workbench/sw.js', { scope: '/workbench/' }).catch(() => {}));
}
