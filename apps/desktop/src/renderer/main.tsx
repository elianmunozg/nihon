import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DesktopRoot } from './DesktopRoot';
import './themes/starlight.css';

const root = document.getElementById('root');
if (!root) throw new Error('Nihon could not find the application root.');
createRoot(root).render(
  <StrictMode>
    <DesktopRoot />
  </StrictMode>,
);
