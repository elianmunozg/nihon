import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DesktopRoot } from './DesktopRoot';
import './themes/starlight.css';
import { AudioProvider } from './audio/AudioProvider';
import { Backdrop } from './audio/Backdrop';
import experience from './audio/experience.module.css';

const root = document.getElementById('root');
if (!root) throw new Error('Nihon could not find the application root.');
createRoot(root).render(
  <StrictMode>
    <AudioProvider>
      <div className={experience.root}>
        <Backdrop />
        <DesktopRoot />
      </div>
    </AudioProvider>
  </StrictMode>,
);
