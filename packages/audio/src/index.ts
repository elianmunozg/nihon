/** Event vocabulary for the M3 audio engine. M0 makes no audio or network requests. */
export const AUDIO_EVENTS = [
  'cursor-move',
  'confirm',
  'cancel',
  'menu-open',
  'menu-close',
  'tab-switch',
  'error',
  'success',
  'download-complete',
  'page-turn',
  'chapter-complete',
  'add-to-library',
  'new-updates',
  'extension-installed',
] as const;

export type AudioEvent = (typeof AUDIO_EVENTS)[number];
export type AudioContextName = 'menu' | 'library' | 'browse' | 'reader' | 'settings' | 'downloads';
