import '@fontsource/fredoka/latin-400.css';
import '@fontsource/fredoka/latin-600.css';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './ui/style.css';

createRoot(document.getElementById('root')!).render(<App />);
