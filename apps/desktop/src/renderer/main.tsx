import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DesktopRoot } from './DesktopRoot';
import './themes/starlight.css';
import { AudioProvider } from './audio/AudioProvider';
import { Backdrop } from './audio/Backdrop';
import experience from './audio/experience.module.css';
import { RuntimeSettings } from './settings/RuntimeSettings';
import { ErrorBoundary } from './ErrorBoundary';
import { PerformanceGuard } from './performance/PerformanceGuard';

const root = document.getElementById('root');
if (!root) throw new Error('Nihon could not find the application root.');
createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <AudioProvider>
        <RuntimeSettings>
          <div className={experience.root}>
            <Backdrop />
            <DesktopRoot />
            <PerformanceGuard />
          </div>
        </RuntimeSettings>
      </AudioProvider>
    </ErrorBoundary>
  </StrictMode>,
);
