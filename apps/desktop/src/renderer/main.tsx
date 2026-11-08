import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './themes/starlight.css';

const root = document.getElementById('root');
if (!root) throw new Error('Nihon could not find the application root.');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
