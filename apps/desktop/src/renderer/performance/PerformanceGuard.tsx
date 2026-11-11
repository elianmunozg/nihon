import { useEffect, useState } from 'react';
import { t, useMessages, Toast } from '@nihon/ui';
import { useAppearance } from '../store';
import { FrameHealth } from './frame-health';
export function PerformanceGuard() {
  useMessages();
  const { simpleMode, autoSimple, lowEndDismissed, dismissLowEnd, setSimpleMode } = useAppearance();
  const [notice, setNotice] = useState(false);
  useEffect(() => {
    if (simpleMode || !autoSimple || lowEndDismissed) return;
    const health = new FrameHealth();
    let frame = 0;
    const active = () => !document.hidden && document.hasFocus();
    const sample = (now: number) => {
      frame = 0;
      if (!active()) {
        health.reset();
        return;
      }
      if (health.sample(now, true)) {
        setSimpleMode(true);
        setNotice(true);
        return;
      }
      frame = requestAnimationFrame(sample);
    };
    const schedule = () => {
      if (active() && !frame) frame = requestAnimationFrame(sample);
      else if (!active()) {
        cancelAnimationFrame(frame);
        frame = 0;
        health.reset();
      }
    };
    schedule();
    window.addEventListener('focus', schedule);
    window.addEventListener('blur', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('focus', schedule);
      window.removeEventListener('blur', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [simpleMode, autoSimple, lowEndDismissed, setSimpleMode]);
  return notice ? (
    <Toast
      message={t(
        'Simple mode was enabled after sustained slow frames. You can change it in Theme.',
      )}
      onDismiss={() => {
        setNotice(false);
        dismissLowEnd();
      }}
      action={
        <button
          type="button"
          onClick={() => {
            setSimpleMode(false);
            dismissLowEnd();
            setNotice(false);
          }}
        >
          {t('Undo automatic Simple mode')}
        </button>
      }
    />
  ) : null;
}
