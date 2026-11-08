import { describe, expect, it } from 'vitest';
import { DEFAULT_AUDIO_PREFERENCES, equalPowerCrossfade, musicGain } from './preferences';
import { RateLimiter } from './rate-limiter';

describe('music envelopes', () => {
  it('preserves equal power across a crossfade and clamps endpoints', () => {
    const middle = equalPowerCrossfade(0.5);
    expect(middle.incoming ** 2 + middle.outgoing ** 2).toBeCloseTo(1);
    expect(equalPowerCrossfade(-1)).toEqual({ incoming: 0, outgoing: 1 });
    expect(equalPowerCrossfade(2).incoming).toBe(1);
  });

  it('combines ducking, reader attenuation and mute without changing user volume', () => {
    const original = { ...DEFAULT_AUDIO_PREFERENCES };
    expect(musicGain(original, 'mainMenu', true)).toBeCloseTo(original.musicVolume * 0.3);
    expect(musicGain(original, 'reader', true)).toBeCloseTo(
      original.musicVolume * original.readerMusicVolume * 0.3,
    );
    expect(musicGain({ ...original, readerMusicMuted: true }, 'reader', false)).toBe(0);
    expect(musicGain({ ...original, musicMuted: true }, 'mainMenu', false)).toBe(0);
    expect(original.musicVolume).toBe(DEFAULT_AUDIO_PREFERENCES.musicVolume);
  });
});

describe('cursor rate limiter', () => {
  it('drops bursts instead of postponing them and permits a later focus change', () => {
    const limiter = new RateLimiter(65);
    expect(limiter.allow(0)).toBe(true);
    expect(limiter.allow(10)).toBe(false);
    expect(limiter.allow(64)).toBe(false);
    expect(limiter.allow(65)).toBe(true);
    limiter.reset();
    expect(limiter.allow(66)).toBe(true);
  });
});
