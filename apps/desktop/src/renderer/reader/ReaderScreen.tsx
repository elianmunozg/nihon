import { t, useMessages } from '@nihon/ui';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { chapterOrder, mangaError, ReaderApi } from '@nihon/api-client';
import type { ReaderContext } from '@nihon/api-client';
import {
  controlPrompt,
  useControls,
  CurvedGauge,
  Dialog,
  Panel,
  useFocusNavigation,
} from '@nihon/ui';
import { screenApi } from '../extensions/api';
import { useAudioExperience } from '../audio/experience-context';
import { reloadLibrary } from '../catalog/library-store';
import { PageSurface } from './PageSurface';
import { PageScheduler } from './pages';
import type { PageRequest } from './pages';
import {
  computeReaderLayout,
  pairPages,
  preloadIndices,
  visibleStripRange,
  stripCurrentPage,
} from './model';
import type { PageSize } from './model';
import { useReaderSettings } from './preferences';
import { ReaderPreferencesDialog } from './ReaderPreferences';
import { WorkerUpscaler } from './upscaling/upscaler';
import styles from './reader.module.css';

const pageKey = (chapter: number, index: number) => `${chapter}:${index}`;
type Pages = Awaited<ReturnType<ReaderApi['pages']>>;
export function ReaderScreen({ chapterId, onClose }: { chapterId: number; onClose(): void }) {
  useMessages();
  const [activeChapter, setActiveChapter] = useState(chapterId);
  const [book, setBook] = useState<ReaderContext | null>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [sizes, setSizes] = useState<Record<string, PageSize>>({});
  const [revision, redraw] = useReducer((value) => value + 1, 0);
  const [viewport, setViewport] = useState<PageSize>({ width: 1000, height: 650 });
  const [scroll, setScroll] = useState({ top: 0, left: 0 });
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [overlay, setOverlay] = useState(true);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const [chapterSearch, setChapterSearch] = useState('');
  const [transition, setTransition] = useState<'start' | 'end' | null>(null);
  const [saveState, setSaveState] = useState('');
  const [saveError, setSaveError] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [nextPages, setNextPages] = useState<Pages | null>(null);
  const [closing, setClosing] = useState(false);
  const [upscaleNotice, setUpscaleNotice] = useState('');
  const [upscaleVersion, setUpscaleVersion] = useState(0);
  const [upscaler] = useState(
    () =>
      new WorkerUpscaler((message) => {
        setUpscaleNotice(message);
        if (message) setOverlay(true);
      }),
  );
  const root = useRef<HTMLDivElement>(null),
    frame = useRef<HTMLDivElement>(null),
    pane = useRef<HTMLDivElement>(null);
  const initialPage = useRef<number | null>(null);
  const complete = useRef(new Set<number>());
  const lastProgress = useRef('');
  const live = useRef(true);
  const [scheduler] = useState(
    () =>
      new PageScheduler(
        () => {
          redraw();
        },
        undefined,
        undefined,
        (key, size) => {
          setSizes((current) =>
            current[key]?.width === size.width && current[key]?.height === size.height
              ? current
              : { ...current, [key]: size },
          );
        },
      ),
  );
  const fullRef = useRef(false);
  const lastWheel = useRef(0);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const dragged = useRef(false);
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const { play, setScreen, screen } = useAudioExperience();
  const previousMusic = useRef(screen);
  const { registerBackHandler, device } = useFocusNavigation();
  const controls = useControls();
  const store = useReaderSettings();
  const mangaId = book?.mangaId ?? 0;
  const prefs = store.manga[mangaId] ?? store.global;
  const fit = prefs.fitByStyle[prefs.style];
  const chapters = useMemo(
    () => [...(book?.manga.chapters.nodes ?? [])].sort(chapterOrder),
    [book],
  );
  const chapterPosition = chapters.findIndex((chapter) => chapter.id === activeChapter);
  const previous = chapters[chapterPosition - 1],
    next = chapters[chapterPosition + 1];
  const pageSizes = useMemo(
    () => pages.map((_, index) => sizes[pageKey(activeChapter, index)]),
    [pages, sizes, activeChapter],
  );
  const groups = useMemo(
    () => pairPages(pageSizes, prefs.style, prefs.direction),
    [pageSizes, prefs.style, prefs.direction],
  );
  const groupIndex = Math.max(
    0,
    groups.findIndex((group) => group.includes(page)),
  );
  const group = useMemo(() => groups[groupIndex] ?? [], [groups, groupIndex]);
  const pageLayout = useMemo(
    () =>
      computeReaderLayout({
        viewport,
        pages: pageSizes,
        style: prefs.style,
        direction: prefs.direction,
        fit,
        zoom,
        pan: panOffset,
        gap: prefs.style === 'strip' ? prefs.gap : 0,
        currentPage: page,
      }),
    [viewport, pageSizes, prefs.style, prefs.direction, fit, zoom, panOffset, prefs.gap, page],
  );
  const layout = useMemo(
    () => ({
      pages: pageLayout.pages.map((rect) => ({ ...rect, top: rect.y })),
      height: pageLayout.content.height,
    }),
    [pageLayout],
  );
  const range = visibleStripRange(layout.pages, scroll.top, viewport.height);
  const visible =
    prefs.style === 'strip'
      ? Array.from(
          { length: Math.max(0, range.last - range.first + 1) },
          (_, index) => range.first + index,
        )
      : group;
  const visibleSignature = visible.join(',');
  const barVisible =
    overlay || prefs.bar === 'simple' || preferencesOpen || chaptersOpen || transition !== null;

  useEffect(() => {
    const original = document.getElementById('root');
    const oldInert = original?.inert;
    const oldHidden = original?.getAttribute('aria-hidden');
    // The portal owns scrolling while open; the inert manga screen may still be taller than the window.
    const documentScroll = [document.documentElement, document.body].map((node) => ({
      node,
      value: node.style.getPropertyValue('overflow'),
      priority: node.style.getPropertyPriority('overflow'),
    }));
    for (const { node } of documentScroll) node.style.setProperty('overflow', 'hidden');
    if (original) {
      original.inert = true;
      original.setAttribute('aria-hidden', 'true');
    }
    live.current = true;
    upscaler.resume();
    scheduler.resume();
    pane.current?.focus();
    return () => {
      live.current = false;
      scheduler.dispose();
      upscaler.dispose();
      for (const { node, value, priority } of documentScroll) {
        if (value) node.style.setProperty('overflow', value, priority);
        else node.style.removeProperty('overflow');
      }
      if (original) {
        original.inert = oldInert ?? false;
        if (oldHidden === null || oldHidden === undefined) original.removeAttribute('aria-hidden');
        else original.setAttribute('aria-hidden', oldHidden);
      }
      clearTimeout(clickTimer.current);
      if (fullRef.current) void window.nihon.window.setFullscreen(false);
    };
  }, [scheduler, upscaler]);
  useEffect(() => upscaler.setMode(prefs.upscaleMode), [upscaler, prefs.upscaleMode]);
  useEffect(() => {
    const previous = previousMusic.current;
    setScreen('reader');
    return () => {
      setScreen(previous);
    };
  }, [setScreen]);
  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const observer = new ResizeObserver(() =>
      setViewport({ width: node.clientWidth, height: node.clientHeight }),
    );
    observer.observe(node, { box: 'device-pixel-content-box' });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    lastProgress.current = '';
    scheduler?.update([]);
    void screenApi()
      .then(async (base) => {
        const api = new ReaderApi(base);
        const context = await api.context(activeChapter, controller.signal);
        const result = await api.pages(activeChapter, controller.signal);
        if (controller.signal.aborted) return;
        const resume = Math.max(0, Math.min(result.pages.length - 1, result.chapter.lastPageRead));
        initialPage.current = resume;
        setBook({ ...context, ...result.chapter });
        setPages(result.pages);
        setPage(resume);
        setScroll({ top: 0, left: 0 });
        setZoom(1);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(mangaError(cause));
          play('error');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [activeChapter, retry, play, scheduler]);
  useEffect(() => {
    if (!next || !prefs.preload || loading) return;
    const controller = new AbortController();
    void screenApi()
      .then((base) => new ReaderApi(base).pages(next.id, controller.signal))
      .then((value) => {
        if (!controller.signal.aborted) setNextPages(value);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [next, prefs.preload, loading]);
  useEffect(() => {
    const indices = visibleSignature ? visibleSignature.split(',').map(Number) : [];
    const actual =
      prefs.style === 'strip'
        ? indices.filter(
            (index) =>
              layout.pages[index]!.top < scroll.top + viewport.height &&
              layout.pages[index]!.top + layout.pages[index]!.height > scroll.top,
          )
        : indices;
    const wanted = preloadIndices(
      pages.length,
      [...actual, ...indices].length ? [...actual, ...indices] : [page],
      prefs.preload,
    );
    const requests: PageRequest[] = wanted.map((index) => ({
      key: pageKey(activeChapter, index),
      url: pages[index]!,
      visible: actual.includes(index),
    }));
    if (nextPages)
      requests.push(
        ...nextPages.pages
          .slice(0, Math.min(2, prefs.preload))
          .map((url, index) => ({ key: pageKey(nextPages.chapter.id, index), url })),
      );
    scheduler?.update(requests);
  }, [
    activeChapter,
    pages,
    visibleSignature,
    page,
    prefs.preload,
    nextPages,
    prefs.style,
    layout,
    scroll.top,
    viewport.height,
    scheduler,
  ]);
  useEffect(() => {
    if (!barVisible || prefs.bar === 'simple' || preferencesOpen || chaptersOpen || transition)
      return;
    const timer = setTimeout(() => {
      if (!root.current?.querySelector('[data-reader-ui]')?.contains(document.activeElement)) {
        setOverlay(false);
        pane.current?.focus();
      }
    }, 2600);
    return () => clearTimeout(timer);
  }, [barVisible, overlay, prefs.bar, preferencesOpen, chaptersOpen, transition]);
  useLayoutEffect(() => {
    if (!pages.length || !pane.current || initialPage.current === null) return;
    const current = initialPage.current;
    if (prefs.style === 'strip')
      pane.current.scrollTo({ top: layout.pages[current]?.top ?? 0, left: 0, behavior: 'instant' });
    initialPage.current = null;
  }, [pages, prefs.style, layout]);
  // Preserve the same page and its within-page offset when dimensions/fit/viewport change.
  const anchor = useRef<{ layout: typeof layout; top: number } | null>(null);
  useLayoutEffect(() => {
    const old = anchor.current,
      node = pane.current;
    if (
      node &&
      prefs.style === 'strip' &&
      old &&
      old.layout !== layout &&
      old.layout.pages[page] &&
      layout.pages[page]
    ) {
      const fraction =
        (node.scrollTop - old.layout.pages[page]!.top) / old.layout.pages[page]!.height;
      node.scrollTop =
        layout.pages[page]!.top + Math.max(0, Math.min(1, fraction)) * layout.pages[page]!.height;
    }
    anchor.current = { layout, top: scroll.top };
  }, [layout, page, prefs.style, scroll.top]);

  const save = useCallback(
    (lastPageRead: number, isRead: boolean) => {
      const key = `${activeChapter}:${lastPageRead}:${isRead}`;
      if (key === lastProgress.current) return;
      lastProgress.current = key;
      setSaveState('Saving…');
      setSaveError(false);
      void window.nihon.reader
        .progress({
          chapterId: activeChapter,
          lastPageRead,
          ...(isRead ? { isRead: true as const } : {}),
        })
        .then(() => {
          if (live.current) {
            setSaveState('Progress saved');
            setSaveError(false);
          }
        })
        .catch((cause: unknown) => {
          if (live.current) {
            lastProgress.current = '';
            setSaveState(`Progress not saved: ${mangaError(cause)}`);
            setSaveError(true);
            play('error');
          }
        });
    },
    [activeChapter, play],
  );
  useEffect(() => {
    if (loading || !pages.length) return;
    const last =
      prefs.style === 'strip'
        ? stripCurrentPage(layout, scroll.top, viewport.height)
        : Math.max(...group);
    if (!scheduler?.cache.has(pageKey(activeChapter, last))) return;
    const atEnd =
      last === pages.length - 1 &&
      (prefs.style !== 'strip' || scroll.top + viewport.height >= layout.height - 24);
    save(last, atEnd);
    if (atEnd && !complete.current.has(activeChapter)) {
      complete.current.add(activeChapter);
      play('chapterComplete');
    }
  }, [
    activeChapter,
    page,
    visibleSignature,
    revision,
    loading,
    pages.length,
    prefs.style,
    scroll.top,
    viewport.height,
    layout,
    save,
    group,
    play,
    scheduler,
  ]);

  const exit = useCallback(async () => {
    if (closing) return;
    setClosing(true);
    await window.nihon.reader.flush().catch(() => {});
    await reloadLibrary().catch(() => {});
    onClose();
  }, [closing, onClose]);
  const focusPage = useCallback(() => {
    requestAnimationFrame(() => pane.current?.focus());
  }, []);
  const resetLoad = useCallback(() => {
    setPanOffset({ x: 0, y: 0 });
    setLoading(true);
    setError(null);
    setPages([]);
    setBook(null);
    setNextPages(null);
    setSaveState('');
    setSaveError(false);
  }, []);
  function jump(index: number) {
    if (!pages.length) return;
    const target = Math.max(0, Math.min(pages.length - 1, index));
    setPage(target);
    setTransition(null);
    if (prefs.style === 'strip')
      pane.current?.scrollTo({ top: layout.pages[target]?.top ?? 0, behavior: 'instant' });
    else setPanOffset({ x: 0, y: 0 });
    if (prefs.pageTurnSound) play('pageTurn', { pageTurnSound: true });
  }
  function turn(step: -1 | 1) {
    if (loading || !pages.length) return;
    if (transition) {
      if (step > 0 && transition === 'end' && next) changeChapter(next.id);
      else if (step < 0 && transition === 'start' && previous) changeChapter(previous.id);
      else setTransition(null);
      return;
    }
    const adjacent = groups[groupIndex + step];
    const target =
      prefs.style === 'strip' ? page + step : adjacent ? Math.min(...adjacent) : undefined;
    if (target === undefined || target < 0 || target >= pages.length) {
      setTransition(step > 0 ? 'end' : 'start');
      setOverlay(true);
      return;
    }
    jump(target);
  }
  const changeChapter = useCallback(
    (id: number) => {
      void window.nihon.reader.flush().catch(() => {});
      resetLoad();
      setActiveChapter(id);
      setChaptersOpen(false);
      setTransition(null);
      setOverlay(true);
      focusPage();
    },
    [focusPage, resetLoad],
  );
  function chapterStep(step: -1 | 1) {
    if (loading || !book) return;
    const chapter = step > 0 ? next : previous;
    if (chapter) changeChapter(chapter.id);
    else {
      setTransition(step > 0 ? 'end' : 'start');
      setOverlay(true);
    }
  }
  function changeZoom(value: number) {
    setZoom(Math.max(0.25, Math.min(5, value)));
    setPanOffset(value === 1 ? { x: 0, y: 0 } : pageLayout.pan);
  }
  function panBy(x: number, y: number) {
    setPanOffset((current) => ({
      x: Math.max(0, Math.min(pageLayout.maxPan.x, current.x + x)),
      y: Math.max(0, Math.min(pageLayout.maxPan.y, current.y + y)),
    }));
  }
  function pan(direction: 'left' | 'right' | 'up' | 'down') {
    const node = pane.current;
    if (!node) return false;
    const horizontal = direction === 'left' || direction === 'right';
    if (prefs.style !== 'strip') {
      if ((horizontal ? pageLayout.maxPan.x : pageLayout.maxPan.y) <= 0.5) return false;
      panBy(
        horizontal ? (direction === 'right' ? 1 : -1) * viewport.width * 0.45 : 0,
        horizontal ? 0 : (direction === 'down' ? 1 : -1) * viewport.height * 0.45,
      );
      return true;
    }
    if (
      horizontal
        ? node.scrollWidth <= node.clientWidth + 1
        : node.scrollHeight <= node.clientHeight + 1
    )
      return false;
    node.scrollBy({
      left: horizontal ? (direction === 'right' ? 1 : -1) * node.clientWidth * 0.45 : 0,
      top: horizontal ? 0 : (direction === 'down' ? 1 : -1) * node.clientHeight * 0.45,
      behavior: 'instant',
    });
    return true;
  }
  function toggleMenu() {
    setOverlay((value) => !value);
    focusPage();
  }
  async function toggleFullscreen() {
    const previous = fullRef.current;
    const value = !previous;
    fullRef.current = value;
    setFullscreen(value);
    try {
      await window.nihon.window.setFullscreen(value);
    } catch {
      if (fullRef.current === value) {
        fullRef.current = previous;
        setFullscreen(previous);
      }
      setSaveState('Could not change fullscreen. Try the Fullscreen button.');
      play('error');
    }
  }
  useEffect(
    () =>
      registerBackHandler(() => {
        if (transition) {
          setTransition(null);
          focusPage();
        } else if (overlay && prefs.bar !== 'simple') {
          setOverlay(false);
          focusPage();
        } else void exit();
        return true;
      }, 30),
    [registerBackHandler, transition, overlay, prefs.bar, exit, focusPage],
  );
  useEffect(() => {
    if (!transition || !prefs.autoAdvance) return;
    const target = transition === 'end' ? next : previous;
    if (!target) return;
    const timer = setTimeout(() => changeChapter(target.id), 2500);
    return () => clearTimeout(timer);
  }, [transition, prefs.autoAdvance, next, previous, changeChapter]);
  const keyboard = useEffectEvent((event: Event) => {
    if (!(event instanceof CustomEvent)) return;
    const key = event.detail as KeyboardEvent;
    if (key.target instanceof Element && key.target.closest('[data-toast]')) return;
    if (
      key.target instanceof HTMLInputElement ||
      key.target instanceof HTMLSelectElement ||
      key.target instanceof HTMLTextAreaElement
    )
      return;
    if (key.ctrlKey || key.altKey || key.metaKey) return;
    const rtl = prefs.direction === 'rtl';
    let used = true;
    if (key.key === 'ArrowRight') {
      if (!pan('right')) turn(rtl ? -1 : 1);
    } else if (key.key === 'ArrowLeft') {
      if (!pan('left')) turn(rtl ? 1 : -1);
    } else if (key.key === 'ArrowDown') {
      if (!pan('down')) turn(1);
    } else if (key.key === 'ArrowUp') {
      if (!pan('up')) turn(-1);
    } else if (key.key === 'PageDown' || key.key === ' ') {
      if (prefs.style === 'strip')
        pane.current?.scrollBy({
          top: viewport.height * (key.shiftKey ? -0.8 : 0.8),
          behavior: 'instant',
        });
      else if (
        pageLayout.maxPan.y > 0.5 &&
        (key.shiftKey ? pageLayout.pan.y > 0.5 : pageLayout.pan.y < pageLayout.maxPan.y - 0.5)
      )
        panBy(0, viewport.height * (key.shiftKey ? -0.8 : 0.8));
      else turn(key.shiftKey ? -1 : 1);
    } else if (key.key === 'PageUp') {
      if (prefs.style === 'strip')
        pane.current?.scrollBy({ top: -viewport.height * 0.8, behavior: 'instant' });
      else if (pageLayout.pan.y > 0.5) panBy(0, -viewport.height * 0.8);
      else turn(-1);
    } else if (key.key === 'Home') jump(0);
    else if (key.key === 'End') {
      jump(pages.length - 1);
      if (prefs.style === 'strip')
        requestAnimationFrame(() =>
          pane.current?.scrollTo({ top: layout.height, behavior: 'instant' }),
        );
    } else if (key.key === '[') chapterStep(-1);
    else if (key.key === ']') chapterStep(1);
    else if (key.key.toLowerCase() === 'm') toggleMenu();
    else if (key.key.toLowerCase() === 'f') void toggleFullscreen();
    else if (key.key.toLowerCase() === 'g') store.update(mangaId, { gap: prefs.gap ? 0 : 16 });
    else if (key.key === '+' || key.key === '=') changeZoom(zoom + 0.25);
    else if (key.key === '-') changeZoom(zoom - 0.25);
    else if (key.key === '0') changeZoom(1);
    else used = false;
    if (used) event.preventDefault();
  });
  const controller = useEffectEvent((event: Event) => {
    if (!(event instanceof CustomEvent)) return;
    const action = String(event.detail);
    if (document.activeElement?.closest('[data-toast]')) return;
    if (action === 'back') return;
    if (
      barVisible &&
      document.activeElement?.closest('[data-reader-ui]') &&
      ['up', 'down', 'left', 'right', 'confirm'].includes(action)
    )
      return;
    let used = true;
    if (action === 'confirm') turn(1);
    else if (action === 'up' || action === 'down') {
      if (!pan(action)) turn(action === 'down' ? 1 : -1);
    } else if (action === 'left' || action === 'right') {
      if (!pan(action)) turn((action === 'right') === (prefs.direction === 'ltr') ? 1 : -1);
    } else if (action === 'nextTab') chapterStep(1);
    else if (action === 'previousTab') chapterStep(-1);
    else if (action === 'zoomIn') changeZoom(zoom + 0.15);
    else if (action === 'zoomOut') changeZoom(zoom - 0.15);
    else if (action === 'filters' || action === 'secondary') setPreferencesOpen(true);
    else used = false;
    if (used) event.preventDefault();
  });
  useEffect(() => {
    window.addEventListener('nihon:reader-key', keyboard);
    window.addEventListener('nihon:reader-action', controller);
    return () => {
      window.removeEventListener('nihon:reader-key', keyboard);
      window.removeEventListener('nihon:reader-action', controller);
    };
  }, []);
  const wheel = useEffectEvent((event: WheelEvent) => {
    const node = pane.current;
    if (!node) return;
    if (event.ctrlKey) {
      event.preventDefault();
      changeZoom(zoom * (event.deltaY > 0 ? 0.9 : 1.1));
      return;
    }
    if (prefs.style === 'strip') return;
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey;
    if (horizontal ? pageLayout.maxPan.x > 0.5 : pageLayout.maxPan.y > 0.5) {
      // Paged views pan without native scrollbars; preserve wheel/trackpad scrolling on an overflowing axis.
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? node.clientHeight : 1;
      panBy(
        (event.shiftKey ? event.deltaY : event.deltaX) * unit,
        event.shiftKey ? 0 : event.deltaY * unit,
      );
      return;
    }
    event.preventDefault();
    if (performance.now() - lastWheel.current < 220) return;
    lastWheel.current = performance.now();
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY))
      turn(event.deltaX > 0 === (prefs.direction === 'ltr') ? 1 : -1);
    else turn(event.deltaY > 0 ? 1 : -1);
  });
  useEffect(() => {
    const node = pane.current;
    if (!node) return;
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, []);

  function pointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button,input,select')) return;
    touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...touches.current.values()];
    if (points.length === 2) {
      pinch.current = {
        distance: Math.hypot(points[0]!.x - points[1]!.x, points[0]!.y - points[1]!.y),
        zoom,
      };
      dragged.current = true;
    } else {
      drag.current = {
        x: event.clientX,
        y: event.clientY,
        left: prefs.style === 'strip' ? (pane.current?.scrollLeft ?? 0) : pageLayout.pan.x,
        top: prefs.style === 'strip' ? (pane.current?.scrollTop ?? 0) : pageLayout.pan.y,
      };
      dragged.current = false;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) {
      if (event.movementX || event.movementY) setOverlay(true);
      return;
    }
    touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...touches.current.values()];
    if (pinch.current && points.length === 2) {
      changeZoom(
        (pinch.current.zoom *
          Math.hypot(points[0]!.x - points[1]!.x, points[0]!.y - points[1]!.y)) /
          Math.max(1, pinch.current.distance),
      );
      return;
    }
    const dx = event.clientX - drag.current.x,
      dy = event.clientY - drag.current.y;
    if (
      Math.hypot(dx, dy) > 6 &&
      (zoom > 1 || prefs.style === 'strip' || pageLayout.maxPan.x > 0 || pageLayout.maxPan.y > 0)
    ) {
      dragged.current = true;
      if (prefs.style === 'strip')
        pane.current?.scrollTo({
          left: drag.current.left - dx,
          top: drag.current.top - dy,
          behavior: 'instant',
        });
      else
        setPanOffset({
          x: Math.max(0, Math.min(pageLayout.maxPan.x, drag.current.left - dx)),
          y: Math.max(0, Math.min(pageLayout.maxPan.y, drag.current.top - dy)),
        });
    }
  }
  function pageElement(index: number) {
    const value = scheduler?.cache.get(pageKey(activeChapter, index));
    const rect =
      prefs.style === 'strip'
        ? pageLayout.pages[index]!
        : pageLayout.pages.find((rect) => rect.index === index)!;
    const size = { width: rect.width, height: rect.height };
    const message = scheduler?.errors.get(pageKey(activeChapter, index));
    return value ? (
      <PageSurface
        page={value}
        size={size}
        position={{ x: rect.x, y: rect.y }}
        viewport={pane}
        index={index}
        enhancement={{
          upscaler,
          mode: prefs.upscaleMode,
          sharpness: prefs.sharpness,
          version: upscaleVersion,
        }}
      />
    ) : (
      <div
        className={styles.placeholder}
        style={{
          ...size,
          position: 'absolute',
          transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
        }}
        role="status"
        aria-label={t('Page {{value1}} {{value2}}', {
          value1: index + 1,
          value2: message ? 'failed' : 'loading',
        })}
      >
        <span>
          {t('Page')} {index + 1}
        </span>
        {message ? (
          <>
            <p>{message}</p>
            <button type="button" onClick={() => scheduler?.retry(pageKey(activeChapter, index))}>
              {t('Retry page')} {index + 1}
            </button>
          </>
        ) : (
          <span>{t('Loading page…')}</span>
        )}
      </div>
    );
  }
  return createPortal(
    <div
      ref={root}
      className={styles.reader}
      data-reader-root
      data-style={prefs.style}
      data-direction={prefs.direction}
      data-fit={fit}
      data-pan-x={pageLayout.pan.x}
      data-pan-y={pageLayout.pan.y}
      data-zoom={zoom.toFixed(2)}
      style={{ background: prefs.dark ? '#050a12' : prefs.background } as CSSProperties}
    >
      <header
        data-reader-ui
        className={`${styles.top} ${barVisible ? '' : styles.hidden}`}
        inert={!barVisible}
      >
        <div className={styles.titles}>
          <strong>{book?.manga.title ?? 'Reader'}</strong>
          <span>{book?.name ?? 'Opening chapter…'}</span>
        </div>
        <div className={styles.actions}>
          <button type="button" onClick={() => setChaptersOpen(true)}>
            {t('Chapters')}
          </button>
          <button type="button" onClick={() => setPreferencesOpen(true)}>
            {t('Reader preferences')}
          </button>
          <button type="button" onClick={() => void toggleFullscreen()}>
            {fullscreen ? t('Leave fullscreen') : t('Fullscreen')}
          </button>
          <button type="button" disabled={closing} onClick={() => void exit()}>
            {t('Back to manga')}
          </button>
        </div>
      </header>
      <div ref={frame} role="region" aria-label={t('Reading pages')} className={styles.viewport}>
        <div
          ref={pane}
          tabIndex={0}
          data-reader-scroller
          className={styles.pan}
          onScroll={(event) => {
            const node = event.currentTarget;
            setScroll({ top: node.scrollTop, left: node.scrollLeft });
            if (prefs.style === 'strip' && layout.pages.length) {
              setPage(stripCurrentPage(layout, node.scrollTop, node.clientHeight));
            }
          }}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={(event) => {
            touches.current.delete(event.pointerId);
            pinch.current = null;
            drag.current = null;
          }}
          onPointerCancel={() => {
            touches.current.clear();
            pinch.current = null;
            drag.current = null;
          }}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('button,input,select') || dragged.current)
              return;
            clearTimeout(clickTimer.current);
            if (event.detail > 1) return;
            const rect = event.currentTarget.getBoundingClientRect(),
              relative = (event.clientX - rect.left) / rect.width;
            clickTimer.current = setTimeout(() => {
              if (relative > 0.33 && relative < 0.67) toggleMenu();
              else turn(relative > 0.67 === (prefs.direction === 'ltr') ? 1 : -1);
            }, 180);
          }}
          onDoubleClick={(event) => {
            event.preventDefault();
            clearTimeout(clickTimer.current);
            changeZoom(zoom > 1 ? 1 : 2);
          }}
        >
          {loading ? (
            <p className={styles.loading} role="status">
              {t('Opening chapter…')}
            </p>
          ) : error ? (
            <div className={styles.loading}>
              <h2>{t('Chapter unavailable')}</h2>
              <p role="alert">{error}</p>
              <button
                type="button"
                onClick={() => {
                  resetLoad();
                  setRetry((value) => value + 1);
                }}
              >
                {t('Retry chapter')}
              </button>
            </div>
          ) : !pages.length ? (
            <div className={styles.loading}>
              <h2>{t('No pages in this chapter')}</h2>
              <button
                type="button"
                onClick={() => {
                  resetLoad();
                  setRetry((value) => value + 1);
                }}
              >
                {t('Retry chapter')}
              </button>
            </div>
          ) : prefs.style === 'strip' ? (
            <div
              className={styles.strip}
              style={{ height: pageLayout.content.height, width: pageLayout.content.width }}
            >
              {visible.map((index) => (
                <div key={index}>{pageElement(index)}</div>
              ))}
            </div>
          ) : (
            <>
              {group.map((index) => (
                <div key={`${prefs.direction}:${index}`} data-pair-page={index + 1}>
                  {pageElement(index)}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      {transition ? (
        <div className={styles.transition} role="region" aria-label={t('Chapter transition')}>
          <Panel>
            <h2>{transition === 'end' ? t('Chapter complete') : t('Start of chapter')}</h2>
            <p>
              {transition === 'end'
                ? (next?.name ?? 'You reached the final chapter.')
                : (previous?.name ?? 'This is the first chapter.')}
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                disabled={transition === 'end' ? !next : !previous}
                onClick={() => chapterStep(transition === 'end' ? 1 : -1)}
              >
                {transition === 'end' ? t('Next chapter') : t('Previous chapter')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTransition(null);
                  focusPage();
                }}
              >
                {t('Keep reading')}
              </button>
              <button type="button" onClick={() => void exit()}>
                {t('Back to manga')}
              </button>
            </div>
            {prefs.autoAdvance && (transition === 'end' ? next : previous) ? (
              <p>
                {t('Advancing in 2.5 seconds…')}{' '}
                <button type="button" onClick={() => store.update(mangaId, { autoAdvance: false })}>
                  {t('Cancel auto-advance')}
                </button>
              </p>
            ) : null}
          </Panel>
        </div>
      ) : null}
      <footer
        data-reader-ui
        className={`${styles.bottom} ${barVisible ? '' : styles.hidden}`}
        inert={!barVisible}
      >
        <div className={styles.sliderRow}>
          <button type="button" onClick={() => turn(-1)} disabled={!pages.length}>
            {t('Previous page')}
          </button>
          <input
            aria-label={t('Reader page')}
            type="range"
            min={1}
            max={Math.max(1, pages.length)}
            value={Math.min(pages.length, page + 1) || 1}
            onChange={(event) => jump(Number(event.target.value) - 1)}
          />
          <output data-testid="reader-page">
            {pages.length
              ? t('{{value1}} / {{value2}}', { value1: page + 1, value2: pages.length })
              : '0 / 0'}
          </output>
          <button type="button" onClick={() => turn(1)} disabled={!pages.length}>
            {t('Next page')}
          </button>
          <div className={styles.gauge}>
            <CurvedGauge
              label={t('Chapter progress')}
              value={pages.length ? ((page + 1) / pages.length) * 100 : 0}
            />
          </div>
        </div>
        <div className={styles.actions}>
          <button type="button" onClick={() => changeZoom(zoom - 0.25)}>
            {t('Zoom out')}
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => changeZoom(zoom + 0.25)}>
            {t('Zoom in')}
          </button>
          {prefs.style === 'strip' ? (
            <button type="button" onClick={() => jump(0)}>
              {t('Back to top')}
            </button>
          ) : null}
          <span className={`${styles.status} ${saveError ? styles.error : ''}`} role="status">
            {saveState}
          </span>
          {saveError ? (
            <button type="button" onClick={() => save(page, complete.current.has(activeChapter))}>
              {t('Retry progress')}
            </button>
          ) : null}
          {upscaleNotice ? (
            <>
              <span role="status" className={styles.status}>
                {upscaleNotice}
              </span>
              <button
                type="button"
                onClick={() => {
                  upscaler.retry();
                  setUpscaleVersion((value) => value + 1);
                }}
              >
                {t('Retry upscaling')}
              </button>
            </>
          ) : null}
        </div>
        <div className={styles.help}>
          <span>
            <kbd>
              {device === 'gamepad'
                ? t('D-pad / stick')
                : t('{{value1}} / {{value2}} / {{value3}}', {
                    value1: controlPrompt('readerLeft', false, controls),
                    value2: controlPrompt('readerRight', false, controls),
                    value3: controls.keyboard.readerAdvance,
                  })}
            </kbd>{' '}
            {t('Page / scroll')}
          </span>
          <span>
            <kbd>
              {device === 'gamepad'
                ? controlPrompt('confirm', true, controls)
                : t('{{value1}} / {{value2}}', {
                    value1: controls.keyboard.readerPreviousPage,
                    value2: controls.keyboard.readerNextPage,
                  })}
            </kbd>{' '}
            {t('Turn page')}
          </span>
          <span>
            <kbd>{controlPrompt('back', device === 'gamepad', controls)}</kbd> {t('Back / close')}
          </span>
          <span>
            <kbd>
              {device === 'gamepad'
                ? t('{{value1}} / {{value2}}', {
                    value1: controlPrompt('previousTab', true, controls),
                    value2: controlPrompt('nextTab', true, controls),
                  })
                : t('{{value1}} / {{value2}}', {
                    value1: controls.keyboard.readerPreviousChapter,
                    value2: controls.keyboard.readerNextChapter,
                  })}
            </kbd>{' '}
            {t('Chapters')}
          </span>
          <span>
            <kbd>
              {device === 'gamepad'
                ? t('{{value1}} / {{value2}}', {
                    value1: controlPrompt('zoomOut', true, controls),
                    value2: controlPrompt('zoomIn', true, controls),
                  })
                : t('{{value1}} / {{value2}}', {
                    value1: controls.keyboard.readerZoomIn,
                    value2: controls.keyboard.readerZoomOut,
                  })}
            </kbd>{' '}
            {t('Zoom')}
          </span>
          <span>
            <kbd>{controls.keyboard.readerMenu}</kbd> {t('Menu ·')}{' '}
            <kbd>{controls.keyboard.readerFullscreen}</kbd> {t('Fullscreen ·')}{' '}
            <kbd>{controls.keyboard.readerGap}</kbd> {t('Gap')}
          </span>
        </div>
      </footer>
      {preferencesOpen && mangaId ? (
        <ReaderPreferencesDialog
          mangaId={mangaId}
          preferences={prefs}
          onClose={() => {
            setPreferencesOpen(false);
            setOverlay(true);
            focusPage();
          }}
        />
      ) : null}
      <Dialog
        open={chaptersOpen}
        title={t('Reader chapters')}
        onClose={() => {
          setChaptersOpen(false);
          focusPage();
        }}
      >
        <input
          className={styles.chapterSearch}
          aria-label={t('Find reader chapter')}
          value={chapterSearch}
          onChange={(event) => setChapterSearch(event.target.value)}
        />
        <div className={styles.chapterList}>
          {chapters
            .filter((chapter) =>
              `${chapter.chapterNumber} ${chapter.name}`
                .toLowerCase()
                .includes(chapterSearch.toLowerCase()),
            )
            .map((chapter) => (
              <button
                type="button"
                key={chapter.id}
                aria-current={chapter.id === activeChapter}
                onClick={() => changeChapter(chapter.id)}
              >
                {chapter.chapterNumber} · {chapter.name}
                {chapter.isRead ? t(' · Read') : ''}
              </button>
            ))}
        </div>
      </Dialog>
    </div>,
    document.body,
  );
}
