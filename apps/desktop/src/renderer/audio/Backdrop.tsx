import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { WallpaperSlot } from '@nihon/audio';
import { useAppearance } from '../store';
import { useAudioExperience } from './experience-context';
import { useExperience } from './preferences';
import styles from './experience.module.css';
import { useAppSettings } from '../settings/preferences';

function FrozenGif({
  url,
  fit,
  blur,
  onError,
}: {
  url: string;
  fit: 'cover' | 'contain';
  blur: number;
  onError(): void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    let active = true;
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const element = canvas.current;
      if (active && element) {
        const ratio = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
        element.width = Math.max(1, Math.round(image.naturalWidth * ratio));
        element.height = Math.max(1, Math.round(image.naturalHeight * ratio));
        element.getContext('2d')?.drawImage(image, 0, 0, element.width, element.height);
      }
      image.onload = null;
      image.onerror = null;
      image.src = '';
    };
    image.onerror = () => {
      if (active) onError();
      image.onerror = null;
    };
    image.src = url;
    return () => {
      active = false;
      image.onload = null;
      image.onerror = null;
      image.src = '';
    };
  }, [url, onError]);
  return (
    <canvas
      ref={canvas}
      style={{ width: '100%', height: '100%', objectFit: fit, filter: `blur(${blur}px)` }}
    />
  );
}

function Starfield({ lowCpu }: { lowCpu: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    let timer = 0;
    let previous = 0;
    let time = 0;
    const stars = Array.from({ length: lowCpu ? 28 : 72 }, (_, index) => ({
      x: ((index * 73.291 + 12.1) % 100) / 100,
      y: ((index * 47.773 + 31.7) % 100) / 100,
      radius: index % 5 === 0 ? 1.5 : 0.75,
      speed: 0.5 + (index % 7) / 7,
    }));
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 1.5);
      element.width = Math.round(innerWidth * scale);
      element.height = Math.round(innerHeight * scale);
    };
    resize();
    const active = () => !document.hidden && document.hasFocus();
    const draw = (now: number) => {
      timer = 0;
      if (!active()) return;
      timer = requestAnimationFrame(draw);
      if (now - previous < (lowCpu ? 85 : 32)) return;
      previous = now;
      time += lowCpu ? 0.00012 : 0.00004;
      context.clearRect(0, 0, element.width, element.height);
      for (const star of stars) {
        const x = star.x * element.width;
        const y = ((star.y - time * star.speed + 100) % 1) * element.height;
        context.globalAlpha = 0.25 + (Math.sin(now / 2200 + star.x * 20) + 1) * 0.23;
        context.fillStyle = '#b4e9ff';
        context.beginPath();
        context.arc(x, y, star.radius, 0, Math.PI * 2);
        context.fill();
      }
    };
    const schedule = () => {
      if (active() && !timer) timer = requestAnimationFrame(draw);
      else if (!active() && timer) {
        cancelAnimationFrame(timer);
        timer = 0;
      }
    };
    schedule();
    window.addEventListener('resize', resize);
    window.addEventListener('focus', schedule);
    window.addEventListener('blur', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      cancelAnimationFrame(timer);
      window.removeEventListener('resize', resize);
      window.removeEventListener('focus', schedule);
      window.removeEventListener('blur', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [lowCpu]);
  return (
    <canvas
      className={styles.starfield}
      ref={canvas}
      aria-hidden="true"
      data-testid="default-starfield"
    />
  );
}

export function Backdrop() {
  const { pack, screen, previewContext } = useAudioExperience();
  const { wallpaper } = useExperience();
  const { simpleMode } = useAppearance();
  const systemReduced = useReducedMotion();
  const reduced = useAppSettings((state) => state.value.reducedMotion) || systemReduced;
  const [focused, setFocused] = useState(true);
  const [failedWallpaper, setFailedWallpaper] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const activeScreen = previewContext ?? screen;
  const path =
    pack?.manifest.wallpapers[activeScreen as WallpaperSlot] ??
    pack?.manifest.wallpapers.global ??
    pack?.manifest.wallpapers.mainMenu;
  const candidate = pack?.files.find((entry) => entry.path === path);
  const mediaKey = candidate ? `${candidate.url}:${candidate.modifiedMs}:${candidate.bytes}` : '';
  const file = mediaKey === failedWallpaper ? undefined : candidate;
  const mediaError = useCallback(() => setFailedWallpaper(mediaKey), [mediaKey]);
  const isVideo = file && /\.(mp4|webm)$/i.test(file.path);
  const freeze = wallpaper.staticVideo || Boolean(reduced) || simpleMode;
  useEffect(() => {
    const blur = () => setFocused(false);
    const focus = () => setFocused(true);
    window.addEventListener('blur', blur);
    window.addEventListener('focus', focus);
    return () => {
      window.removeEventListener('blur', blur);
      window.removeEventListener('focus', focus);
    };
  }, []);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (!focused || freeze) element.pause();
    else void element.play().catch(() => undefined);
  }, [file?.url, focused, freeze]);
  return (
    <div
      className={styles.backdrop}
      aria-hidden="true"
      data-testid="experience-backdrop"
      data-wallpaper={file?.path ?? 'default'}
    >
      {file ? (
        isVideo ? (
          <video
            key={file.url}
            ref={video}
            src={file.url}
            muted
            loop
            playsInline
            preload="auto"
            onError={mediaError}
            onLoadedData={() => {
              if (freeze || !focused) video.current?.pause();
              else void video.current?.play().catch(() => undefined);
            }}
            style={{ objectFit: wallpaper.fit, filter: `blur(${wallpaper.blur}px)` }}
          />
        ) : freeze && /\.gif$/i.test(file.path) ? (
          <FrozenGif
            url={file.url}
            fit={wallpaper.fit}
            blur={wallpaper.blur}
            onError={mediaError}
          />
        ) : (
          <img
            key={file.url}
            src={file.url}
            alt=""
            onError={mediaError}
            style={{ objectFit: wallpaper.fit, filter: `blur(${wallpaper.blur}px)` }}
          />
        )
      ) : !simpleMode && !reduced ? (
        <Starfield lowCpu={wallpaper.lowCpu} />
      ) : null}
      <div
        className={styles.wallDim}
        style={{ opacity: file ? Math.max(0.2, wallpaper.dim) : 0 }}
      />
    </div>
  );
}
