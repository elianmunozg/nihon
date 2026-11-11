import { t, useMessages } from '@nihon/ui';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { Dialog } from '@nihon/ui';
import { useAppSettings } from './preferences';
import styles from './settings.module.css';
export function RuntimeSettings({ children }: { children: ReactNode }) {
  useMessages();
  const { value } = useAppSettings(),
    [closing, setClosing] = useState(false);
  useEffect(() => window.nihon?.app.onCloseRequested(() => setClosing(true)), []);
  useEffect(() => {
    document.documentElement.dataset.accent = value.accent;
    document.documentElement.dataset.reducedMotion = String(value.reducedMotion);
  }, [value.accent, value.reducedMotion]);
  useEffect(() => {
    const fullscreen = () => void window.nihon.app.toggleFullscreen();
    window.addEventListener('nihon:fullscreen', fullscreen);
    return () => window.removeEventListener('nihon:fullscreen', fullscreen);
  }, []);
  return (
    <MotionConfig reducedMotion={value.reducedMotion ? 'always' : 'user'}>
      {children}
      <Dialog
        priority={1000}
        open={closing}
        title={t('Close Nihon?')}
        onClose={() => {
          setClosing(false);
          void window.nihon.app.confirmClose(false);
        }}
        footer={
          <div className={styles.actions}>
            <button
              type="button"
              onClick={() => {
                setClosing(false);
                void window.nihon.app.confirmClose(false);
              }}
            >
              {t('Keep reading')}
            </button>
            <button type="button" onClick={() => void window.nihon.app.confirmClose(true)}>
              {t('Close Nihon')}
            </button>
          </div>
        }
      >
        <p>
          {t(
            'Your current page will be saved and the local service will stop cleanly. An active restore finishes before shutdown.',
          )}
        </p>
      </Dialog>
    </MotionConfig>
  );
}
