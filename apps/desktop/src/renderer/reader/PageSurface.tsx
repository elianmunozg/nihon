import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { DecodedPage } from './pages';
import type { PageSize } from './model';
import styles from './reader.module.css';

/** Paint only the viewport's slice, including for extremely tall strips or large zoom. */
export function PageSurface({
  page,
  size,
  viewport,
  index,
}: {
  page: DecodedPage;
  size: PageSize;
  viewport: RefObject<HTMLDivElement | null>;
  index: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const element = box.current,
      target = canvas.current,
      pane = viewport.current;
    if (!element || !target || !pane) return;
    let frame = 0;
    const paint = () => {
      const bounds = element.getBoundingClientRect(),
        view = pane.getBoundingClientRect();
      const left = Math.max(0, view.left - bounds.left - 96),
        top = Math.max(0, view.top - bounds.top - 96);
      const width = Math.min(size.width - left, view.width + 192),
        height = Math.min(size.height - top, view.height + 192);
      if (width <= 0 || height <= 0) return;
      const scale = Math.min(devicePixelRatio, 2, Math.sqrt(4_000_000 / (width * height)));
      target.width = Math.max(1, Math.round(width * scale));
      target.height = Math.max(1, Math.round(height * scale));
      Object.assign(target.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
      const context = target.getContext('2d');
      if (!context) return;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      const source = page.source as ImageBitmap | HTMLImageElement;
      const sourceWidth = 'naturalWidth' in source ? source.naturalWidth : source.width;
      const sourceHeight = 'naturalHeight' in source ? source.naturalHeight : source.height;
      try {
        context.drawImage(
          source,
          (left / size.width) * sourceWidth,
          (top / size.height) * sourceHeight,
          (width / size.width) * sourceWidth,
          (height / size.height) * sourceHeight,
          0,
          0,
          target.width,
          target.height,
        );
      } catch {
        /* Cache eviction can race an outstanding animation frame. */
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(pane);
    observer.observe(element);
    pane.addEventListener('scroll', schedule, { passive: true });
    paint();
    return () => {
      observer.disconnect();
      pane.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      target.width = 0;
      target.height = 0;
    };
  }, [page, size.width, size.height, viewport]);
  return (
    <div
      ref={box}
      className={styles.pageSurface}
      style={size}
      role="img"
      aria-label={`Page ${index + 1}`}
      data-page-ready={index + 1}
    >
      <canvas ref={canvas} />
    </div>
  );
}
