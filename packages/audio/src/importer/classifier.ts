export const AUDIO_EXTENSIONS = new Set(['.mp3', '.ogg', '.wav', '.flac', '.m4a']);
export const WALLPAPER_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.mp4',
  '.webm',
]);

export type ImportEvent = AudioEvent;
export type ImportMusicContext = MusicContext;
export type ImportWallpaperSlot = WallpaperSlot;

export function normalizedFilename(value: string): string {
  const name = value.replaceAll('\\', '/').split('/').at(-1) ?? value;
  return name
    .replace(/\.[^.]+$/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** KHS preset has priority over general keywords, especially Error Select. */
export function classifyFilename(value: string): ImportEvent[] {
  const normalized = normalizedFilename(value);
  const compact = normalized.replaceAll(' ', '');
  if (compact.includes('errorselect')) return ['error'];
  if (compact.includes('itemget')) return ['addToLibrary', 'success', 'updatesFound'];
  if (compact.includes('saveload')) return ['downloadComplete', 'chapterComplete'];
  if (compact.includes('cursormove') || /\b(cursor|move)\b/.test(normalized))
    return ['cursorMove', 'tabSwitch'];
  if (/\b(error|invalid|fail|failure)\b/.test(normalized)) return ['error'];
  if (/\b(cancel|back)\b/.test(normalized)) return ['cancel', 'menuClose'];
  if (/\b(select|confirm|ok|accept)\b/.test(normalized)) return ['confirm', 'menuOpen'];
  if (/\b(page|pageturn)\b/.test(normalized)) return ['pageTurn'];
  if (/\b(download|save|load)\b/.test(normalized)) return ['downloadComplete'];
  if (/\b(chapter)\b/.test(normalized)) return ['chapterComplete'];
  if (/\b(tab|switch)\b/.test(normalized)) return ['tabSwitch'];
  if (/\b(close)\b/.test(normalized)) return ['menuClose'];
  if (/\b(open|menu)\b/.test(normalized)) return ['menuOpen'];
  if (/\b(add|library)\b/.test(normalized)) return ['addToLibrary'];
  if (/\b(update|updates)\b/.test(normalized)) return ['updatesFound'];
  if (/\b(installed|extension)\b/.test(normalized)) return ['extensionInstalled'];
  if (/\b(success|complete|win)\b/.test(normalized)) return ['success'];
  return [];
}

export function classifyDuration(seconds: number | undefined): 'sfx' | 'music' | 'unknown' {
  if (seconds !== undefined && Number.isFinite(seconds) && seconds >= 0 && seconds < 3)
    return 'sfx';
  if (seconds !== undefined && Number.isFinite(seconds) && seconds > 30) return 'music';
  return 'unknown';
}

export function classifyMusicContext(value: string): ImportMusicContext | undefined {
  const name = normalizedFilename(value);
  const compact = name.replaceAll(' ', '');
  if (/\b(menu|main)\b/.test(name) || compact === 'mainmenu') return 'mainMenu';
  if (/\blibrary\b/.test(name)) return 'library';
  if (/\bbrowse\b/.test(name)) return 'browse';
  if (/\breader\b/.test(name)) return 'reader';
  if (/\bsettings\b/.test(name)) return 'settings';
  if (/\bdownloads?\b/.test(name)) return 'downloads';
  return undefined;
}

export function classifyWallpaperSlot(value: string): ImportWallpaperSlot {
  return classifyMusicContext(value) ?? 'global';
}
import type { AudioEvent, MusicContext, WallpaperSlot } from '../manifest.ts';
