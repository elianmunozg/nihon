import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import type { UpdateChapterPatchInput } from '@nihon/api-client';
import { createCatalogState, mockCatalogApi } from './catalog-api';

type Rect = { x: number; y: number; width: number; height: number };
const sizes = [
  [1280, 720],
  [1920, 1080],
  [2560, 1440],
] as const;

/** Only original numbered grids are served. No production fixture route or IPC is added. */
export async function openGeneratedReader(app: ElectronApplication, page: Page): Promise<void> {
  await page.waitForURL(/\/index\.html(?:$|[?#])/);
  await page.waitForLoadState('load');
  await page.addInitScript(() => {
    window.addEventListener('pointermove', (event) =>
      performance.mark('reader-layout:pointer', {
        detail: { x: event.clientX, y: event.clientY, dx: event.movementX, dy: event.movementY },
      }),
    );
    // Observe actual decode requests across chrome toggles without adding production test hooks.
    const observe = <T extends (...args: never[]) => unknown>(fn: T): T =>
      new Proxy(fn, {
        apply(target, receiver, args) {
          performance.mark('reader-layout:decode');
          return Reflect.apply(target, receiver, args);
        },
      });
    globalThis.createImageBitmap = observe(globalThis.createImageBitmap);
    HTMLImageElement.prototype.decode = observe(HTMLImageElement.prototype.decode);
  });
  const state = createCatalogState(),
    manga = state.mangas.get(101)!;
  manga.inLibrary = true;
  for (const chapter of manga.chapters.nodes)
    Object.assign(chapter, { pageCount: 5, isRead: false, lastPageRead: 0 });
  await mockCatalogApi(app, page, state);
  await app.evaluate((_electron, chapters) => {
    const original = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      if (typeof init?.body === 'string' && init.body.includes('NihonReaderProgress')) {
        const { variables } = JSON.parse(init.body) as {
          variables: { id: number; patch: UpdateChapterPatchInput };
        };
        const chapter = chapters.find((value) => value.id === variables.id)!;
        Object.assign(chapter, variables.patch);
        return Response.json({ data: { updateChapter: { chapter } } });
      }
      return original(input, init);
    };
  }, manga.chapters.nodes);
  await page.route('http://127.0.0.1:*/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as {
      query: string;
      variables: { id?: number; input?: { chapterId: number } };
    };
    if (body.query.includes('NihonReaderContext')) {
      const chapter = manga.chapters.nodes.find((value) => value.id === body.variables.id)!;
      await route.fulfill({
        json: {
          data: {
            chapter: {
              ...chapter,
              manga: { id: manga.id, title: manga.title, chapters: manga.chapters },
            },
          },
        },
      });
    } else if (body.query.includes('NihonReaderPages')) {
      const chapter = manga.chapters.nodes.find(
        (value) => value.id === body.variables.input?.chapterId,
      )!;
      await route.fulfill({
        json: {
          data: {
            fetchChapterPages: {
              chapter,
              pages: Array.from(
                { length: 5 },
                (_, index) => `/api/v1/manga/101/chapter/${chapter.id}/page/${index}`,
              ),
            },
          },
        },
      });
    } else await route.fallback();
  });
  const pngs = await page.evaluate(() =>
    [
      [480, 720],
      [640, 960],
      [360, 720],
      [1200, 600],
      [480, 720],
    ].map(([width, height], index) => {
      const canvas = document.createElement('canvas');
      canvas.width = width!;
      canvas.height = height!;
      const context = canvas.getContext('2d')!;
      const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, ['#daeaff', '#ffe2b8', '#b8e6d0', '#e3cfff', '#fce3f0'][index]!);
      gradient.addColorStop(1, '#94b5c8');
      context.fillStyle = gradient;
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = '#ff0000';
      context.fillRect(0, 0, canvas.width, 6);
      context.fillRect(0, canvas.height - 6, canvas.width, 6);
      context.fillRect(0, 0, 6, canvas.height);
      context.fillRect(canvas.width - 6, 0, 6, canvas.height);
      context.fillStyle = '#102030';
      context.font = 'bold 48px sans-serif';
      context.fillText(`PAGE ${index + 1}`, 50, canvas.height / 2);
      return canvas.toDataURL('image/png').split(',')[1]!;
    }),
  );
  await page.route('http://127.0.0.1:*/api/v1/manga/101/chapter/*/page/*', (route) => {
    const index = Number(new URL(route.request().url()).pathname.split('/').at(-1));
    return route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(pngs[index]!, 'base64'),
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.evaluate(() =>
    localStorage.setItem(
      'nihon-reader-preferences-v1',
      JSON.stringify({
        version: 0,
        state: {
          global: { style: 'double', fit: 'width', direction: 'ltr', bar: 'sticky' },
          manga: {},
        },
      }),
    ),
  );
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
    timeout: 130_000,
  });
  if (await page.getByRole('button', { name: 'Skip setup', exact: true }).isVisible())
    await page.getByRole('button', { name: 'Skip setup', exact: true }).click();
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('button', { name: 'Library', exact: true })
    .click();
  await page
    .getByTestId('manga-101')
    .getByRole('button', { name: 'Open Starlight Stories', exact: true })
    .click();
  await page.getByRole('button', { name: 'Start reading', exact: true }).click();
  await expect(page.locator('[data-page-ready="1"]')).toBeVisible();
  await expect(page.locator('[data-reader-root]')).toHaveAttribute('data-fit', 'screen');
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('nihon-reader-preferences-v1')!)),
  ).toMatchObject({
    version: 1,
    state: {
      global: {
        fitByStyle: { single: 'screen', double: 'screen', plus: 'screen', strip: 'width' },
      },
    },
  });
}

type Snapshot = {
  viewport: Rect;
  root: Rect;
  pane: Rect;
  images: Array<Rect & { index: number }>;
  inner: { width: number; height: number };
  background: number[];
  native: {
    width: number;
    height: number;
    clientWidth: number;
    clientHeight: number;
    gutterX: number;
    gutterY: number;
    top: number;
    left: number;
    overflow: string;
  };
};
const chrome = (page: Page) => page.locator('[data-reader-ui]').first();
const scroller = (page: Page) => page.locator('[data-reader-scroller]');
async function isShown(page: Page): Promise<boolean> {
  return chrome(page).evaluate(
    (node) =>
      getComputedStyle(node).opacity === '1' && getComputedStyle(node).visibility === 'visible',
  );
}
export async function showReaderChrome(page: Page): Promise<void> {
  if (await chrome(page).evaluate((node) => (node as HTMLElement).inert)) {
    await scroller(page).focus();
    await page.keyboard.press('m');
  }
  await expect.poll(() => isShown(page)).toBe(true);
}
async function hidden(page: Page): Promise<void> {
  for (const node of await page.locator('[data-reader-ui]').all()) {
    await expect(node).toHaveCSS('opacity', '0');
    await expect(node).toHaveCSS('visibility', 'hidden');
    await expect(node).toHaveCSS('pointer-events', 'none');
  }
  await settle(page);
}
async function hideReaderChrome(page: Page): Promise<void> {
  await settle(page);
  await scroller(page).focus();
  if (!(await chrome(page).evaluate((node) => (node as HTMLElement).inert)))
    await page.keyboard.press('m');
  try {
    await hidden(page);
  } catch (error) {
    console.info(
      '[reader pointer evidence]',
      await page.evaluate(() =>
        performance
          .getEntriesByName('reader-layout:pointer')
          .slice(-8)
          .map((entry) => ({ time: entry.startTime, ...(entry as PerformanceMark).detail })),
      ),
    );
    throw error;
  }
}
async function settle(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
}
async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => {
    const node = document.querySelector<HTMLElement>('[aria-label="Reading pages"]')!;
    const root = document.querySelector<HTMLElement>('[data-reader-root]')!;
    const pane = document.querySelector<HTMLElement>('[data-reader-scroller]')!;
    const box = (value: Element) => {
      const r = value.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    return {
      viewport: box(node),
      root: box(root),
      pane: box(pane),
      inner: { width: innerWidth, height: innerHeight },
      images: [...root.querySelectorAll<HTMLElement>('[data-page-ready]')].map((image) => ({
        ...box(image),
        index: Number(image.dataset.pageReady),
      })),
      background: getComputedStyle(root).backgroundColor.match(/\d+/g)!.slice(0, 3).map(Number),
      native: {
        width: pane.scrollWidth,
        height: pane.scrollHeight,
        clientWidth: pane.clientWidth,
        clientHeight: pane.clientHeight,
        gutterX: pane.offsetWidth - pane.clientWidth,
        gutterY: pane.offsetHeight - pane.clientHeight,
        top: pane.scrollTop,
        left: pane.scrollLeft,
        overflow: getComputedStyle(pane).overflow,
      },
    };
  });
}
function nearRect(actual: Rect, expected: Rect, tolerance = 0.5) {
  for (const key of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(actual[key] - expected[key]), key).toBeLessThanOrEqual(tolerance);
}
function viewportInvariant(value: Snapshot) {
  const expected = { x: 0, y: 0, ...value.inner };
  nearRect(value.root, expected);
  nearRect(value.viewport, expected);
  nearRect(value.pane, expected);
}
function pagedInvariant(value: Snapshot) {
  expect(value.native.gutterX).toBe(0);
  expect(value.native.gutterY).toBe(0);
  expect(value.native.overflow).toBe('clip');
  expect(value.native.top).toBe(0);
  expect(value.native.left).toBe(0);
}
function fitScreen(value: Snapshot) {
  const boxes = value.images;
  expect(boxes.length).toBeGreaterThan(0);
  const left = Math.min(...boxes.map((box) => box.x)),
    top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width)),
    bottom = Math.max(...boxes.map((box) => box.y + box.height));
  for (const box of boxes) {
    expect(box.x).toBeGreaterThanOrEqual(-0.5);
    expect(box.y).toBeGreaterThanOrEqual(-0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(value.inner.width + 0.5);
    expect(box.y + box.height).toBeLessThanOrEqual(value.inner.height + 0.5);
  }
  expect(
    Math.min(
      Math.abs(right - left - value.inner.width),
      Math.abs(bottom - top - value.inner.height),
    ),
  ).toBeLessThanOrEqual(1);
  expect(Math.abs(left - (value.inner.width - right))).toBeLessThanOrEqual(1);
  expect(Math.abs(top - (value.inner.height - bottom))).toBeLessThanOrEqual(1);
}
/** Inspect painted pixels, not just a wrapper rectangle. Hidden chrome must leave exactly the reader background. */
async function pixels(
  page: Page,
  geometry: Snapshot,
  frames: 'all' | 'bottom' | 'vertical' | 'none' = 'none',
): Promise<Buffer> {
  const screenshot = await page.screenshot({ scale: 'css', animations: 'disabled' });
  const result = await page.evaluate(
    async ({ png, boxes, background, frames }) => {
      const bytes = Uint8Array.from(atob(png), (value) => value.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let bad = 0,
        checked = 0;
      const examples: unknown[] = [];
      for (let y = 0; y < canvas.height; y++) {
        const intervals = boxes
          .filter((box) => y + 1 > box.y && y < box.y + box.height)
          .map((box) => [
            Math.max(0, Math.min(canvas.width, Math.floor(box.x))),
            Math.max(0, Math.min(canvas.width, Math.ceil(box.x + box.width))),
          ])
          .filter((interval) => interval[1]! > interval[0]!)
          .sort((a, b) => a[0]! - b[0]!);
        let x = 0;
        const check = (end: number) => {
          for (; x < end; x++) {
            const offset = (y * canvas.width + x) * 4;
            checked++;
            if (
              background.some((color, i) => Math.abs(data[offset + i]! - color) > 2) ||
              data[offset + 3] !== 255
            ) {
              bad++;
              if (examples.length < 3)
                examples.push({ x, y, rgba: [...data.slice(offset, offset + 4)] });
            }
          }
        };
        for (const interval of intervals) {
          check(Math.max(x, interval[0]!));
          x = Math.max(x, interval[1]!);
        }
        check(canvas.width);
      }
      const red = (x: number, y: number) => {
        const i = (Math.round(y) * canvas.width + Math.round(x)) * 4;
        return (
          x >= 0 &&
          y >= 0 &&
          x < canvas.width &&
          y < canvas.height &&
          data[i]! > 180 &&
          data[i + 1]! < 75 &&
          data[i + 2]! < 85 &&
          data[i + 3]! > 240
        );
      };
      const borders: Array<{ page: number; side: string; red: number; total: number }> = [];
      for (const box of frames === 'none' ? [] : boxes) {
        const sides =
          frames === 'bottom'
            ? ['bottom']
            : frames === 'vertical'
              ? ['left', 'right']
              : ['top', 'bottom', 'left', 'right'];
        for (const side of sides) {
          let count = 0,
            total = 0;
          for (let t = 0.1; t < 0.9; t += 0.01) {
            const horizontal = side === 'top' || side === 'bottom';
            const x = horizontal
              ? box.x + box.width * t
              : side === 'left'
                ? box.x + 2
                : box.x + box.width - 3;
            const y = horizontal
              ? side === 'top'
                ? box.y + 2
                : box.y + box.height - 3
              : frames === 'vertical'
                ? Math.max(0, box.y) +
                  (Math.min(canvas.height, box.y + box.height) - Math.max(0, box.y)) * t
                : box.y + box.height * t;
            total++;
            if (red(x, y)) count++;
          }
          borders.push({ page: box.index, side, red: count, total });
        }
      }
      return { bad, checked, examples, borders };
    },
    {
      png: screenshot.toString('base64'),
      boxes: geometry.images,
      background: geometry.background,
      frames,
    },
  );
  if (result.bad || result.borders.some((border) => border.red / border.total < 0.98)) {
    await test
      .info()
      .attach('reader-pixel-failure', { body: screenshot, contentType: 'image/png' });
    console.info(
      '[reader pixel evidence]',
      JSON.stringify({
        geometry,
        result,
        chrome: await page.locator('[data-reader-ui]').evaluateAll((nodes) =>
          nodes.map((node) => ({
            opacity: getComputedStyle(node).opacity,
            visibility: getComputedStyle(node).visibility,
            inert: (node as HTMLElement).inert,
          })),
        ),
      }),
    );
  }
  expect(result.bad, JSON.stringify(result)).toBe(0);
  for (const border of result.borders)
    expect(border.red / border.total, JSON.stringify(border)).toBeGreaterThanOrEqual(0.98);
  return screenshot;
}
async function configure(page: Page, style: string, direction: string, fit: string, target = 1) {
  await showReaderChrome(page);
  await page.getByRole('button', { name: 'Reader preferences', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Reader preferences' });
  await dialog.getByLabel('Reading style', { exact: true }).selectOption(style);
  await dialog.getByLabel('Reading direction', { exact: true }).selectOption(direction);
  await dialog.getByLabel('Image fit', { exact: true }).selectOption(fit);
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  const slider = page.getByRole('slider', { name: 'Reader page', exact: true });
  await slider.focus();
  await page.keyboard.press('Home');
  for (let i = 0; i < target; i++) await page.keyboard.press('ArrowRight');
  await scroller(page).focus();
  await page.keyboard.press('0');
  await expect(page.locator(`[data-page-ready="${target + 1}"]`)).toBeAttached();
  await settle(page);
}
async function panToBottom(page: Page, method: 'wheel' | 'Space' | 'ArrowDown' | 'drag') {
  await scroller(page).focus();
  await page.keyboard.press('0');
  const initial = await snapshot(page),
    first = initial.images[0]!;
  await page.mouse.move(initial.inner.width / 2, initial.inner.height / 2);
  await hideReaderChrome(page);
  for (let i = 0; i < 12; i++) {
    const current = await snapshot(page);
    if (current.images[0]!.y + current.images[0]!.height <= current.inner.height + 0.5) break;
    if (method === 'wheel') await page.mouse.wheel(0, initial.inner.height * 10);
    else if (method === 'drag') {
      await page.mouse.move(initial.inner.width / 2, initial.inner.height * 0.7);
      await hideReaderChrome(page);
      await page.mouse.down();
      await page.mouse.move(initial.inner.width / 2, initial.inner.height * 0.25, { steps: 4 });
      await page.mouse.up();
    } else await page.keyboard.press(method);
    await settle(page);
  }
  await hideReaderChrome(page);
  const result = await snapshot(page);
  viewportInvariant(result);
  pagedInvariant(result);
  expect(result.images.map((box) => box.index)).toEqual(initial.images.map((box) => box.index));
  expect(Math.abs(result.images[0]!.y + first.height - result.inner.height)).toBeLessThanOrEqual(1);
  await pixels(page, result, 'bottom');
}
export async function readerLayoutMatrix(
  app: ElectronApplication,
  page: Page,
  directory: string,
): Promise<void> {
  await mkdir(directory, { recursive: true });
  const measurements: unknown[] = [];
  const targets: [string, readonly [number, number] | null][] = [
    ...sizes.map((size) => [`${size[0]}x${size[1]}`, size] as [string, typeof size]),
    ['maximized', null],
  ];
  for (const [label, size] of targets) {
    const decodesBeforeResize = await page.evaluate(
      () => performance.getEntriesByName('reader-layout:decode').length,
    );
    await app.evaluate(({ BrowserWindow }, size) => {
      const window = BrowserWindow.getAllWindows()[0]!;
      window.setFullScreen(false);
      window.unmaximize();
      if (size) window.setContentSize(size[0]!, size[1]!);
      else window.maximize();
    }, size);
    if (size)
      await expect.poll(() => page.evaluate(() => [innerWidth, innerHeight])).toEqual([...size]);
    else
      await expect
        .poll(() =>
          app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isMaximized()),
        )
        .toBe(true);
    await settle(page);
    if (measurements.length > 0)
      expect(
        await page.evaluate(() => performance.getEntriesByName('reader-layout:decode').length),
      ).toBe(decodesBeforeResize);
    for (const style of ['strip', 'single', 'double', 'plus'])
      for (const direction of ['ltr', 'rtl']) {
        for (const fit of ['screen', 'width', 'height', 'original']) {
          console.info(`[reader layout] ${label}/${style}/${direction}/${fit}`);
          await configure(page, style, direction, fit);
          await showReaderChrome(page);
          const before = await snapshot(page);
          viewportInvariant(before);
          if (style !== 'strip') {
            pagedInvariant(before);
            if (fit === 'screen') fitScreen(before);
          }
          const canvases = await page.locator('[data-page-ready] canvas').elementHandles();
          const decodes = await page.evaluate(
            () => performance.getEntriesByName('reader-layout:decode').length,
          );
          const save = fit === 'screen' && style !== 'strip';
          if (save)
            await page.screenshot({
              path: join(directory, `${label}-${style}-${direction}-visible.png`),
              scale: 'css',
            });
          await hideReaderChrome(page);
          const after = await snapshot(page);
          viewportInvariant(after);
          nearRect(after.viewport, before.viewport);
          nearRect(after.pane, before.pane);
          expect(after.images.map((box) => box.index)).toEqual(
            before.images.map((box) => box.index),
          );
          for (let i = 0; i < after.images.length; i++)
            nearRect(after.images[i]!, before.images[i]!);
          expect(
            await page.evaluate(() => performance.getEntriesByName('reader-layout:decode').length),
          ).toBe(decodes);
          for (const canvas of canvases)
            expect(await canvas.evaluate((node) => node.isConnected)).toBe(true);
          if (style !== 'strip') {
            pagedInvariant(after);
            if (fit === 'screen') fitScreen(after);
          }
          const screenshot = await pixels(
            page,
            after,
            style === 'strip'
              ? 'none'
              : fit === 'screen'
                ? 'all'
                : fit === 'width'
                  ? 'vertical'
                  : 'none',
          );
          if (save)
            await writeFile(
              join(directory, `${label}-${style}-${direction}-hidden.png`),
              screenshot,
            );
          measurements.push({ label, style, direction, fit, visible: before, hidden: after });
          if (fit === 'width' && style === 'double')
            for (const method of ['wheel', 'Space', 'ArrowDown', 'drag'] as const)
              await panToBottom(page, method);
          if (fit === 'width' && style === 'strip') {
            const top = await scroller(page).evaluate((node) => node.scrollTop);
            await page.mouse.move(after.inner.width / 2, after.inner.height / 2);
            await page.mouse.wheel(0, 250);
            await expect
              .poll(() => scroller(page).evaluate((node) => node.scrollTop))
              .toBeGreaterThan(top);
          }
        }
        if (style !== 'strip') {
          await configure(page, style, direction, 'screen', 3);
          await hideReaderChrome(page);
          const wide = await snapshot(page);
          expect(wide.images.map((box) => box.index)).toEqual([4]);
          fitScreen(wide);
          await pixels(page, wide, 'all');
          const zoomDecodes = await page.evaluate(
            () => performance.getEntriesByName('reader-layout:decode').length,
          );
          await page.keyboard.press('+');
          await page.keyboard.press('+');
          await page.keyboard.press('+');
          await page.keyboard.press('+');
          await settle(page);
          viewportInvariant(await snapshot(page));
          pagedInvariant(await snapshot(page));
          await page.keyboard.press('0');
          await settle(page);
          const reset = await snapshot(page);
          fitScreen(reset);
          pagedInvariant(reset);
          expect(
            await page.evaluate(() => performance.getEntriesByName('reader-layout:decode').length),
          ).toBe(zoomDecodes);
          await pixels(page, reset, 'all');
        }
        if (label === '1280x720') {
          await page.mouse.move(14, 300);
          await page.mouse.move(15, 300);
          await expect.poll(() => isShown(page)).toBe(true);
          await scroller(page).focus();
          await expect(scroller(page)).toBeFocused();
          try {
            await hidden(page);
          } catch (error) {
            console.info(
              '[reader autohide evidence]',
              await page.evaluate(() => ({
                active: document.activeElement?.outerHTML.slice(0, 300),
                focused: document.hasFocus(),
                visibility: document.visibilityState,
                preferences: localStorage.getItem('nihon-reader-preferences-v1'),
                dialogs: document.querySelectorAll('[role=dialog]').length,
              })),
            );
            throw error;
          }
        }
      }
  }
  await configure(page, 'double', 'ltr', 'screen');
  await hideReaderChrome(page);
  const decodes = await page.evaluate(
    () => performance.getEntriesByName('reader-layout:decode').length,
  );
  await page.keyboard.press('f');
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen()),
    )
    .toBe(true);
  await settle(page);
  viewportInvariant(await snapshot(page));
  fitScreen(await snapshot(page));
  await hideReaderChrome(page);
  await pixels(page, await snapshot(page), 'all');
  await page.keyboard.press('f');
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen()),
    )
    .toBe(false);
  await settle(page);
  const cdp = await page.context().newCDPSession(page),
    current = await snapshot(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: current.inner.width,
    height: current.inner.height,
    deviceScaleFactor: 1.5,
    mobile: false,
  });
  await settle(page);
  await hideReaderChrome(page);
  viewportInvariant(await snapshot(page));
  fitScreen(await snapshot(page));
  // Pixel inspection itself decodes screenshots, so compare image-decode stability before the next scan.
  expect(
    await page.evaluate(() => performance.getEntriesByName('reader-layout:decode').length),
  ).toBe(decodes + 1);
  await pixels(page, await snapshot(page), 'all');
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await cdp.detach();
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.unmaximize());
  await expect
    .poll(() =>
      app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isMaximized()),
    )
    .toBe(false);
  await settle(page);
  viewportInvariant(await snapshot(page));
  fitScreen(await snapshot(page));
  await writeFile(join(directory, 'measurements.json'), JSON.stringify(measurements, null, 2));
}
