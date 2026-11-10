import { useEffect } from 'react';
import { useAudioExperience } from '../audio/experience-context';
export function useCatalogShortcuts(
  active: boolean,
  secondary: () => boolean,
  filters: () => void,
) {
  const { play } = useAudioExperience();
  useEffect(() => {
    if (!active) return;
    const listener = (event: Event) => {
      if (event.defaultPrevented || !(event instanceof CustomEvent)) return;
      if (event.detail === 'filters') {
        play('confirm');
        filters();
        event.preventDefault();
      } else if (event.detail === 'secondary' && secondary()) {
        play('confirm');
        event.preventDefault();
      }
    };
    window.addEventListener('nihon:catalog-action', listener);
    return () => window.removeEventListener('nihon:catalog-action', listener);
  }, [active, secondary, filters, play]);
}
