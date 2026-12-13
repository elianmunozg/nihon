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
  const page = computeReaderLayout({
    viewport,
    pages: Array.from({ length: columns }, () => size),
    style: columns > 1 ? 'double' : 'single',
    direction: 'ltr',
    fit,
    zoom,
    pan: { x: 0, y: 0 },
    gap: 0,
  }).pages[0]!;
  return { width: page.width, height: page.height };
}

export interface Point {
  x: number;
  y: number;
}
export interface ReaderPageRect extends PageSize, Point {
  index: number;
  scale: number;
}
export interface ReaderLayout {
  pages: ReaderPageRect[];
  unit: PageSize & Point;
  content: PageSize;
  scale: number;
  pan: Point;
  maxPan: Point;
}
export interface ReaderLayoutInput {
  viewport: PageSize;
  pages: readonly (PageSize | undefined)[];
  style: ReadingStyle;
  direction: ReadingDirection;
  fit: ImageFit;
  zoom: number;
  pan: Point;
  gap: number;
  currentPage?: number;
}
const positive = (value: number | undefined, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback;
const offset = (value: number, maximum: number) =>
  Math.max(0, Math.min(maximum, Number.isFinite(value) ? value : 0));

/** All page geometry comes from this function. Pan is a positive content offset, never a DOM scroll position. */
export function computeReaderLayout(input: ReaderLayoutInput): ReaderLayout {
  const viewport = {
    width: positive(input.viewport.width, 1),
    height: positive(input.viewport.height, 1),
  };
  const sources = input.pages.map((page) => ({
    width: positive(page?.width, 800),
    height: positive(page?.height, 1200),
  }));
  const zoom = positive(input.zoom, 1),
    gap = Math.max(0, Number.isFinite(input.gap) ? input.gap : 0);
  const fitScale = (unit: PageSize) =>
    (input.fit === 'width'
      ? viewport.width / unit.width
      : input.fit === 'height'
        ? viewport.height / unit.height
        : input.fit === 'screen'
          ? Math.min(viewport.width / unit.width, viewport.height / unit.height)
          : 1) * zoom;
  if (input.style === 'strip') {
    let height = 0;
    const pages = sources.map((source, index) => {
      const scale = fitScale(source),
        width = source.width * scale;
      const result = { index, x: 0, y: height, width, height: source.height * scale, scale };
      height += result.height + gap;
      return result;
    });
    const content = {
      width: pages.reduce((width, page) => Math.max(width, page.width), viewport.width),
      height: Math.max(0, height - (pages.length ? gap : 0)),
    };
    for (const page of pages) page.x = (content.width - page.width) / 2;
    return {
      pages,
      unit: { x: 0, y: 0, ...content },
      content,
      scale: pages[0]?.scale ?? 1,
      pan: { x: 0, y: 0 },
      maxPan: {
        x: Math.max(0, content.width - viewport.width),
        y: Math.max(0, content.height - viewport.height),
      },
    };
  }
  const groups = pairPages(sources, input.style, input.direction);
  const indices = groups.find((group) => group.includes(input.currentPage ?? 0)) ?? groups[0] ?? [];
  if (!indices.length)
    return {
      pages: [],
      unit: { x: 0, y: 0, width: 0, height: 0 },
      content: viewport,
      scale: 1,
      pan: { x: 0, y: 0 },
      maxPan: { x: 0, y: 0 },
    };
  const height = Math.max(...indices.map((index) => sources[index]!.height));
  // Fitted spreads normalize paired heights. Original retains each page's native pixels.
  const normalized = indices.map((index) => ({
    index,
    width:
      input.fit === 'original'
        ? sources[index]!.width
        : (sources[index]!.width * height) / sources[index]!.height,
    height: input.fit === 'original' ? sources[index]!.height : height,
  }));
  const width = normalized.reduce((sum, page) => sum + page.width, gap * (indices.length - 1));
  const scale = fitScale({ width, height });
  const unitSize = { width: width * scale, height: height * scale };
  const maxPan = {
    x: Math.max(0, unitSize.width - viewport.width),
    y: Math.max(0, unitSize.height - viewport.height),
  };
  const pan = { x: offset(input.pan.x, maxPan.x), y: offset(input.pan.y, maxPan.y) };
  const unit = {
    x: Math.max(0, (viewport.width - unitSize.width) / 2) - pan.x,
    y: Math.max(0, (viewport.height - unitSize.height) / 2) - pan.y,
    ...unitSize,
  };
  let x = unit.x;
  const pages = normalized.map((page) => {
    const result = {
      index: page.index,
      x,
      y: unit.y + (unit.height - page.height * scale) / 2,
      width: page.width * scale,
      height: page.height * scale,
      scale: (page.height / sources[page.index]!.height) * scale,
    };
    x += result.width + gap * scale;
    return result;
  });
  return {
    pages,
    unit,
    scale,
    pan,
    maxPan,
    content: {
      width: Math.max(viewport.width, unit.width),
      height: Math.max(viewport.height, unit.height),
    },
  };
}
export function stripLayout(
  sizes: readonly (PageSize | undefined)[],
  viewport: PageSize,
  fit: ImageFit,
  zoom: number,
  gap: number,
) {
  const result = computeReaderLayout({
    viewport,
    pages: sizes,
    fit,
    zoom,
    gap,
    style: 'strip',
    direction: 'ltr',
    pan: { x: 0, y: 0 },
  });
  return {
    pages: result.pages.map((page) => ({ ...page, top: page.y })),
    height: result.content.height,
  };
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
