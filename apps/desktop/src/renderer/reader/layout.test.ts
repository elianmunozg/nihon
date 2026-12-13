import { describe, expect, it } from 'vitest';
import { computeReaderLayout } from './model';
import type { ImageFit, ReaderLayoutInput, ReadingDirection, ReadingStyle } from './model';
import {
  DEFAULT_FITS,
  DEFAULT_READER,
  parseReaderPreferences,
  useReaderSettings,
} from './preferences';

const input: ReaderLayoutInput = {
  viewport: { width: 2560, height: 1440 },
  pages: [
    { width: 400, height: 600 },
    { width: 600, height: 900 },
    { width: 1200, height: 600 },
    { width: 200, height: 300 },
  ],
  style: 'double',
  direction: 'ltr',
  fit: 'screen',
  zoom: 1,
  pan: { x: 0, y: 0 },
  gap: 0,
};
describe('pure reader geometry', () => {
  it('fits the entire normalized spread rather than fitting each half independently', () => {
    const result = computeReaderLayout(input);
    expect(result.scale).toBe(1.6);
    expect(result.unit).toEqual({ x: 320, y: 0, width: 1920, height: 1440 });
    expect(result.pages).toEqual([
      { index: 0, x: 320, y: 0, width: 960, height: 1440, scale: expect.closeTo(2.4, 10) },
      { index: 1, x: 1280, y: 0, width: 960, height: 1440, scale: 1.6 },
    ]);
    expect(
      computeReaderLayout({ ...input, direction: 'rtl' }).pages.map((page) => page.index),
    ).toEqual([1, 0]);
  });
  it('honors width, height, original, zoom and clamped pan with exact known bounds', () => {
    const width = computeReaderLayout({ ...input, fit: 'width', pan: { x: -100, y: 1e9 } });
    expect(width.unit).toEqual({ x: 0, y: -480, width: 2560, height: 1920 });
    expect(width.maxPan).toEqual({ x: 0, y: 480 });
    expect(width.pan).toEqual(width.maxPan);
    expect(computeReaderLayout({ ...input, fit: 'height' }).unit).toEqual({
      x: 320,
      y: 0,
      width: 1920,
      height: 1440,
    });
    expect(computeReaderLayout({ ...input, fit: 'original' }).unit).toEqual({
      x: 780,
      y: 270,
      width: 1000,
      height: 900,
    });
    expect(
      computeReaderLayout({ ...input, fit: 'original' }).pages.map(({ width, height, scale }) => ({
        width,
        height,
        scale,
      })),
    ).toEqual([
      { width: 400, height: 600, scale: 1 },
      { width: 600, height: 900, scale: 1 },
    ]);
    const zoomed = computeReaderLayout({ ...input, zoom: 2, pan: { x: 99999, y: 99999 } });
    expect(zoomed.scale).toBe(3.2);
    expect(zoomed.pan).toEqual({ x: 1280, y: 1440 });
    expect(zoomed.unit).toEqual({ x: -1280, y: -1440, width: 3840, height: 2880 });
  });
  it('keeps MangaPlus page one and landscape pages alone, including after a pairing interruption', () => {
    expect(
      computeReaderLayout({ ...input, style: 'plus' }).pages.map((page) => page.index),
    ).toEqual([0]);
    expect(
      computeReaderLayout({ ...input, style: 'plus', currentPage: 1 }).pages.map(
        (page) => page.index,
      ),
    ).toEqual([1]);
    const wide = computeReaderLayout({ ...input, currentPage: 2 });
    expect(wide.pages.map((page) => page.index)).toEqual([2]);
    expect(wide.unit).toEqual({ x: 0, y: 80, width: 2560, height: 1280 });
    expect(
      computeReaderLayout({ ...input, currentPage: 3 }).pages.map((page) => page.index),
    ).toEqual([3]);
  });
  it('preserves differing aspect ratios, scaled gaps and logical RTL placement', () => {
    const result = computeReaderLayout({
      ...input,
      direction: 'rtl',
      gap: 10,
      pages: [
        { width: 300, height: 600 },
        { width: 600, height: 900 },
      ],
    });
    expect(result.pages[0]!.width / result.pages[1]!.width).toBeCloseTo(4 / 3);
    expect(result.pages[0]!.height).toBe(result.pages[1]!.height);
    expect(result.pages[1]!.x - (result.pages[0]!.x + result.pages[0]!.width)).toBeCloseTo(
      10 * result.scale,
    );
  });
  it('lays out continuous strips without changing gaps with zoom', () => {
    const result = computeReaderLayout({
      ...input,
      viewport: { width: 800, height: 600 },
      style: 'strip',
      fit: 'width',
      zoom: 2,
      gap: 16,
    });
    expect(result.pages.map((page) => page.width)).toEqual([1600, 1600, 1600, 1600]);
    expect(result.pages[1]!.y).toBe(2416);
    expect(result.pages[2]!.y).toBe(4832);
    expect(result.content.height).toBe(8048);
    expect(result.pages[0]!.x).toBe(0);
  });
  const combinations = (['single', 'double', 'plus', 'strip'] as ReadingStyle[]).flatMap((style) =>
    (['ltr', 'rtl'] as ReadingDirection[]).flatMap((direction) =>
      (['width', 'height', 'screen', 'original'] as ImageFit[]).map((fit) => ({
        style,
        direction,
        fit,
      })),
    ),
  );
  it.each(combinations)(
    'keeps finite correct geometry for $style/$direction/$fit at tiny and huge sizes',
    (combination) => {
      for (const viewport of [
        { width: 1, height: 1 },
        { width: 40, height: 2000 },
        { width: 1280, height: 720 },
        { width: 1920, height: 1080 },
        { width: 2560, height: 1440 },
        { width: 32000, height: 18000 },
      ])
        for (const zoom of [0.25, 1, 4]) {
          const result = computeReaderLayout({
            ...input,
            ...combination,
            viewport,
            zoom,
            currentPage: 1,
            pan: { x: 1e9, y: -1e9 },
          });
          expect(result.pan.x).toBeLessThanOrEqual(result.maxPan.x);
          expect(result.pan.y).toBe(0);
          for (const page of result.pages) {
            expect(Object.values(page).every(Number.isFinite)).toBe(true);
            expect(page.width / page.height).toBeCloseTo(
              input.pages[page.index]!.width / input.pages[page.index]!.height,
            );
          }
          if (combination.fit === 'screen' && combination.style !== 'strip' && zoom === 1) {
            expect(result.unit.x).toBeGreaterThanOrEqual(-1e-8);
            expect(result.unit.y).toBeGreaterThanOrEqual(-1e-8);
            expect(result.unit.x + result.unit.width).toBeLessThanOrEqual(viewport.width + 1e-8);
            expect(result.unit.y + result.unit.height).toBeLessThanOrEqual(viewport.height + 1e-8);
            expect(
              Math.min(
                Math.abs(result.unit.width - viewport.width),
                Math.abs(result.unit.height - viewport.height),
              ),
            ).toBeLessThan(1e-8);
          }
        }
    },
  );
  it('handles empty and unknown page sizes and rejects non-finite pan/zoom safely', () => {
    expect(computeReaderLayout({ ...input, pages: [] }).pages).toEqual([]);
    const result = computeReaderLayout({
      ...input,
      pages: [undefined],
      zoom: NaN,
      pan: { x: Infinity, y: NaN },
    });
    expect(result.pages[0]!.width / result.pages[0]!.height).toBeCloseTo(2 / 3);
    expect(result.pan).toEqual({ x: 0, y: 0 });
  });
});

describe('per-style fit migration', () => {
  it('resets a legacy Width selection once, preserves other preferences, then retains per-style choices', async () => {
    useReaderSettings.setState({ global: DEFAULT_READER, manga: {} });
    localStorage.setItem(
      'nihon-reader-preferences-v1',
      JSON.stringify({
        version: 0,
        state: {
          global: { style: 'double', direction: 'rtl', fit: 'width', preload: 7 },
          manga: { '42': { style: 'plus', fit: 'width', gap: 0 } },
        },
      }),
    );
    await useReaderSettings.persist.rehydrate();
    expect(useReaderSettings.getState().global).toMatchObject({
      style: 'double',
      direction: 'rtl',
      preload: 7,
      fitByStyle: DEFAULT_FITS,
    });
    expect(useReaderSettings.getState().manga[42]).toMatchObject({
      style: 'plus',
      gap: 0,
      fitByStyle: DEFAULT_FITS,
    });
    expect(JSON.parse(localStorage.getItem('nihon-reader-preferences-v1')!).version).toBe(1);
    useReaderSettings
      .getState()
      .update(0, { fitByStyle: { ...DEFAULT_FITS, double: 'width', single: 'height' } });
    useReaderSettings.getState().update(42, { fitByStyle: { ...DEFAULT_FITS, plus: 'original' } });
    const saved = localStorage.getItem('nihon-reader-preferences-v1')!;
    useReaderSettings.setState({ global: DEFAULT_READER, manga: {} });
    localStorage.setItem('nihon-reader-preferences-v1', saved);
    await useReaderSettings.persist.rehydrate();
    expect(useReaderSettings.getState().global.fitByStyle).toEqual({
      ...DEFAULT_FITS,
      double: 'width',
      single: 'height',
    });
    expect(useReaderSettings.getState().manga[42]!.fitByStyle.plus).toBe('original');
    expect(parseReaderPreferences({ fitByStyle: { double: 'invalid' } }).fitByStyle).toEqual(
      DEFAULT_FITS,
    );
  });
});
