import { analyzeBuffer, fingerprintAudio, isUsableAnalysis } from './analysis';
import type { AnalysisCache, AudioAnalysis } from './analysis';
import { AUDIO_EVENTS, DEFAULT_PACK, validateManifest } from './manifest';
import type { AudioEvent, MusicContext, PackManifest } from './manifest';
import {
  audioPreferencesSchema,
  DEFAULT_AUDIO_PREFERENCES,
  equalPowerCrossfade,
  musicGain,
} from './preferences';
import type { AudioPreferences } from './preferences';
import { RateLimiter } from './rate-limiter';
import { synthesize } from './synth';

export type AssetResolver = (relativePath: string) => string;
export interface AudioEngineOptions {
  createContext?: () => AudioContext;
  createMusicElement?: () => HTMLAudioElement;
  fetch?: typeof globalThis.fetch;
  now?: () => number;
  onError?: (message: string) => void;
  onEvent?: (event: AudioEvent) => void;
  onPreviewChange?: (relativePath: string | null) => void;
}

export interface AudioDiagnostics {
  unlocked: boolean;
  contextState: AudioContextState | 'uninitialized';
  decodedSfx: number;
  loadedSfx: number;
  lastPlayed: AudioEvent | null;
  playedEvents: Partial<Record<AudioEvent, number>>;
  musicContext: MusicContext;
  activeMusicTrack: string | null;
  previewPath: string | null;
  warnings: string[];
}

interface DecodedSound {
  buffer: AudioBuffer;
  analysis: AudioAnalysis;
}
interface MusicDeck {
  audio: HTMLAudioElement;
  source: MediaElementAudioSourceNode;
  gain: GainNode;
  path: string;
  context: MusicContext;
  generation: number;
  started: boolean;
  advancing: boolean;
}

export class AudioEngine {
  readonly #options: AudioEngineOptions;
  readonly #cursorLimiter = new RateLimiter(65);
  readonly #soundTimes = new Map<string, number>();
  readonly #sounds = new Map<string, DecodedSound>();
  readonly #defaults = new Map<AudioEvent, AudioBuffer>();
  readonly #sources = new Set<AudioBufferSourceNode>();
  readonly #decks = new Set<MusicDeck>();
  readonly #timeouts = new Set<ReturnType<typeof setTimeout>>();
  readonly #playedEvents: Partial<Record<AudioEvent, number>> = {};
  #context: AudioContext | undefined;
  #master: GainNode | undefined;
  #sfxBus: GainNode | undefined;
  #musicBus: GainNode | undefined;
  #manifest: PackManifest = DEFAULT_PACK;
  #resolver: AssetResolver = () => '';
  #analysis: AnalysisCache = {};
  #preferences: AudioPreferences = { ...DEFAULT_AUDIO_PREFERENCES, mutedEvents: [] };
  #unlocked = false;
  #focused = true;
  #destroyed = false;
  #loadGeneration = 0;
  #musicGeneration = 0;
  #musicContext: MusicContext = 'mainMenu';
  #activeDeck: MusicDeck | undefined;
  #preparedDeck: MusicDeck | undefined;
  #previewSource: AudioBufferSourceNode | undefined;
  #previewDeck: MusicDeck | undefined;
  #previewPath: string | null = null;
  #previewGeneration = 0;
  #lastPlayed: AudioEvent | null = null;
  #warnings: string[] = [];
  #duckUntil = 0;
  #tick: ReturnType<typeof setInterval> | undefined;

  constructor(options: AudioEngineOptions = {}) {
    this.#options = options;
  }

  #now(): number {
    return this.#options.now?.() ?? performance.now();
  }

  #warn(message: string): void {
    this.#warnings.push(message);
    if (this.#warnings.length > 30) this.#warnings.shift();
    this.#options.onError?.(message);
  }

  #ensureContext(): AudioContext {
    if (this.#destroyed) throw new Error('The audio engine has been closed.');
    if (this.#context) return this.#context;
    const context =
      this.#options.createContext?.() ?? new AudioContext({ latencyHint: 'interactive' });
    this.#context = context;
    this.#master = context.createGain();
    this.#sfxBus = context.createGain();
    this.#musicBus = context.createGain();
    this.#sfxBus.connect(this.#master);
    this.#musicBus.connect(this.#master);
    this.#master.connect(context.destination);
    for (const event of AUDIO_EVENTS) {
      if (event !== 'pageTurn') this.#defaults.set(event, synthesize(context, event));
    }
    this.#applyGains();
    return context;
  }

  #setGain(node: GainNode | undefined, value: number, timeConstant = 0.018): void {
    if (!node || !this.#context) return;
    node.gain.cancelScheduledValues(this.#context.currentTime);
    node.gain.setTargetAtTime(value, this.#context.currentTime, timeConstant);
  }

  #applyGains(): void {
    this.#setGain(this.#master, this.#preferences.masterMuted ? 0 : this.#preferences.masterVolume);
    this.#setGain(this.#sfxBus, this.#preferences.sfxMuted ? 0 : this.#preferences.sfxVolume);
    this.#setGain(
      this.#musicBus,
      musicGain(this.#preferences, this.#musicContext, this.#now() < this.#duckUntil),
    );
  }

  async loadPack(
    manifest: PackManifest,
    resolver: AssetResolver,
    cache: AnalysisCache = {},
    onAnalysis?: (cache: AnalysisCache) => void | Promise<void>,
  ): Promise<void> {
    const parsed = validateManifest(manifest);
    const generation = ++this.#loadGeneration;
    this.#warnings = [];
    const context = this.#ensureContext();
    const loaded = new Map<string, DecodedSound>();
    const analysis: AnalysisCache = { ...cache };
    const paths = new Set([
      ...Object.values(parsed.sfx).filter((path): path is string => Boolean(path)),
      ...(parsed.files ?? []).filter((file) => file.kind === 'sfx').map((file) => file.path),
    ]);
    let changed = false;
    await Promise.all(
      Array.from(paths, async (path) => {
        try {
          const response = await (this.#options.fetch ?? globalThis.fetch)(resolver(path));
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const bytes = await response.arrayBuffer();
          if (bytes.byteLength > 32 * 1024 * 1024)
            throw new Error(
              'SFX files must be smaller than 32 MiB; use a streamed music context for long tracks.',
            );
          const fingerprint = await fingerprintAudio(bytes);
          const buffer = await context.decodeAudioData(bytes);
          const existing = cache[path];
          let result: AudioAnalysis;
          if (isUsableAnalysis(existing, fingerprint, buffer.duration)) result = existing;
          else {
            result = { ...analyzeBuffer(buffer), fingerprint };
            analysis[path] = result;
            changed = true;
          }
          loaded.set(path, { buffer, analysis: result });
        } catch (error: unknown) {
          if (generation === this.#loadGeneration)
            this.#warn(
              `Cannot decode ${path}: ${error instanceof Error ? error.message : String(error)}. Its event uses the procedural fallback.`,
            );
        }
      }),
    );
    if (generation !== this.#loadGeneration || this.#destroyed) return;
    this.stopPreview();
    this.#sounds.clear();
    for (const [path, sound] of loaded) this.#sounds.set(path, sound);
    this.#manifest = parsed;
    this.#resolver = resolver;
    this.#analysis = analysis;
    this.#soundTimes.clear();
    this.#switchMusic(this.#musicContext);
    if (changed && onAnalysis) {
      try {
        await onAnalysis(structuredClone(analysis));
      } catch (error: unknown) {
        this.#warn(
          `Cannot cache audio analysis: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }

  async unlock(): Promise<void> {
    const context = this.#ensureContext();
    this.#unlocked = true;
    try {
      if (context.state === 'suspended') await context.resume();
      if (this.#activeDeck) this.#startDeck(this.#activeDeck, 0.12);
    } catch (error: unknown) {
      this.#unlocked = false;
      this.#warn(
        `Audio could not start: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  setPreferences(preferences: Partial<AudioPreferences>): void {
    const previous = this.#preferences;
    this.#preferences = audioPreferencesSchema.parse({ ...previous, ...preferences });
    this.#applyGains();
    if (previous.pauseOnBlur !== this.#preferences.pauseOnBlur) this.setFocused(this.#focused);
  }

  setContext(context: MusicContext): void {
    if (this.#musicContext === context) return;
    this.#musicContext = context;
    this.#applyGains();
    // Shared main-menu music should continue across menu screens instead of restarting.
    const current = this.#activeDeck;
    if (current && this.#playlist(context).includes(current.path)) {
      current.context = context;
      if (this.#preparedDeck) this.#disposeDeck(this.#preparedDeck);
      this.#preparedDeck = undefined;
      this.#prepareNext(current);
      return;
    }
    this.#switchMusic(context);
  }

  setFocused(focused: boolean): void {
    this.#focused = focused;
    for (const deck of this.#decks) {
      if (!focused && this.#preferences.pauseOnBlur) deck.audio.pause();
      else if (deck.started && this.#unlocked) void deck.audio.play().catch(() => undefined);
    }
  }

  play(event: AudioEvent, options?: { pageTurnSound?: boolean }): boolean {
    if (
      !this.#unlocked ||
      this.#destroyed ||
      this.#preferences.masterMuted ||
      this.#preferences.sfxMuted ||
      this.#preferences.mutedEvents.includes(event)
    )
      return false;
    const now = this.#now();
    if ((event === 'cursorMove' || event === 'tabSwitch') && !this.#cursorLimiter.allow(now))
      return false;
    let path = this.#manifest.sfx[event];
    let level = 1;
    let fallbackEvent = event;
    if (event === 'pageTurn' && !path) {
      if (!(options?.pageTurnSound ?? this.#preferences.pageTurnSound)) return false;
      path = this.#manifest.sfx.cursorMove;
      fallbackEvent = 'cursorMove';
      level = 0.15;
    }
    const key = path ?? `synth:${fallbackEvent}`;
    const last = this.#soundTimes.get(key);
    if (last !== undefined && now - last < 25) return false;
    this.#soundTimes.set(key, now);
    const sound = path ? this.#sounds.get(path) : undefined;
    const buffer = sound?.buffer ?? this.#defaults.get(fallbackEvent);
    if (!buffer) return false;
    const offset = sound?.analysis.offsetSeconds ?? 0;
    if (offset >= buffer.duration) return false;
    this.#playBuffer(buffer, offset, (sound?.analysis.gain ?? 1) * level);
    this.#lastPlayed = event;
    this.#playedEvents[event] = (this.#playedEvents[event] ?? 0) + 1;
    this.#options.onEvent?.(event);
    return true;
  }

  #playBuffer(buffer: AudioBuffer, offset: number, gain: number): AudioBufferSourceNode {
    const context = this.#ensureContext();
    const source = context.createBufferSource();
    const level = context.createGain();
    source.buffer = buffer;
    source.playbackRate.value = this.#preferences.pitchVariation ? 0.98 + Math.random() * 0.04 : 1;
    level.gain.value = gain;
    source.connect(level);
    level.connect(this.#sfxBus!);
    this.#sources.add(source);
    source.onended = () => {
      this.#sources.delete(source);
      source.disconnect();
      level.disconnect();
    };
    source.start(context.currentTime, offset);
    this.#duckUntil = Math.max(
      this.#duckUntil,
      this.#now() + (buffer.duration - offset) * 1000 + 80,
    );
    this.#applyGains();
    this.#startTick();
    return source;
  }

  async preview(path: string, kind: 'sfx' | 'music' = 'sfx'): Promise<void> {
    this.stopPreview();
    const generation = ++this.#previewGeneration;
    await this.unlock();
    if (generation !== this.#previewGeneration || this.#destroyed) return;
    const sound = this.#sounds.get(path);
    if (sound) {
      const source = this.#playBuffer(
        sound.buffer,
        sound.analysis.offsetSeconds,
        sound.analysis.gain,
      );
      this.#previewSource = source;
      source.addEventListener('ended', () => {
        if (this.#previewSource === source) this.stopPreview();
      });
    } else if (kind === 'music') {
      const deck = this.#createDeck(path, this.#musicContext);
      this.#previewDeck = deck;
      deck.audio.addEventListener('ended', () => {
        if (this.#previewDeck === deck) this.stopPreview();
      });
      this.#startDeck(deck, 0.04);
    } else {
      const response = await (this.#options.fetch ?? globalThis.fetch)(this.#resolver(path));
      if (!response.ok) throw new Error(`Cannot preview ${path}: HTTP ${response.status}.`);
      const buffer = await this.#ensureContext().decodeAudioData(await response.arrayBuffer());
      if (generation !== this.#previewGeneration || this.#destroyed) return;
      const analysis = analyzeBuffer(buffer);
      const source = this.#playBuffer(buffer, analysis.offsetSeconds, analysis.gain);
      this.#previewSource = source;
      source.addEventListener('ended', () => {
        if (this.#previewSource === source) this.stopPreview();
      });
    }
    this.#previewPath = path;
    this.#options.onPreviewChange?.(path);
  }

  stopPreview(): void {
    this.#previewGeneration += 1;
    try {
      this.#previewSource?.stop();
    } catch {
      /* Already completed. */
    }
    this.#previewSource = undefined;
    if (this.#previewDeck) this.#disposeDeck(this.#previewDeck);
    this.#previewDeck = undefined;
    if (this.#previewPath !== null) this.#options.onPreviewChange?.(null);
    this.#previewPath = null;
  }

  #playlist(context: MusicContext): string[] {
    const requested = this.#manifest.music[context];
    return requested?.length ? requested : (this.#manifest.music.mainMenu ?? []);
  }

  #nextTrack(context: MusicContext, current?: string): string | undefined {
    const playlist = this.#playlist(context);
    if (!playlist.length) return undefined;
    const shuffle =
      this.#manifest.shuffle?.[context] ??
      (!this.#manifest.music[context]?.length ? this.#manifest.shuffle?.mainMenu : false);
    if (shuffle && playlist.length > 1) {
      const candidates = playlist.filter((path) => path !== current);
      return candidates[Math.floor(Math.random() * candidates.length)];
    }
    return playlist[(current ? playlist.indexOf(current) + 1 : 0) % playlist.length];
  }

  #switchMusic(context: MusicContext): void {
    this.#musicGeneration += 1;
    if (this.#preparedDeck) this.#disposeDeck(this.#preparedDeck);
    this.#preparedDeck = undefined;
    const old = this.#activeDeck;
    this.#activeDeck = undefined;
    if (old) this.#fadeOut(old, this.#preferences.crossfadeMs / 1000);
    const path = this.#nextTrack(context);
    if (!path) return;
    const deck = this.#createDeck(path, context);
    this.#activeDeck = deck;
    this.#startDeck(deck, this.#preferences.crossfadeMs / 1000);
    this.#prepareNext(deck);
  }

  #createDeck(path: string, context: MusicContext): MusicDeck {
    const audioContext = this.#ensureContext();
    const audio = this.#options.createMusicElement?.() ?? new Audio();
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audio.src = this.#resolver(path);
    audio.loop = false;
    const gain = audioContext.createGain();
    gain.gain.value = 0;
    const source = audioContext.createMediaElementSource(audio);
    source.connect(gain);
    gain.connect(this.#musicBus!);
    const deck: MusicDeck = {
      audio,
      source,
      gain,
      path,
      context,
      generation: this.#musicGeneration,
      started: false,
      advancing: false,
    };
    this.#decks.add(deck);
    audio.addEventListener('error', () =>
      this.#warn(`Cannot stream ${path}. Check its codec and file availability.`),
    );
    audio.addEventListener('ended', () => this.#advance(deck));
    const start = this.#manifest.loopPoints?.[path]?.start ?? 0;
    if (start > 0)
      audio.addEventListener(
        'loadedmetadata',
        () => {
          if (start < audio.duration) audio.currentTime = start;
        },
        { once: true },
      );
    audio.load();
    return deck;
  }

  #ramp(deck: MusicDeck, target: 0 | 1, seconds: number): void {
    const context = this.#context!;
    const parameter = deck.gain.gain;
    const start = parameter.value;
    parameter.cancelScheduledValues(context.currentTime);
    if (seconds <= 0) {
      parameter.setValueAtTime(target, context.currentTime);
      return;
    }
    const curve = Float32Array.from({ length: 32 }, (_, index) => {
      const weights = equalPowerCrossfade(index / 31);
      return target === 1 ? start + (1 - start) * weights.incoming : start * weights.outgoing;
    });
    parameter.setValueCurveAtTime(curve, context.currentTime, Math.max(0.01, seconds));
  }

  #startDeck(deck: MusicDeck, seconds: number): void {
    if (!this.#unlocked || (!this.#focused && this.#preferences.pauseOnBlur) || deck.started)
      return;
    deck.started = true;
    void deck.audio
      .play()
      .then(() => {
        if (this.#destroyed || !this.#decks.has(deck)) return;
        this.#ramp(deck, 1, seconds);
      })
      .catch((error: unknown) => {
        deck.started = false;
        this.#warn(
          `Cannot start ${deck.path}: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
    this.#startTick();
  }

  #fadeOut(deck: MusicDeck, seconds: number): void {
    this.#ramp(deck, 0, seconds);
    const timer = setTimeout(
      () => {
        this.#timeouts.delete(timer);
        this.#disposeDeck(deck);
      },
      seconds * 1000 + 60,
    );
    this.#timeouts.add(timer);
  }

  #prepareNext(current: MusicDeck): void {
    const path = this.#nextTrack(current.context, current.path);
    if (path) this.#preparedDeck = this.#createDeck(path, current.context);
  }

  #advance(deck: MusicDeck): void {
    if (deck !== this.#activeDeck || deck.advancing || deck.generation !== this.#musicGeneration)
      return;
    deck.advancing = true;
    const next = this.#preparedDeck;
    this.#preparedDeck = undefined;
    if (!next) return;
    this.#activeDeck = next;
    this.#fadeOut(deck, 0.35);
    this.#startDeck(next, 0.35);
    this.#prepareNext(next);
  }

  #startTick(): void {
    if (this.#tick) return;
    this.#tick = setInterval(() => {
      this.#applyGains();
      const deck = this.#activeDeck;
      if (deck?.started && !deck.audio.paused) {
        const end = this.#manifest.loopPoints?.[deck.path]?.end ?? deck.audio.duration;
        if (Number.isFinite(end) && end > 0.5 && deck.audio.currentTime >= end - 0.4)
          this.#advance(deck);
      }
      if (!deck && this.#sources.size === 0 && this.#now() >= this.#duckUntil) {
        if (this.#tick) clearInterval(this.#tick);
        this.#tick = undefined;
      }
    }, 100);
  }

  #disposeDeck(deck: MusicDeck): void {
    if (!this.#decks.delete(deck)) return;
    deck.audio.pause();
    deck.audio.removeAttribute('src');
    deck.audio.load();
    deck.source.disconnect();
    deck.gain.disconnect();
  }

  getDiagnostics(): AudioDiagnostics {
    return {
      unlocked: this.#unlocked,
      contextState: this.#context?.state ?? 'uninitialized',
      decodedSfx: this.#sounds.size,
      loadedSfx: this.#sounds.size,
      lastPlayed: this.#lastPlayed,
      playedEvents: { ...this.#playedEvents },
      musicContext: this.#musicContext,
      activeMusicTrack: this.#activeDeck?.path ?? null,
      previewPath: this.#previewPath,
      warnings: [...this.#warnings],
    };
  }

  getAnalysisCache(): AnalysisCache {
    return structuredClone(this.#analysis);
  }

  destroy(): void {
    this.#destroyed = true;
    this.#loadGeneration += 1;
    this.stopPreview();
    for (const source of this.#sources) {
      try {
        source.stop();
      } catch {
        /* Already ended. */
      }
    }
    for (const deck of this.#decks) this.#disposeDeck(deck);
    for (const timer of this.#timeouts) clearTimeout(timer);
    if (this.#tick) clearInterval(this.#tick);
    this.#tick = undefined;
    void this.#context?.close().catch(() => undefined);
  }
}
