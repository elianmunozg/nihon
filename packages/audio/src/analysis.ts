export interface AudioAnalysis {
  version: 1;
  rms: number;
  peak: number;
  gain: number;
  offsetSeconds: number;
  duration: number;
  fingerprint?: string;
}

export type AnalysisCache = Record<string, AudioAnalysis>;

/** Analyze decoded PCM once; the original file and AudioBuffer stay unchanged. */
export function analyzeSamples(
  channels: readonly Float32Array[],
  sampleRate: number,
): AudioAnalysis {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0)
    throw new Error('A positive sample rate is required.');
  const frames = Math.max(0, ...channels.map((channel) => channel.length));
  let firstActive = frames;
  let peak = 0;
  for (const channel of channels) {
    for (let index = 0; index < channel.length; index += 1) {
      const amplitude = Math.abs(channel[index] ?? 0);
      if (amplitude > peak) peak = amplitude;
      if (amplitude > 0.001 && index < firstActive) firstActive = index;
    }
  }
  let energy = 0;
  let count = 0;
  for (const channel of channels) {
    for (let index = firstActive; index < channel.length; index += 1) {
      const sample = channel[index] ?? 0;
      energy += sample * sample;
      count += 1;
    }
  }
  const rms = count ? Math.sqrt(energy / count) : 0;
  const normalization = rms > 0.00001 ? Math.min(4, Math.max(0.25, 0.16 / rms)) : 1;
  const gain = peak > 0 ? Math.min(normalization, 0.85 / peak) : 1;
  return {
    version: 1,
    rms,
    peak,
    gain,
    offsetSeconds:
      firstActive === frames ? frames / sampleRate : Math.max(0, firstActive / sampleRate - 0.005),
    duration: frames / sampleRate,
  };
}

export function analyzeBuffer(buffer: AudioBuffer): AudioAnalysis {
  return analyzeSamples(
    Array.from({ length: buffer.numberOfChannels }, (_, channel) => buffer.getChannelData(channel)),
    buffer.sampleRate,
  );
}

export async function fingerprintAudio(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function isUsableAnalysis(
  value: AudioAnalysis | undefined,
  fingerprint: string,
  duration: number,
): value is AudioAnalysis {
  return (
    value?.version === 1 &&
    value.fingerprint === fingerprint &&
    Number.isFinite(value.gain) &&
    value.gain > 0 &&
    value.gain <= 4 &&
    Number.isFinite(value.offsetSeconds) &&
    value.offsetSeconds >= 0 &&
    value.offsetSeconds <= duration &&
    Math.abs(value.duration - duration) < 0.001
  );
}
