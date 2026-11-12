import { createServer } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import type { UpdateChapterPatchInput } from '@nihon/api-client';
import { createCatalogState, mockCatalogApi } from '../support/catalog-api';
import { pressGamepad } from '../support/gamepad';
import { onboardedProfile } from '../support/profile';
import { showReaderChrome } from '../support/reader-layout';
const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
async function launch(profile: string) {
  await onboardedProfile(profile);
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  return electron.launch({
    args: [root],
    cwd: root,
    env: { ...env, NIHON_E2E: '1', NIHON_USER_DATA_DIR: profile },
  });
}
async function removeProfile(profile: string) {
  const path = resolve(profile);
  if (dirname(path) !== resolve(tmpdir()) || !basename(path).startsWith('nihon-reader-'))
    throw new Error('Unsafe reader test profile.');
  await rm(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
test('reader styles, directions, fits, progress, transitions and resume survive a desktop restart', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-reader-'));
  const state = createCatalogState();
  const manga = state.mangas.get(101)!;
  manga.inLibrary = true;
  manga.chapters.nodes.forEach((chapter) => {
    chapter.pageCount = 6;
    chapter.isDownloaded = false;
    chapter.isRead = false;
  });
  const updates: Array<{ id: number; patch: UpdateChapterPatchInput }> = [];
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => (body += String(chunk)));
    request.on('end', () => {
      const input = JSON.parse(body) as {
        variables: { id: number; patch: UpdateChapterPatchInput };
      };
      const chapter = manga.chapters.nodes.find((chapter) => chapter.id === input.variables.id)!;
      updates.push(input.variables);
      Object.assign(chapter, input.variables.patch);
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ data: { updateChapter: { chapter } } }));
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing fixture port.');
  const progressUrl = `http://127.0.0.1:${address.port}/progress`;
  let app: ElectronApplication | undefined;
  let failFirst = true,
    empty = false,
    removed = false;
  const errors: string[] = [];
  async function prepare(application: ElectronApplication, page: Page) {
    page.on('pageerror', (error) => errors.push(error.message));
    await mockCatalogApi(application, page, state);
    await application.evaluate((_electron, url) => {
      const original = globalThis.fetch;
      globalThis.fetch = (input, init) =>
        typeof init?.body === 'string' && init.body.includes('NihonReaderProgress')
          ? original(url, init)
          : original(input, init);
    }, progressUrl);
    await page.route('http://127.0.0.1:*/api/graphql', async (route) => {
      const body = route.request().postDataJSON() as {
        query: string;
        variables: Record<string, unknown>;
      };
      if (body.query.includes('NihonReaderContext')) {
        if (removed) {
          await route.fulfill({ json: { errors: [{ message: 'Chapter removed from source' }] } });
          return;
        }
        const chapter = manga.chapters.nodes.find((chapter) => chapter.id === body.variables.id)!;
        await route.fulfill({
          json: {
            data: {
              chapter: {
                ...chapter,
                manga: {
                  id: manga.id,
                  title: manga.title,
                  chapters: { nodes: manga.chapters.nodes },
                },
              },
            },
          },
        });
        return;
      }
      if (body.query.includes('NihonReaderPages')) {
        const id = Number((body.variables.input as { chapterId: number }).chapterId);
        const chapter = manga.chapters.nodes.find((chapter) => chapter.id === id)!;
        await route.fulfill({
          json: {
            data: {
              fetchChapterPages: {
                chapter,
                pages: empty
                  ? []
                  : Array.from(
                      { length: 6 },
                      (_, index) => `/api/v1/manga/101/chapter/${id}/page/${index}`,
                    ),
              },
            },
          },
        });
        return;
      }
      await route.fallback();
    });
    const pngs = await page.evaluate(() => {
      return [
        [320, 480],
        [320, 480],
        [760, 320],
        [320, 480],
        [240, 3200],
        [320, 480],
      ].map(([width, height], index) => {
        const canvas = document.createElement('canvas');
        canvas.width = width!;
        canvas.height = height!;
        const context = canvas.getContext('2d')!;
        context.fillStyle = ['#e9f2ff', '#f4e5c4', '#b8e2e4', '#d5c5e9', '#c9deba', '#e9cad0'][
          index
        ]!;
        context.fillRect(0, 0, width!, height!);
        context.fillStyle = '#12314c';
        context.font = '24px sans-serif';
        context.fillText(`Original test page ${index + 1}`, 18, 45);
        for (let y = 80; y < height! - 20; y += 110) {
          context.strokeStyle = '#234f70';
          context.lineWidth = 3;
          context.strokeRect(18, y, width! - 36, 85);
          context.beginPath();
          context.moveTo(28, y + 65);
          context.lineTo(width! - 28, y + 15);
          context.stroke();
        }
        return canvas.toDataURL('image/png').split(',')[1]!;
      });
    });
    await page.route('http://127.0.0.1:*/api/v1/manga/101/chapter/*/page/*', async (route) => {
      const url = new URL(route.request().url());
      const index = Number(url.pathname.split('/').at(-1));
      if (failFirst && url.pathname.includes('/1001/') && index === 0) {
        await route.fulfill({
          status: 503,
          body: 'Temporary test page failure',
          headers: { 'access-control-allow-origin': '*' },
        });
        return;
      }
      await route.fulfill({
        contentType: 'image/png',
        body: Buffer.from(pngs[index]!, 'base64'),
        headers: { 'access-control-allow-origin': '*' },
      });
    });
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
      timeout: 130000,
    });
    await expect(page.getByTestId('manga-101')).toBeVisible();
    await page
      .getByTestId('manga-101')
      .getByRole('button', { name: 'Open Starlight Stories', exact: true })
      .click();
  }
  try {
    app = await launch(profile);
    let page = await app.firstWindow();
    await prepare(app, page);
    const webgpuAvailable = await page.evaluate(async () =>
      Boolean(await navigator.gpu?.requestAdapter()),
    );
    await page.getByRole('button', { name: 'Start reading', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Retry page 1', exact: true })).toBeVisible();
    failFirst = false;
    await page.getByRole('button', { name: 'Retry page 1', exact: true }).click();
    await expect(page.locator('[data-page-ready="1"]')).toBeVisible();
    const reader = page.locator('[data-reader-root]');
    for (const [styleIndex, style] of ['single', 'double', 'plus', 'strip'].entries())
      for (const direction of ['ltr', 'rtl']) {
        await showReaderChrome(page);
        await page.getByRole('button', { name: 'Reader preferences', exact: true }).click();
        const dialog = page.getByRole('dialog', { name: 'Reader preferences' });
        await dialog.getByLabel('Reading style', { exact: true }).selectOption(style);
        await dialog.getByLabel('Reading direction', { exact: true }).selectOption(direction);
        await dialog
          .getByLabel('Image fit', { exact: true })
          .selectOption(['screen', 'width', 'height', 'original'][styleIndex]!);
        await dialog.getByLabel('Top bar mode', { exact: true }).selectOption('simple');
        await dialog
          .getByLabel('Upscaling', { exact: true })
          .selectOption(styleIndex % 2 ? 'quality' : 'fast');
        await dialog.getByLabel('Upscale sharpness', { exact: true }).fill('55');
        await dialog.getByRole('button', { name: 'Done', exact: true }).click();
        await expect(reader).toHaveAttribute('data-style', style);
        await expect(reader).toHaveAttribute('data-direction', direction);
        await page.locator('[data-reader-scroller]').focus();
        await page.keyboard.press('Home');
        await expect(page.getByTestId('reader-page')).toHaveText('1 / 6');
        await expect
          .poll(() => reader.locator('[data-page-ready="1"]').getAttribute('data-upscaler'), {
            timeout: 20000,
          })
          .toMatch(/^(webgpu|webgl|smoothing)$/);
        if (webgpuAvailable)
          await expect(reader.locator('[data-page-ready="1"]')).toHaveAttribute(
            'data-upscaler',
            'webgpu',
            { timeout: 20000 },
          );
        if (styleIndex === 0 && direction === 'ltr')
          console.log(
            '[reader graphics]',
            await reader.locator('[data-page-ready="1"]').evaluate((element) => ({
              backend: element.getAttribute('data-upscaler'),
              note: element.getAttribute('data-upscaler-note'),
            })),
          );
        const pixels = await reader
          .locator('[data-page-ready="1"] canvas')
          .last()
          .evaluate((canvas) => {
            const element = canvas as HTMLCanvasElement;
            const pixel = element
              .getContext('2d')!
              .getImageData(
                Math.floor(element.width / 2),
                Math.floor(element.height / 2),
                1,
                1,
              ).data;
            return {
              width: element.width,
              height: element.height,
              alpha: pixel[3],
              color: pixel[0]! + pixel[1]! + pixel[2]!,
            };
          });
        expect(pixels.width).toBeGreaterThan(0);
        expect(pixels.height).toBeGreaterThan(0);
        expect(pixels.alpha).toBe(255);
        expect(pixels.color).toBeGreaterThan(100);
        if (style === 'double')
          await expect
            .poll(() =>
              reader
                .locator('[data-pair-page]')
                .evaluateAll((nodes) =>
                  nodes.map((node) => Number(node.getAttribute('data-pair-page'))),
                ),
            )
            .toEqual(direction === 'rtl' ? [2, 1] : [1, 2]);
        await page.keyboard.press(
          style === 'strip' ? 'Space' : direction === 'ltr' ? 'ArrowRight' : 'ArrowLeft',
        );
        await expect(page.getByTestId('reader-page')).not.toHaveText('1 / 6');
        if (style === 'double') {
          await page.keyboard.press(direction === 'ltr' ? 'ArrowRight' : 'ArrowLeft');
          await expect(page.getByTestId('reader-page')).toHaveText('4 / 6');
        }
      }
    await page.keyboard.press('g');
    await page.keyboard.press('+');
    await expect(reader).toHaveAttribute('data-zoom', '1.25');
    await page.keyboard.press('0');
    await page.getByRole('button', { name: 'Reader preferences', exact: true }).click();
    const settings = page.getByRole('dialog', { name: 'Reader preferences' });
    await settings.getByLabel('Reading style', { exact: true }).selectOption('single');
    await settings.getByLabel('Reading direction', { exact: true }).selectOption('ltr');
    await settings.getByRole('checkbox', { name: 'Use preferences only for this manga' }).check();
    await settings.getByRole('button', { name: 'Done', exact: true }).click();
    const readingPane = page.locator('[data-reader-scroller]');
    await readingPane.focus();
    await page.keyboard.press('Home');
    const bounds = await readingPane.boundingBox();
    if (!bounds) throw new Error('Reading viewport missing.');
    await readingPane.click({ position: { x: bounds.width * 0.9, y: bounds.height * 0.5 } });
    await expect(page.getByTestId('reader-page')).toHaveText('2 / 6');
    await page.mouse.wheel(0, 180);
    await expect(page.getByTestId('reader-page')).toHaveText('3 / 6');
    await readingPane.dblclick({ position: { x: bounds.width * 0.5, y: bounds.height * 0.5 } });
    await expect(reader).toHaveAttribute('data-zoom', '2.00');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('reader-page')).toHaveText('3 / 6');
    await expect
      .poll(() => readingPane.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => readingPane.evaluate((element) => element.scrollLeft)).toBe(0);
    await pressGamepad(page, 15);
    await expect(page.getByTestId('reader-page')).toHaveText('3 / 6');
    await expect
      .poll(() => readingPane.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
    await pressGamepad(page, 14);
    await expect.poll(() => readingPane.evaluate((element) => element.scrollLeft)).toBe(0);
    await page.mouse.move(bounds.x + bounds.width * 0.6, bounds.y + bounds.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(bounds.x + bounds.width * 0.3, bounds.y + bounds.height * 0.5, {
      steps: 4,
    });
    await page.mouse.up();
    await expect
      .poll(() => readingPane.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(0);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -100);
    await page.keyboard.up('Control');
    await expect(reader).toHaveAttribute('data-zoom', '2.20');
    await page.keyboard.press('0');
    await page.keyboard.press('f');
    await expect
      .poll(() =>
        app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen()),
      )
      .toBe(true);
    await page.keyboard.press('f');
    await expect
      .poll(() =>
        app!.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.isFullScreen()),
      )
      .toBe(false);
    await page.keyboard.press('End');
    await expect(page.locator('[data-page-ready="6"]')).toBeVisible();
    await expect.poll(() => manga.chapters.nodes[0]?.isRead).toBe(true);
    expect(manga.chapters.nodes[1]?.isRead).toBe(false);
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('region', { name: 'Chapter transition' })).toBeVisible();
    await page.getByRole('button', { name: 'Next chapter', exact: true }).click();
    await expect(reader).toContainText('Across the sky');
    await expect(page.getByTestId('reader-page')).toHaveText('1 / 6');
    await pressGamepad(page, 0);
    await expect(page.getByTestId('reader-page')).toHaveText('2 / 6');
    await pressGamepad(page, 7);
    await expect(reader).toHaveAttribute('data-zoom', '1.15');
    await page.keyboard.press('0');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-page-ready="3"]')).toBeVisible();
    await expect.poll(() => manga.chapters.nodes[1]?.lastPageRead).toBe(2);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-page-ready="4"]')).toBeVisible();
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.setSize(1100, 800));
    await expect(page.getByTestId('reader-page')).toHaveText('4 / 6');
    // Close before the debounce elapses: main must flush the queued page before Java stops.
    await app.close();
    app = undefined;
    expect(manga.chapters.nodes[1]?.lastPageRead).toBe(3);
    app = await launch(profile);
    page = await app.firstWindow();
    await prepare(app, page);
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(page.getByTestId('reader-page')).toHaveText('4 / 6');
    await expect(page.locator('[data-reader-root]')).toHaveAttribute('data-style', 'single');
    await page.screenshot({ path: test.info().outputPath('reader.png'), fullPage: true });
    await page.getByRole('button', { name: 'Back to manga', exact: true }).click();
    await expect(page.locator('[data-reader-root]')).toHaveCount(0);
    empty = true;
    await page.getByRole('button', { name: 'Resume', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'No pages in this chapter' })).toBeVisible();
    removed = true;
    await page.getByRole('button', { name: 'Retry chapter', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Chapter unavailable' })).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('Chapter removed');
    expect(updates.length).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  } finally {
    await app?.close();
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await removeProfile(profile);
  }
});
