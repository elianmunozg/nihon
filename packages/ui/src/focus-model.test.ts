import { describe, expect, it } from 'vitest';
import { gamepadActions, GamepadRepeater, nearestFocusIndex, wrapIndex } from './focus-model';

describe('shared focus navigation', () => {
  it('wraps command groups and handles empty groups', () => {
    expect(wrapIndex(0, -1, 7)).toBe(6);
    expect(wrapIndex(6, 1, 7)).toBe(0);
    expect(wrapIndex(0, 1, 0)).toBe(-1);
  });
  it('finds a nearby directional target while ignoring the opposite half-plane', () => {
    const rects = [
      { left: 0, top: 0, width: 30, height: 20 },
      { left: 0, top: 50, width: 30, height: 20 },
      { left: 200, top: 40, width: 30, height: 20 },
    ];
    expect(nearestFocusIndex(rects, 0, 'down')).toBe(1);
    expect(nearestFocusIndex(rects, 0, 'right')).toBe(2);
    expect(nearestFocusIndex(rects, 0, 'up')).toBe(-1);
  });
  it('maps standard gamepad D-pad, face buttons and shoulders', () => {
    const buttons = Array.from({ length: 16 }, (_, index) => ({
      pressed: [0, 1, 4, 5, 13].includes(index),
    }));
    expect(gamepadActions({ buttons, axes: [] })).toEqual([
      'down',
      'confirm',
      'back',
      'previousTab',
      'nextTab',
    ]);
    expect(gamepadActions({ buttons: [], axes: [-0.7, 0] })).toEqual(['left']);
  });
  it('maps X and Y to active catalog actions', () => {
    const buttons = Array.from({ length: 16 }, (_, index) => ({
      pressed: index === 2 || index === 3,
    }));
    expect(gamepadActions({ buttons, axes: [] })).toEqual(['secondary', 'filters']);
  });
  it('does not repeat held confirm and rate-limits directional repeats', () => {
    const repeater = new GamepadRepeater();
    expect(repeater.update(['down', 'confirm'], 0)).toEqual(['down', 'confirm']);
    expect(repeater.update(['down', 'confirm'], 200)).toEqual([]);
    expect(repeater.update(['down', 'confirm'], 350)).toEqual(['down']);
    expect(repeater.update(['down', 'confirm'], 400)).toEqual([]);
    expect(repeater.update([], 450)).toEqual([]);
    expect(repeater.update(['confirm'], 500)).toEqual(['confirm']);
  });
});
