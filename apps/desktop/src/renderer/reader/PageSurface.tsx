import { t, useMessages } from '@nihon/ui';
import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import type { DecodedPage } from './pages';
import type { PageSize } from './model';
import type { Upscaler, UpscaleMode } from './upscaling/upscaler';
import styles from './reader.module.css';

/** Paint only the viewport's slice, including for extremely tall strips or large zoom. */
export function PageSurface({
  page,
  size,
  position,
  viewport,
  index,
  enhancement,
}: {
  page: DecodedPage;
  size: PageSize;
  position: { x: number; y: number };
  viewport: RefObject<HTMLDivElement | null>;
  index: number;
  enhancement?: { upscaler: Upscaler; mode: UpscaleMode; sharpness: number; version: number };
}) {
  useMessages();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const enhanced = useRef<HTMLCanvasElement>(null);
  const upscaler = enhancement?.upscaler,
    mode = enhancement?.mode ?? 'off',
    sharpness = enhancement?.sharpness ?? 0.4,
    version = enhancement?.version;
  useLayoutEffect(() => {
    const element = box.current,
      target = canvas.current,
      pane = viewport.current,
      output = enhanced.current;
    if (!element || !target || !pane || !output) return;
    let frame = 0;
    let active = true;
    let pending: AbortController | undefined;
    const paint = () => {
      const bounds = element.getBoundingClientRect(),
        view = pane.getBoundingClientRect();
      if (
        bounds.right < view.left - 96 ||
        bounds.left > view.right + 96 ||
        bounds.bottom < view.top - 96 ||
        bounds.top > view.bottom + 96
      ) {
        pending?.abort();
        output.width = 0;
        output.height = 0;
        target.width = 0;
        target.height = 0;
        return;
      }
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
      pending?.abort();
      pending = new AbortController();
      const signal = pending.signal;
      output.width = 0;
      output.height = 0;
      element.setAttribute('data-upscaler', mode === 'off' ? 'off' : 'pending');
      if (mode === 'off' || !upscaler || typeof createImageBitmap !== 'function') return;
      const sx = Math.max(0, Math.floor((left / size.width) * sourceWidth)),
        sy = Math.max(0, Math.floor((top / size.height) * sourceHeight));
      const sw = Math.max(
          1,
          Math.min(sourceWidth - sx, Math.ceil((width / size.width) * sourceWidth)),
        ),
        sh = Math.max(
          1,
          Math.min(sourceHeight - sy, Math.ceil((height / size.height) * sourceHeight)),
        );
      const inputScale = Math.min(
        1,
        Math.sqrt((mode === 'quality' ? 360_000 : 600_000) / (sw * sh)),
      );
      const options = {
        mode,
        sharpness,
        width: target.width,
        height: target.height,
      };
      void createImageBitmap(source, sx, sy, sw, sh, {
        resizeWidth: Math.max(1, Math.round(sw * inputScale)),
        resizeHeight: Math.max(1, Math.round(sh * inputScale)),
        resizeQuality: 'high',
      })
        .then(async (input) => {
          if (signal.aborted || !active) {
            input.close();
            return;
          }
          const result = await upscaler.render(String(index), input, options, signal);
          try {
            if (signal.aborted || !active) return;
            output.width = options.width;
            output.height = options.height;
            Object.assign(output.style, {
              left: `${left}px`,
              top: `${top}px`,
              width: `${width}px`,
              height: `${height}px`,
            });
            output.getContext('2d')?.drawImage(result.bitmap, 0, 0, output.width, output.height);
            element.setAttribute('data-upscaler', result.backend);
            if (result.fallbackReason)
              element.setAttribute('data-upscaler-note', result.fallbackReason);
          } finally {
            result.bitmap.close();
          }
        })
        .catch(() => {
          if (!signal.aborted && active) element.setAttribute('data-upscaler', 'original');
        });
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(pane, { box: 'device-pixel-content-box' });
    observer.observe(element);
    pane.addEventListener('scroll', schedule, { passive: true });
    paint();
    return () => {
      active = false;
      pending?.abort();
      observer.disconnect();
      pane.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
      target.width = 0;
      target.height = 0;
      output.width = 0;
      output.height = 0;
    };
  }, [
    page,
    size.width,
    size.height,
    position.x,
    position.y,
    viewport,
    index,
    upscaler,
    mode,
    sharpness,
    version,
  ]);
  return (
    <div
      ref={box}
      className={styles.pageSurface}
      style={{ ...size, transform: `translate3d(${position.x}px, ${position.y}px, 0)` }}
      role="img"
      aria-label={t('Page {{value1}}', { value1: index + 1 })}
      data-page-ready={index + 1}
      data-upscaler="off"
    >
      <canvas ref={canvas} />
      <canvas ref={enhanced} />
    </div>
  );
}
