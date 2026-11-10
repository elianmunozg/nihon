export type ReadingStyle = 'strip' | 'single' | 'double' | 'plus';
export type ReadingDirection = 'ltr' | 'rtl';
export type ImageFit = 'width' | 'height' | 'screen' | 'original';
export interface PageSize {
  width: number;
  height: number;
}
/** Logical indices always advance. RTL mirrors physical placement and left/right navigation. */
export function pairPages(
  sizes: readonly (PageSize | undefined)[],
  style: ReadingStyle,
  direction: ReadingDirection,
): number[][] {
  const groups: number[][] = [];
  let pending: number[] = [];
  const flush = () => {
    if (pending.length) groups.push(direction === 'rtl' ? [...pending].reverse() : pending);
    pending = [];
  };
  sizes.forEach((size, index) => {
    if (
      style === 'single' ||
      style === 'strip' ||
      (style === 'plus' && index === 0) ||
      (size && size.width > size.height)
    ) {
      flush();
      groups.push([index]);
    } else {
      pending.push(index);
      if (pending.length === 2) flush();
    }
  });
  flush();
  return groups;
}
export function displaySize(
  size: PageSize | undefined,
  viewport: PageSize,
  fit: ImageFit,
  zoom: number,
  columns = 1,
): PageSize {
  const source = size ?? { width: 800, height: 1200 };
  const available = {
    width: Math.max(100, (viewport.width - 24) / columns),
    height: Math.max(100, viewport.height - 20),
  };
  const scale =
    fit === 'width'
      ? available.width / source.width
      : fit === 'height'
        ? available.height / source.height
        : fit === 'screen'
          ? Math.min(available.width / source.width, available.height / source.height)
          : 1;
  return {
    width: Math.max(1, source.width * scale * zoom),
    height: Math.max(1, source.height * scale * zoom),
  };
}
export function stripLayout(
  sizes: readonly (PageSize | undefined)[],
  viewport: PageSize,
  fit: ImageFit,
  zoom: number,
  gap: number,
) {
  let top = 0;
  const pages = sizes.map((size) => {
    const display = displaySize(size, viewport, fit, zoom);
    const result = { ...display, top };
    top += display.height + gap;
    return result;
  });
  return { pages, height: Math.max(0, top - gap) };
}
export function visibleStripRange(
  pages: readonly { top: number; height: number }[],
  top: number,
  height: number,
  buffer = 1,
) {
  let first = 0;
  while (first < pages.length - 1 && pages[first]!.top + pages[first]!.height < top) first++;
  let last = first;
  while (last < pages.length - 1 && pages[last]!.top < top + height) last++;
  return { first: Math.max(0, first - buffer), last: Math.min(pages.length - 1, last + buffer) };
}

export function stripCurrentPage(
  layout: { height: number; pages: readonly { top: number; height: number }[] },
  top: number,
  height: number,
): number {
  if (!layout.pages.length) return 0;
  if (top + height >= layout.height - 24) return layout.pages.length - 1;
  const position = top + Math.min(height * 0.25, 180);
  let page = 0;
  while (
    page < layout.pages.length - 1 &&
    layout.pages[page]!.top + layout.pages[page]!.height <= position
  )
    page++;
  return page;
}
export function preloadIndices(count: number, current: readonly number[], ahead: number): number[] {
  if (!count) return [];
  const first = Math.min(...current),
    last = Math.max(...current);
  return [
    ...new Set([...current, ...Array.from({ length: ahead }, (_, i) => last + i + 1), first - 1]),
  ].filter((index) => index >= 0 && index < count);
}
