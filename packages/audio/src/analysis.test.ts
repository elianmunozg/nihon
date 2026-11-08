import { describe, expect, it } from 'vitest';
import { analyzeSamples, isUsableAnalysis } from './analysis';

describe('PCM playback analysis', () => {
  it('finds leading silence without modifying PCM and normalizes the active sound', () => {
    const samples = new Float32Array(2000);
    samples.fill(0.2, 1000);
    const original = samples.slice();
    const result = analyzeSamples([samples], 10_000);
    expect(result.offsetSeconds).toBeCloseTo(0.095);
    expect(result.rms).toBeCloseTo(0.2);
    expect(result.gain).toBeCloseTo(0.8);
    expect(samples).toEqual(original);
  });

  it('brings different input levels to a common RMS and limits transient peaks', () => {
    const quiet = analyzeSamples([new Float32Array(100).fill(0.1)], 48_000);
    const loud = analyzeSamples([new Float32Array(100).fill(0.4)], 48_000);
    expect(quiet.rms * quiet.gain).toBeCloseTo(loud.rms * loud.gain);
    const transient = new Float32Array(1000);
    transient[100] = 1;
    const peak = analyzeSamples([transient], 48_000);
    expect(peak.peak * peak.gain).toBeLessThanOrEqual(0.85);
  });

  it('keeps silent files finite and invalidates cache when content changes', () => {
    const silence = analyzeSamples([new Float32Array(48_000)], 48_000);
    expect(silence.gain).toBe(1);
    expect(silence.offsetSeconds).toBe(1);
    const cached = { ...silence, fingerprint: 'old' };
    expect(isUsableAnalysis(cached, 'old', 1)).toBe(true);
    expect(isUsableAnalysis(cached, 'new', 1)).toBe(false);
    expect(isUsableAnalysis(cached, 'old', 2)).toBe(false);
  });
});
