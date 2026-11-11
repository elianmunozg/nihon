import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONTROLS,
  keyboardChord,
  matchedBinding,
  parseControls,
  shortcutConflict,
} from './controls';
describe('scoped user controls', () => {
  it('detects conflicting bindings while allowing the same key in separate screens', () => {
    expect(shortcutConflict(DEFAULT_CONTROLS.keyboard, 'confirm', 'Escape')).toBe('back');
    expect(shortcutConflict(DEFAULT_CONTROLS.keyboard, 'confirm', 'ArrowDown')).toBe('down');
    expect(shortcutConflict(DEFAULT_CONTROLS.keyboard, 'readerMenu', 'x')).toBeNull();
  });
  it('maps rebinding and modifier chords and retains shift-page behavior', () => {
    const config = parseControls({
      ...DEFAULT_CONTROLS,
      keyboard: { ...DEFAULT_CONTROLS.keyboard, confirm: 'Ctrl+k' },
    });
    const event = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true });
    expect(keyboardChord(event)).toBe('Ctrl+k');
    expect(matchedBinding(config, event, 'menu')).toBe('confirm');
    expect(
      matchedBinding(config, new KeyboardEvent('keydown', { key: ' ', shiftKey: true }), 'reader'),
    ).toBe('readerAdvance');
  });
  it('rejects duplicate gamepad assignments and clamps invalid axes settings', () => {
    expect(
      parseControls({
        gamepad: { ...DEFAULT_CONTROLS.gamepad, confirm: 1 },
        deadzone: 2,
        sensitivity: -1,
      }),
    ).toMatchObject({ gamepad: DEFAULT_CONTROLS.gamepad, deadzone: 0.95, sensitivity: 0.5 });
  });
});
