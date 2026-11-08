import type { IconName } from '@nihon/ui';

export const destinations = [
  { id: 'library', label: 'Library', icon: 'library', subtitle: 'A universe of your own' },
  { id: 'browse', label: 'Browse', icon: 'compass', subtitle: 'Find your next adventure' },
  { id: 'updates', label: 'Updates', icon: 'updates', subtitle: 'The story continues' },
  { id: 'history', label: 'History', icon: 'history', subtitle: 'Follow your footsteps' },
  { id: 'downloads', label: 'Downloads', icon: 'download', subtitle: 'Take your stories with you' },
  {
    id: 'extensions',
    label: 'Extensions',
    icon: 'extensions',
    subtitle: 'Open a world of possibilities',
  },
  { id: 'settings', label: 'Settings', icon: 'settings', subtitle: 'Make this space your own' },
] as const satisfies ReadonlyArray<{ id: string; label: string; icon: IconName; subtitle: string }>;

export type Destination = (typeof destinations)[number]['id'];

export function nextMenuIndex(current: number, direction: -1 | 1): number {
  return (current + direction + destinations.length) % destinations.length;
}
