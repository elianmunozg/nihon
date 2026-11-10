import { useCallback, useEffect, useState } from 'react';
import type { AudioEvent } from '@nihon/audio';
import { useAudioExperience } from '../audio/experience-context';

export function useNotice() {
  const [notice, setNotice] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);
  const { play } = useAudioExperience();
  const notify = useCallback(
    (message: string, tone: 'success' | 'error' = 'success', sound?: AudioEvent) => {
      setNotice({ message, tone });
      play(sound ?? (tone === 'error' ? 'error' : 'success'));
    },
    [play],
  );
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timeout);
  }, [notice]);
  const dismiss = useCallback(() => setNotice(null), []);
  return { notify, notice, dismiss };
}
