export interface VirtualRange {
  start: number;
  end: number;
  top: number;
  total: number;
}

export function rowOffsets(heights: readonly number[]): number[] {
  const offsets = [0];
  for (const height of heights) offsets.push((offsets.at(-1) ?? 0) + Math.max(1, height));
  return offsets;
}

/** Paging must focus a visible row rather than the preceding overscan rows. */
export function firstVisibleRow(offsets: readonly number[], top: number): number {
  let index = 0;
  while (index + 1 < offsets.length - 1 && (offsets[index + 1] ?? 0) <= top) index += 1;
  return index;
}

export function virtualRange(
  offsets: readonly number[],
  scrollTop: number,
  viewport: number,
  overscan = 360,
): VirtualRange {
  const count = Math.max(0, offsets.length - 1);
  const total = offsets[count] ?? 0;
  if (!count) return { start: 0, end: 0, top: 0, total: 0 };
  const top = Math.min(Math.max(0, scrollTop), Math.max(0, total - viewport));
  const before = Math.max(0, top - overscan);
  const after = top + viewport + overscan;
  let low = 0;
  let high = count;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if ((offsets[middle + 1] ?? total) <= before) low = middle + 1;
    else high = middle;
  }
  const start = Math.min(low, count - 1);
  let end = start + 1;
  while (end < count && (offsets[end] ?? total) < after) end += 1;
  return { start, end, top, total };
}
