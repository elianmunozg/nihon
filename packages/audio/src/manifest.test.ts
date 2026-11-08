import { describe, expect, it } from 'vitest';
import { DEFAULT_PACK, validateManifest } from './manifest';

describe('personal pack manifests', () => {
  it('accepts SFX-only packs and one file assigned to multiple events', () => {
    const parsed = validateManifest({
      name: 'KHS',
      sfx: { confirm: 'sfx/select.mp3', menuOpen: 'sfx/select.mp3' },
      music: {},
      wallpapers: {},
    });
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.sfx.confirm).toBe(parsed.sfx.menuOpen);
    expect(parsed.music).toEqual({});
    expect(parsed.wallpapers).toEqual({});
    expect(validateManifest(DEFAULT_PACK)).toEqual(DEFAULT_PACK);
  });

  it.each([
    '../move.wav',
    '/move.wav',
    'C:\\Downloads\\move.wav',
    'sfx/../move.wav',
    'sfx\\move.wav',
    'sfx//move.wav',
  ])('rejects unsafe media path %s', (path) => {
    expect(() => validateManifest({ name: 'Unsafe', sfx: { cursorMove: path } })).toThrow();
  });

  it('rejects unknown events, invalid loop ranges and duplicate inventory', () => {
    expect(() => validateManifest({ name: 'Bad', sfx: { unknownEvent: 'sfx/a.wav' } })).toThrow();
    expect(() =>
      validateManifest({ name: 'Bad', loopPoints: { 'music/a.ogg': { start: 10, end: 2 } } }),
    ).toThrow();
    expect(() =>
      validateManifest({
        name: 'Bad',
        files: [
          { path: 'sfx/a.wav', kind: 'sfx' },
          { path: 'sfx/a.wav', kind: 'sfx' },
        ],
      }),
    ).toThrow();
  });
});
