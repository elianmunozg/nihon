import { describe, expect, it, vi } from 'vitest';
import { FrameBudget, renderWithFallback, selectUpscaleBackend } from './upscaler';
describe('upscaler fallback and responsiveness', () => {
  it('prefers WebGPU, then WebGL, then smoothing', () => {
    expect(selectUpscaleBackend(true, true)).toBe('webgpu');
    expect(selectUpscaleBackend(false, true)).toBe('webgl');
    expect(selectUpscaleBackend(false, false)).toBe('smoothing');
  });
  it('actually recovers from adapter/shader failures without discarding the original path', async () => {
    const renderers = {
      webgpu: vi.fn().mockRejectedValue(new Error('device lost')),
      webgl: vi.fn().mockResolvedValue('shader output'),
      smoothing: vi.fn().mockResolvedValue('smoothed output'),
    };
    expect(await renderWithFallback(renderers)).toEqual({
      value: 'shader output',
      backend: 'webgl',
    });
    expect(renderers.smoothing).not.toHaveBeenCalled();
    renderers.webgl.mockRejectedValue(new Error('context lost'));
    expect(await renderWithFallback(renderers)).toEqual({
      value: 'smoothed output',
      backend: 'smoothing',
    });
    renderers.webgpu.mockClear();
    renderers.webgl.mockClear();
    await renderWithFallback(renderers, false, false);
    expect(renderers.webgpu).not.toHaveBeenCalled();
    expect(renderers.webgl).not.toHaveBeenCalled();
  });
  it('ignores warmup and isolated slow frames but disables sustained stalls', () => {
    const budget = new FrameBudget();
    for (let i = 0; i < 3; i++) expect(budget.sample(100)).toBe(false);
    expect(budget.sample(70)).toBe(false);
    expect(budget.sample(16)).toBe(false);
    for (let i = 0; i < 4; i++) expect(budget.sample(50)).toBe(false);
    expect(budget.sample(50)).toBe(true);
  });
});
