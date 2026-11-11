import { useCallback, useState } from 'react';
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
  const dismiss = useCallback(() => setNotice(null), []);
  return { notify, notice, dismiss };
}
