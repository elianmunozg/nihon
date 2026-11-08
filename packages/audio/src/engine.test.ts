import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioEngine } from './engine';
import { DEFAULT_PACK } from './manifest';
import type { PackManifest } from './manifest';
import type { AnalysisCache } from './analysis';

function audioHarness() {
  const sourceStarts: Array<ReturnType<typeof vi.fn>> = [];
  const gains: Array<{ value: number; curves: Float32Array[] }> = [];
  const createBuffer = (_channels: number, length: number, sampleRate: number) => {
    const channel = new Float32Array(length);
    return {
      numberOfChannels: 1,
      length,
      sampleRate,
      duration: length / sampleRate,
      getChannelData: () => channel,
    } as unknown as AudioBuffer;
  };
  const decoded = createBuffer(1, 9600, 48_000);
  decoded.getChannelData(0).fill(0.2, 2400);
  const context = {
    state: 'suspended',
    sampleRate: 48_000,
    currentTime: 0,
    destination: {},
    createBuffer,
    createGain: () => {
      const state = { value: 1, curves: [] as Float32Array[] };
      gains.push(state);
      const gain = {
        get value() {
          return state.value;
        },
        set value(value: number) {
          state.value = value;
        },
        cancelScheduledValues: vi.fn(),
        setTargetAtTime: vi.fn((value: number) => {
          state.value = value;
        }),
        setValueAtTime: vi.fn((value: number) => {
          state.value = value;
        }),
        setValueCurveAtTime: vi.fn((curve: Float32Array) => {
          state.curves.push(curve);
          state.value = curve.at(-1) ?? 0;
        }),
      };
      return { gain, connect: vi.fn(), disconnect: vi.fn() };
    },
    createBufferSource: () => {
      const start = vi.fn();
      sourceStarts.push(start);
      return {
        buffer: null,
        playbackRate: { value: 1 },
        connect: vi.fn(),
        disconnect: vi.fn(),
        start,
        stop: vi.fn(),
        onended: null,
        addEventListener: vi.fn(),
      };
    },
    createMediaElementSource: vi.fn(() => ({ connect: vi.fn(), disconnect: vi.fn() })),
    decodeAudioData: vi.fn(async () => decoded),
    resume: vi.fn(async () => {
      context.state = 'running';
    }),
    close: vi.fn(async () => {
      context.state = 'closed';
    }),
  };
  // A deliberately narrow Web Audio fake; real Chromium playback is covered by desktop E2E.
  return {
    context: context as unknown as AudioContext,
    sourceStarts,
    gains,
    decoded,
    decode: context.decodeAudioData,
  };
}

class FakeMusicElement extends EventTarget {
  src = '';
  preload = '';
  crossOrigin = '';
  loop = false;
  currentTime = 0;
  duration = 10;
  paused = true;
  play = vi.fn(async () => {
    this.paused = false;
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
  load = vi.fn();
  removeAttribute = vi.fn();
}

describe('low-latency audio lifecycle', () => {
  const engines: AudioEngine[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('crypto', webcrypto);
  });
  afterEach(() => {
    for (const engine of engines.splice(0)) engine.destroy();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('requires an interaction unlock and leaves page turns silent until enabled at 15%', async () => {
    const harness = audioHarness();
    let now = 0;
    const engine = new AudioEngine({ createContext: () => harness.context, now: () => now });
    engines.push(engine);
    await engine.loadPack(DEFAULT_PACK, () => '');
    expect(engine.play('confirm')).toBe(false);
    await engine.unlock();
    expect(engine.play('pageTurn')).toBe(false);
    expect(engine.play('cursorMove')).toBe(true);
    expect(engine.play('cursorMove')).toBe(false);
    now = 80;
    engine.setPreferences({ pageTurnSound: true });
    expect(engine.play('pageTurn')).toBe(true);
    expect(harness.gains.at(-1)?.value).toBeCloseTo(0.15);
    expect(engine.getDiagnostics().playedEvents).toEqual({ cursorMove: 1, pageTurn: 1 });
  });

  it('decodes one shared SFX once, caches analysis, trims in memory and deduplicates simultaneous mapped events', async () => {
    const harness = audioHarness();
    let now = 0;
    const fetcher = vi.fn(async () => new Response(new Uint8Array([1, 2, 3, 4])));
    const engine = new AudioEngine({
      createContext: () => harness.context,
      fetch: fetcher,
      now: () => now,
    });
    engines.push(engine);
    const pack: PackManifest = {
      ...DEFAULT_PACK,
      name: 'Test',
      sfx: { confirm: 'sfx/select.wav', menuOpen: 'sfx/select.wav' },
    };
    let cached: AnalysisCache = {};
    const save = vi.fn((value: AnalysisCache) => {
      cached = value;
    });
    await engine.loadPack(pack, (path) => path, {}, save);
    expect(harness.decode).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(cached['sfx/select.wav']?.offsetSeconds).toBeCloseTo(0.045);
    await engine.unlock();
    expect(engine.play('confirm')).toBe(true);
    expect(harness.sourceStarts[0]).toHaveBeenCalledWith(0, expect.closeTo(0.045));
    expect(engine.play('menuOpen')).toBe(false);
    now = 26;
    expect(engine.play('menuOpen')).toBe(true);
    now = 100;
    expect(engine.play('confirm')).toBe(true);
    expect(engine.getDiagnostics().decodedSfx).toBe(1);
    save.mockClear();
    await engine.loadPack(pack, (path) => path, cached, save);
    expect(save).not.toHaveBeenCalled();
    expect(harness.decoded.getChannelData(0)[100]).toBe(0);
  });

  it('reports failed decoding and preserves procedural fallback without crashing', async () => {
    const harness = audioHarness();
    const engine = new AudioEngine({
      createContext: () => harness.context,
      fetch: async () => new Response(null, { status: 404 }),
    });
    engines.push(engine);
    await engine.loadPack({ ...DEFAULT_PACK, sfx: { confirm: 'sfx/missing.wav' } }, (path) => path);
    await engine.unlock();
    expect(engine.play('confirm')).toBe(true);
    expect(engine.getDiagnostics().decodedSfx).toBe(0);
    expect(engine.getDiagnostics().warnings[0]).toContain('Cannot decode sfx/missing.wav');
  });

  it('preloads streamed loop decks and overlaps their boundary before the old track ends', async () => {
    const harness = audioHarness();
    const media: FakeMusicElement[] = [];
    const engine = new AudioEngine({
      createContext: () => harness.context,
      createMusicElement: () => {
        const element = new FakeMusicElement();
        media.push(element);
        return element as unknown as HTMLAudioElement;
      },
    });
    engines.push(engine);
    await engine.loadPack(
      { ...DEFAULT_PACK, music: { mainMenu: ['music/menu.ogg'] } },
      (path) => path,
    );
    expect(media).toHaveLength(2);
    expect(media[1]?.load).toHaveBeenCalled();
    expect(media[1]?.play).not.toHaveBeenCalled();
    await engine.unlock();
    expect(media[0]?.play).toHaveBeenCalledTimes(1);
    media[0]!.currentTime = 9.7;
    await vi.advanceTimersByTimeAsync(100);
    expect(media[1]?.play).toHaveBeenCalledTimes(1);
    expect(media[0]?.paused).toBe(false);
    expect(media[1]?.paused).toBe(false);
    expect(harness.decode).not.toHaveBeenCalled();
  });

  it('crossfades screen music and pauses/resumes it on blur without decoding whole tracks', async () => {
    const harness = audioHarness();
    const media: FakeMusicElement[] = [];
    const engine = new AudioEngine({
      createContext: () => harness.context,
      createMusicElement: () => {
        const element = new FakeMusicElement();
        media.push(element);
        return element as unknown as HTMLAudioElement;
      },
    });
    engines.push(engine);
    await engine.loadPack(
      {
        ...DEFAULT_PACK,
        music: { mainMenu: ['music/menu.ogg'], settings: ['music/settings.ogg'] },
      },
      (path) => path,
    );
    await engine.unlock();
    await Promise.resolve();
    engine.setContext('settings');
    await Promise.resolve();
    expect(engine.getDiagnostics().activeMusicTrack).toBe('music/settings.ogg');
    expect(
      harness.gains.some((gain) => gain.curves.some((curve) => (curve.at(-1) ?? 1) < 0.001)),
    ).toBe(true);
    expect(harness.gains.some((gain) => gain.curves.some((curve) => curve.at(-1) === 1))).toBe(
      true,
    );
    engine.setFocused(false);
    expect(media.filter((element) => !element.paused)).toHaveLength(0);
    engine.setFocused(true);
    expect(media[2]?.paused).toBe(false);
  });

  it('ducks the music bus during SFX and restores the saved level afterward', async () => {
    const harness = audioHarness();
    let now = 0;
    const engine = new AudioEngine({ createContext: () => harness.context, now: () => now });
    engines.push(engine);
    await engine.loadPack(DEFAULT_PACK, () => '');
    await engine.unlock();
    expect(harness.gains[2]?.value).toBeCloseTo(0.45);
    engine.play('confirm');
    expect(harness.gains[2]?.value).toBeCloseTo(0.45 * 0.3);
    now = 500;
    await vi.advanceTimersByTimeAsync(100);
    expect(harness.gains[2]?.value).toBeCloseTo(0.45);
  });

  it('keeps fallback menu music playing across screens while retaining reader attenuation', async () => {
    const harness = audioHarness();
    const media: FakeMusicElement[] = [];
    const engine = new AudioEngine({
      createContext: () => harness.context,
      createMusicElement: () => {
        const element = new FakeMusicElement();
        media.push(element);
        return element as unknown as HTMLAudioElement;
      },
    });
    engines.push(engine);
    await engine.loadPack(
      { ...DEFAULT_PACK, music: { mainMenu: ['music/menu.ogg'] } },
      (path) => path,
    );
    await engine.unlock();
    const active = media[0];
    active!.currentTime = 4;
    engine.setContext('library');
    engine.setContext('reader');
    expect(engine.getDiagnostics().activeMusicTrack).toBe('music/menu.ogg');
    expect(engine.getDiagnostics().musicContext).toBe('reader');
    expect(active?.play).toHaveBeenCalledTimes(1);
    expect(active?.currentTime).toBe(4);
    expect(harness.gains[2]?.value).toBeCloseTo(0.45 * 0.25);
  });

  it('stops a sound preview without stopping the background music', async () => {
    const harness = audioHarness();
    const media: FakeMusicElement[] = [];
    const engine = new AudioEngine({
      createContext: () => harness.context,
      fetch: async () => new Response(new Uint8Array([1, 2, 3])),
      createMusicElement: () => {
        const element = new FakeMusicElement();
        media.push(element);
        return element as unknown as HTMLAudioElement;
      },
    });
    engines.push(engine);
    await engine.loadPack(
      { ...DEFAULT_PACK, music: { mainMenu: ['music/menu.ogg'] }, sfx: { confirm: 'sfx/ok.wav' } },
      (path) => path,
    );
    await engine.unlock();
    await engine.preview('sfx/ok.wav');
    expect(engine.getDiagnostics().previewPath).toBe('sfx/ok.wav');
    engine.stopPreview();
    expect(engine.getDiagnostics().previewPath).toBeNull();
    expect(engine.getDiagnostics().activeMusicTrack).toBe('music/menu.ogg');
    expect(media[0]?.paused).toBe(false);
  });
});
