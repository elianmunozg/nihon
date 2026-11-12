import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import type { UpdateChapterPatchInput } from '@nihon/api-client';
import { createCatalogState, mockCatalogApi } from './catalog-api';

type Rect = { x: number; y: number; width: number; height: number };
type Snapshot = {
  viewport: Rect;
  root: Rect;
  images: Rect[];
  background: number[];
  scroll: { width: number; height: number; clientWidth: number; clientHeight: number };
  outline: string;
  shadow: string;
};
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
    Object.assign(chapter, { pageCount: 4, isRead: false, lastPageRead: 0 });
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
                { length: 4 },
                (_, index) => `/api/v1/manga/101/chapter/${chapter.id}/page/${index}`,
              ),
            },
          },
        },
      });
    } else await route.fallback();
  });
  const pngs = await page.evaluate(() =>
    Array.from({ length: 4 }, (_, index) => {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 720;
      const context = canvas.getContext('2d')!;
      context.fillStyle = ['#daeaff', '#ffe2b8', '#b8e6d0', '#e3cfff'][index]!;
      context.fillRect(0, 0, 480, 720);
      context.strokeStyle = '#406080';
      context.lineWidth = 2;
      for (let y = 20; y < 720; y += 50) {
        context.beginPath();
        context.moveTo(20, y);
        context.lineTo(460, y);
        context.stroke();
      }
      for (let x = 20; x < 480; x += 50) {
        context.beginPath();
        context.moveTo(x, 20);
        context.lineTo(x, 700);
        context.stroke();
      }
      context.fillStyle = '#102030';
      context.font = 'bold 48px sans-serif';
      context.fillText(`PAGE ${index + 1}`, 60, 360);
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
}

const chrome = (page: Page) => page.locator('[data-reader-ui]').first();
async function isShown(page: Page): Promise<boolean> {
  return chrome(page).evaluate(
    (node) =>
      getComputedStyle(node).opacity === '1' && getComputedStyle(node).visibility === 'visible',
  );
}
async function scroller(page: Page) {
  const inner = page.locator('[data-reader-scroller]');
  return (await inner.count()) ? inner : page.getByRole('region', { name: 'Reading pages' });
}
export async function showReaderChrome(page: Page): Promise<void> {
  if (!(await isShown(page))) {
    await (await scroller(page)).focus();
    await page.keyboard.press('m');
  }
  await expect.poll(() => isShown(page)).toBe(true);
}
async function hidden(page: Page, baseline: boolean): Promise<void> {
  await expect
    .poll(() => chrome(page).evaluate((node) => getComputedStyle(node).opacity))
    .toBe('0');
  if (!baseline) {
    for (const node of await page.locator('[data-reader-ui]').all()) {
      await expect(node).toHaveCSS('visibility', 'hidden');
      await expect(node).toHaveCSS('pointer-events', 'none');
    }
  }
}
async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => {
    const node = document.querySelector<HTMLElement>('[aria-label="Reading pages"]')!;
    const root = document.querySelector<HTMLElement>('[data-reader-root]')!;
    const box = (value: Element) => {
      const rect = value.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    return {
      viewport: box(node),
      root: box(root),
      images: [...root.querySelectorAll('[data-page-ready]')].map(box),
      background: getComputedStyle(root).backgroundColor.match(/\d+/g)!.slice(0, 3).map(Number),
      scroll: {
        width: node.scrollWidth,
        height: node.scrollHeight,
        clientWidth: node.clientWidth,
        clientHeight: node.clientHeight,
      },
      outline: getComputedStyle(node).outline,
      shadow: getComputedStyle(node).boxShadow,
    };
  });
}
function sameGeometry(before: Snapshot, after: Snapshot) {
  expect(after.viewport).toEqual(before.viewport);
  expect(after.images).toEqual(before.images);
}
async function pixels(page: Page, geometry: Snapshot): Promise<Buffer> {
  const screenshot = await page.screenshot({ scale: 'css', animations: 'disabled' });
  const result = await page.evaluate(
    async ({ png, boxes, background }) => {
      const bytes = Uint8Array.from(atob(png), (value) => value.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let checked = 0,
        bad = 0;
      const examples: Array<{ x: number; y: number; rgba: number[] }> = [];
      for (let y = 0; y < canvas.height; y++) {
        const intervals = boxes
          .filter((box) => y + 1 > box.y && y < box.y + box.height)
          .map((box) => [
            Math.max(0, Math.floor(box.x)),
            Math.min(canvas.width, Math.ceil(box.x + box.width)),
          ])
          .sort((a, b) => a[0]! - b[0]!);
        let x = 0;
        const check = (end: number) => {
          for (; x < end; x++) {
            const offset = (y * canvas.width + x) * 4;
            checked++;
            if (
              background.some((color, index) => Math.abs(data[offset + index]! - color) > 2) ||
              data[offset + 3] !== 255
            ) {
              bad++;
              if (examples.length < 4)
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
      return { checked, bad, examples };
    },
    { png: screenshot.toString('base64'), boxes: geometry.images, background: geometry.background },
  );
  expect(result.bad, JSON.stringify(result)).toBe(0);
  return screenshot;
}
async function configure(page: Page, style: string, direction: string, fit: string) {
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
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-page-ready="2"]')).toBeAttached();
  await (await scroller(page)).focus();
  await page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
}

export async function readerLayoutMatrix(
  app: ElectronApplication,
  page: Page,
  directory: string,
  baseline = false,
  windowSizes: readonly (readonly [number, number])[] = sizes,
): Promise<void> {
  await mkdir(directory, { recursive: true });
  const measurements: unknown[] = [];
  for (const [width, height] of windowSizes) {
    await app.evaluate(
      ({ BrowserWindow }, size) => {
        const window = BrowserWindow.getAllWindows()[0]!;
        window.setFullScreen(false);
        window.unmaximize();
        window.setContentSize(size[0]!, size[1]!);
      },
      [width, height],
    );
    for (const style of ['strip', 'single', 'double', 'plus'])
      for (const direction of ['ltr', 'rtl']) {
        for (const fit of baseline ? ['screen'] : ['height', 'width', 'screen', 'original']) {
          await configure(page, style, direction, fit);
          await showReaderChrome(page);
          const before = await snapshot(page);
          const canvases = await page.locator('[data-page-ready] canvas').elementHandles();
          const decodes = await page.evaluate(
            () => performance.getEntriesByName('reader-layout:decode').length,
          );
          if (fit === 'screen')
            await page.screenshot({
              path: join(directory, `${width}x${height}-${style}-${direction}-visible.png`),
              scale: 'css',
            });
          await (await scroller(page)).focus();
          await page.keyboard.press('m');
          await hidden(page, baseline);
          const after = await snapshot(page);
          measurements.push({ width, height, style, direction, fit, before, after });
          if (baseline)
            await page.screenshot({
              path: join(directory, `${width}x${height}-${style}-${direction}-hidden.png`),
              scale: 'css',
            });
          else {
            sameGeometry(before, after);
            expect(
              await page.evaluate(
                () => performance.getEntriesByName('reader-layout:decode').length,
              ),
            ).toBe(decodes);
            expect(await page.locator('[data-page-ready] canvas').count()).toBe(canvases.length);
            for (const canvas of canvases)
              expect(await canvas.evaluate((node) => node.isConnected)).toBe(true);
            expect(after.viewport).toEqual({ x: 0, y: 0, width, height });
            if (style !== 'strip') {
              expect(after.scroll.width).toBeLessThanOrEqual(after.scroll.clientWidth);
              expect(after.scroll.height).toBeLessThanOrEqual(after.scroll.clientHeight);
            }
            const current = await page.locator('[data-page-ready="2"]').boundingBox();
            expect(current).not.toBeNull();
            if (fit === 'height') {
              expect(Math.abs(current!.y)).toBeLessThanOrEqual(1);
              expect(Math.abs(current!.y + current!.height - height)).toBeLessThanOrEqual(1);
            }
            if (fit === 'width') {
              const visible = after.images.filter(
                (box) =>
                  box.x + box.width > 0 &&
                  box.x < width &&
                  box.y + box.height > 0 &&
                  box.y < height,
              );
              expect(Math.abs(Math.min(...visible.map((box) => box.x)))).toBeLessThanOrEqual(1);
              expect(
                Math.abs(Math.max(...visible.map((box) => box.x + box.width)) - width),
              ).toBeLessThanOrEqual(1);
            }
            const screenshot = await pixels(page, after);
            if (fit === 'screen')
              await writeFile(
                join(directory, `${width}x${height}-${style}-${direction}-hidden.png`),
                screenshot,
              );
          }
        }
        if (!baseline) {
          const box = await page.getByRole('region', { name: 'Reading pages' }).boundingBox();
          await page.mouse.move(box!.x + 13, box!.y + box!.height / 2);
          await page.mouse.move(box!.x + 14, box!.y + box!.height / 2);
          await expect.poll(() => isShown(page)).toBe(true);
          await (await scroller(page)).focus();
          await hidden(page, false);
        }
      }
  }
  if (!baseline) {
    // The same full-window observation must follow native fullscreen and return to windowed bounds.
    await (await scroller(page)).focus();
    await page.keyboard.press('f');
    await expect
      .poll(() =>
        app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen()),
      )
      .toBe(true);
    await expect
      .poll(async () => {
        const box = (await snapshot(page)).viewport;
        return page.evaluate(
          (rect) =>
            rect.width === innerWidth &&
            rect.height === innerHeight &&
            rect.x === 0 &&
            rect.y === 0,
          box,
        );
      })
      .toBe(true);
    await page.keyboard.press('f');
    await expect
      .poll(() =>
        app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen()),
      )
      .toBe(false);
  }
  await writeFile(join(directory, 'measurements.json'), JSON.stringify(measurements, null, 2));
}
