import { useSyncExternalStore } from 'react';
import type { NavigationAction } from './focus-model';
export const KEY_BINDINGS = [
  ['up', 'Move up', 'menu', 'ArrowUp'],
  ['down', 'Move down', 'menu', 'ArrowDown'],
  ['left', 'Move left', 'menu', 'ArrowLeft'],
  ['right', 'Move right', 'menu', 'ArrowRight'],
  ['confirm', 'Confirm', 'menu', 'Enter'],
  ['back', 'Back', 'global', 'Escape'],
  ['previousTab', 'Previous tab', 'menu', 'PageUp'],
  ['nextTab', 'Next tab', 'menu', 'PageDown'],
  ['secondary', 'Secondary action', 'menu', 'x'],
  ['filters', 'Filters', 'menu', 'y'],
  ['fullscreen', 'Fullscreen', 'global', 'F11'],
  ['readerRight', 'Reader right', 'reader', 'ArrowRight'],
  ['readerLeft', 'Reader left', 'reader', 'ArrowLeft'],
  ['readerUp', 'Reader up', 'reader', 'ArrowUp'],
  ['readerDown', 'Reader down', 'reader', 'ArrowDown'],
  ['readerAdvance', 'Reader advance', 'reader', 'Space'],
  ['readerNextPage', 'Reader next page', 'reader', 'PageDown'],
  ['readerPreviousPage', 'Reader previous page', 'reader', 'PageUp'],
  ['readerFirst', 'First page', 'reader', 'Home'],
  ['readerLast', 'Last page', 'reader', 'End'],
  ['readerPreviousChapter', 'Previous chapter', 'reader', '['],
  ['readerNextChapter', 'Next chapter', 'reader', ']'],
  ['readerMenu', 'Reader menu', 'reader', 'm'],
  ['readerFullscreen', 'Reader fullscreen', 'reader', 'f'],
  ['readerGap', 'Toggle page gap', 'reader', 'g'],
  ['readerZoomIn', 'Zoom in', 'reader', '='],
  ['readerZoomOut', 'Zoom out', 'reader', '-'],
  ['readerZoomReset', 'Reset zoom', 'reader', '0'],
] as const;
export type BindingId = (typeof KEY_BINDINGS)[number][0];
export const GAMEPAD_DEFAULTS: Record<NavigationAction, number> = {
  up: 12,
  down: 13,
  left: 14,
  right: 15,
  confirm: 0,
  back: 1,
  secondary: 2,
  filters: 3,
  previousTab: 4,
  nextTab: 5,
  zoomOut: 6,
  zoomIn: 7,
};
export interface ControlSettings {
  keyboard: Record<BindingId, string>;
  gamepad: Record<NavigationAction, number>;
  deadzone: number;
  sensitivity: number;
}
export const DEFAULT_CONTROLS: ControlSettings = {
  keyboard: Object.fromEntries(KEY_BINDINGS.map(([id, , , key]) => [id, key])) as Record<
    BindingId,
    string
  >,
  gamepad: GAMEPAD_DEFAULTS,
  deadzone: 0.65,
  sensitivity: 1,
};
export function shortcutConflict(
  keyboard: Record<BindingId, string>,
  id: BindingId,
  chord: string,
): BindingId | null {
  const scope = KEY_BINDINGS.find((entry) => entry[0] === id)![2];
  return (
    KEY_BINDINGS.find(
      ([other, , area]) =>
        other !== id &&
        (scope === 'global' || area === 'global' || scope === area) &&
        typeof keyboard[other] === 'string' &&
        keyboard[other].toLowerCase().replace(/^shift\+/, '') ===
          chord.toLowerCase().replace(/^shift\+/, ''),
    )?.[0] ?? null
  );
}
export function keyboardChord(
  event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey'>,
): string {
  const key =
    event.key === ' '
      ? 'Space'
      : event.key === '+'
        ? '='
        : event.key.length === 1
          ? event.key.toLowerCase()
          : event.key;
  return [
    event.ctrlKey ? 'Ctrl' : '',
    event.altKey ? 'Alt' : '',
    event.metaKey ? 'Meta' : '',
    event.shiftKey && event.key !== '+' ? 'Shift' : '',
    key,
  ]
    .filter(Boolean)
    .join('+');
}
export function matchedBinding(
  config: ControlSettings,
  event: KeyboardEvent,
  scope: 'menu' | 'reader' | 'global',
): BindingId | undefined {
  const chord = keyboardChord(event),
    plain = chord.replace(/^Shift\+/, '');
  return KEY_BINDINGS.find(
    ([id, , area]) =>
      (area === scope || area === 'global') &&
      [chord.toLowerCase(), plain.toLowerCase()].includes(config.keyboard[id].toLowerCase()),
  )?.[0];
}
export function parseControls(value: unknown): ControlSettings {
  const data = (value && typeof value === 'object' ? value : {}) as Partial<ControlSettings>;
  const keyboard = { ...DEFAULT_CONTROLS.keyboard };
  for (const [id] of KEY_BINDINGS) {
    const chord = data.keyboard?.[id];
    if (
      typeof chord === 'string' &&
      chord.length > 0 &&
      chord.length <= 50 &&
      !shortcutConflict({ ...keyboard, ...data.keyboard }, id, chord)
    )
      keyboard[id] = chord;
  }
  const gamepad = { ...GAMEPAD_DEFAULTS };
  for (const action of Object.keys(gamepad) as NavigationAction[]) {
    const button = data.gamepad?.[action];
    if (typeof button === 'number' && Number.isInteger(button) && button >= 0 && button <= 31)
      gamepad[action] = button;
  }
  if (new Set(Object.values(gamepad)).size !== Object.values(gamepad).length)
    Object.assign(gamepad, GAMEPAD_DEFAULTS);
  return {
    keyboard,
    gamepad,
    deadzone:
      typeof data.deadzone === 'number' && Number.isFinite(data.deadzone)
        ? Math.max(0.1, Math.min(0.95, data.deadzone))
        : 0.65,
    sensitivity:
      typeof data.sensitivity === 'number' && Number.isFinite(data.sensitivity)
        ? Math.max(0.5, Math.min(2, data.sensitivity))
        : 1,
  };
}
let current: ControlSettings = DEFAULT_CONTROLS;
try {
  current = parseControls(JSON.parse(localStorage.getItem('nihon-controls-v1') ?? '{}'));
} catch {
  /* Defaults work without storage. */
}
const listeners = new Set<() => void>();
export function getControls(): ControlSettings {
  return current;
}
export function saveControls(value: ControlSettings): void {
  current = parseControls(value);
  try {
    localStorage.setItem('nihon-controls-v1', JSON.stringify(current));
  } catch {
    /* Still usable in memory. */
  }
  for (const listener of listeners) listener();
}
export function useControls(): ControlSettings {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getControls,
    getControls,
  );
}
export function controlPrompt(
  action: NavigationAction | BindingId,
  gamepad: boolean,
  config = current,
): string {
  if (gamepad) {
    const index = config.gamepad[action as NavigationAction];
    return (
      ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→'][
        index
      ] ?? `#${index}`
    );
  }
  const key = config.keyboard[action as BindingId] ?? action;
  return (
    (
      {
        ArrowUp: '↑',
        ArrowDown: '↓',
        ArrowLeft: '←',
        ArrowRight: '→',
        Enter: '↵',
        Escape: 'esc',
        PageUp: 'PgUp',
        PageDown: 'PgDn',
      } as Record<string, string>
    )[key] ?? key
  );
}
