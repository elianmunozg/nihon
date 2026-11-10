import { describe, expect, it } from 'vitest';
import { firstVisibleRow, rowOffsets, virtualRange } from './virtual-window';

describe('extension list windowing', () => {
  it('renders a small overscanned window rather than every catalog row', () => {
    const offsets = rowOffsets(Array.from({ length: 3000 }, () => 160));
    const window = virtualRange(offsets, 16_000, 520);
    expect(window.start).toBeLessThan(100);
    expect(window.end).toBeGreaterThan(103);
    expect(window.end - window.start).toBeLessThan(12);
    expect(window.total).toBe(480_000);
  });
  it('keeps results visible when filtering shrinks a previously scrolled list', () => {
    expect(virtualRange(rowOffsets([160, 160]), 80_000, 520)).toMatchObject({
      start: 0,
      end: 2,
      top: 0,
      total: 320,
    });
  });
  it('accounts for language headers and handles an empty catalog', () => {
    expect(rowOffsets([42, 144, 42, 144])).toEqual([0, 42, 186, 228, 372]);
    expect(virtualRange([0], 500, 520)).toEqual({ start: 0, end: 0, top: 0, total: 0 });
  });
  it('focuses a visible row when paging instead of scrolling back into overscan', () => {
    const offsets = rowOffsets(Array.from({ length: 40 }, () => 166));
    const next = virtualRange(offsets, 520, 520);
    expect(next.start).toBe(0);
    expect(firstVisibleRow(offsets, next.top)).toBe(3);
    expect(firstVisibleRow(rowOffsets([44, 144, 44, 144]), 200)).toBe(2);
  });
});
