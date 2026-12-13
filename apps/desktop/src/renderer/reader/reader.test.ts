import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  displaySize,
  pairPages,
  preloadIndices,
  stripLayout,
  visibleStripRange,
  stripCurrentPage,
} from './model';
import { PageCache, PageScheduler } from './pages';
import type { DecodedPage } from './pages';
import {
  parseReaderPreferences,
  useReaderSettings,
  DEFAULT_READER,
  DEFAULT_FITS,
} from './preferences';
const portrait = { width: 400, height: 600 },
  wide = { width: 900, height: 400 };
afterEach(() => {
  localStorage.clear();
  useReaderSettings.setState({ global: DEFAULT_READER, manga: {} });
});
describe('reader layout', () => {
  it('reaches a short final strip page even when the previous page shares the viewport', () => {
    const layout = {
      height: 900,
      pages: [
        { top: 0, height: 700 },
        { top: 716, height: 184 },
      ],
    };
    expect(stripCurrentPage(layout, 300, 600)).toBe(1);
    expect(stripCurrentPage(layout, 0, 600)).toBe(0);
  });
  it.each(['ltr', 'rtl'] as const)(
    'pairs both double styles around landscape pages in %s',
    (direction) => {
      const sizes = [portrait, portrait, portrait, wide, portrait, portrait, portrait];
      const mirror = (groups: number[][]) =>
        groups.map((group) => (direction === 'rtl' ? [...group].reverse() : group));
      expect(pairPages(sizes, 'double', direction)).toEqual(
        mirror([[0, 1], [2], [3], [4, 5], [6]]),
      );
      expect(pairPages(sizes, 'plus', direction)).toEqual(mirror([[0], [1, 2], [3], [4, 5], [6]]));
      expect(pairPages([wide, portrait, portrait], 'plus', direction)).toEqual(
        mirror([[0], [1, 2]]),
      );
      for (const style of ['single', 'strip'] as const)
        expect(pairPages(sizes, style, direction)).toEqual(sizes.map((_, index) => [index]));
    },
  );
  it('keeps tall webtoon geometry and finds buffered visible pages after resize', () => {
    const layout = stripLayout(
      [portrait, { width: 400, height: 10000 }, wide],
      { width: 800, height: 600 },
      'width',
      1,
      16,
    );
    expect(layout.pages[1]?.height).toBe(20000);
    expect(visibleStripRange(layout.pages, 2000, 600, 0)).toEqual({ first: 1, last: 2 });
    expect(displaySize(portrait, { width: 800, height: 600 }, 'height', 1)).toEqual({
      width: 400,
      height: 600,
    });
    expect(displaySize(wide, { width: 800, height: 600 }, 'original', 2)).toEqual({
      width: 1800,
      height: 800,
    });
    expect(displaySize(wide, { width: 800, height: 600 }, 'screen', 1).width).toBe(800);
  });
  it.each([1, 2])(
    'fits against the entire viewport with %i columns and preserves zoom',
    (columns) => {
      const viewport = { width: 2560, height: 1440 };
      expect(displaySize(portrait, viewport, 'width', 1, columns).width * columns).toBe(2560);
      expect(displaySize(portrait, viewport, 'height', 1, columns).height).toBe(1440);
      const screen = displaySize(portrait, viewport, 'screen', 1, columns);
      expect(screen.width * columns).toBeLessThanOrEqual(viewport.width);
      expect(screen.height).toBeLessThanOrEqual(viewport.height);
      expect(displaySize(portrait, viewport, 'screen', 2, columns)).toEqual({
        width: screen.width * 2,
        height: screen.height * 2,
      });
    },
  );
  it('preloads current pages first, bounded neighbors and no nonexistent indices', () => {
    expect(preloadIndices(6, [2, 3], 3)).toEqual([2, 3, 4, 5, 1]);
    expect(preloadIndices(0, [], 3)).toEqual([]);
  });
  it('validates preferences and persists a separate per-manga copy', async () => {
    expect(parseReaderPreferences({ preload: 999, gap: -1, fit: 'invented' })).toMatchObject({
      preload: 12,
      gap: 0,
      fitByStyle: DEFAULT_FITS,
    });
    useReaderSettings.getState().update(1, { style: 'plus', direction: 'rtl' });
    useReaderSettings.getState().override(1, true);
    useReaderSettings.getState().update(1, { fitByStyle: { ...DEFAULT_FITS, plus: 'width' } });
    expect(useReaderSettings.getState().global.fitByStyle.plus).toBe('screen');
    expect(useReaderSettings.getState().manga[1]?.fitByStyle.plus).toBe('width');
    const saved = localStorage.getItem('nihon-reader-preferences-v1')!;
    useReaderSettings.setState({ global: DEFAULT_READER, manga: {} });
    // The persisted record survives a real storage rehydrate.
    localStorage.setItem('nihon-reader-preferences-v1', saved);
    await useReaderSettings.persist.rehydrate();
    expect(useReaderSettings.getState().global.style).toBe('plus');
    expect(useReaderSettings.getState().global.direction).toBe('rtl');
    expect(useReaderSettings.getState().manga[1]?.fitByStyle.plus).toBe('width');
  });
});
const decoded = (bytes = 4): DecodedPage => ({
  width: 1,
  height: 1,
  source: {} as CanvasImageSource,
  bytes,
  close: vi.fn(),
});
describe('bounded page scheduling', () => {
  it('evicts unpinned least-recent pages and releases native bitmaps', () => {
    const cache = new PageCache(8),
      first = decoded(),
      second = decoded(),
      third = decoded();
    cache.set('a', first);
    cache.set('b', second);
    cache.get('a');
    cache.set('c', third, new Set(['a']));
    expect(second.close).toHaveBeenCalledOnce();
    expect(cache.has('a')).toBe(true);
    expect(cache.bytes).toBe(8);
    cache.clear();
    expect(first.close).toHaveBeenCalledOnce();
  });
  it('aborts obsolete work on jumps, retries failures and never caches an aborted decode', async () => {
    let aborted: AbortSignal | undefined;
    let resolveOld: ((page: DecodedPage) => void) | undefined;
    const load = vi
      .fn<(url: string, signal: AbortSignal) => Promise<DecodedPage>>()
      .mockImplementationOnce((_url, signal) => {
        aborted = signal;
        return new Promise((resolve) => {
          resolveOld = resolve;
        });
      })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue(decoded());
    const scheduler = new PageScheduler(vi.fn(), load);
    scheduler.update([{ key: 'old', url: 'old' }]);
    scheduler.update([{ key: 'new', url: 'new', visible: true }]);
    expect(aborted?.aborted).toBe(true);
    await vi.waitFor(() => expect(scheduler.errors.get('new')).toBe('offline'));
    const old = decoded();
    resolveOld!(old);
    await vi.waitFor(() => expect(old.close).toHaveBeenCalledOnce());
    scheduler.retry('new');
    await vi.waitFor(() => expect(scheduler.cache.has('new')).toBe(true));
    expect(scheduler.cache.has('old')).toBe(false);
    scheduler.dispose();
  });
  it('does not endlessly refetch preloads that exceed the memory budget', async () => {
    const load = vi.fn().mockImplementation(async () => decoded(8));
    const scheduler = new PageScheduler(vi.fn(), load, 8);
    scheduler.update([
      { key: 'visible', url: 'v', visible: true },
      { key: 'ahead', url: 'a' },
    ]);
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(load).toHaveBeenCalledTimes(2);
    expect(scheduler.cache.has('visible')).toBe(true);
    scheduler.dispose();
  });
});
