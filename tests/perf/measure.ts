// Real elapsed-time measurements; fixtures contain only generated artwork and metadata.
import { createServer } from 'node:http';
import { cp, mkdir, mkdtemp, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { _electron as electron, expect } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { createCatalogState, mockCatalogApi } from '../support/catalog-api';
import { bluePng } from '../support/media';
import type { UpdateChapterPatchInput } from '@nihon/api-client';

const [rootArg, outputArg, phase = 'before', minutesArg = '30'] = process.argv.slice(2);
if (!rootArg || !outputArg) throw new Error('Pass repository root and output JSON path.');
if (!process.env.NIHON_TEST_RESOURCES_DIR)
  throw new Error('Set NIHON_TEST_RESOURCES_DIR to a verified pre-provisioned distribution.');
const root = resolve(rootArg),
  output = resolve(outputArg);
const duration = Number(minutesArg) * 60_000;
if (!Number.isFinite(duration) || duration < 60_000)
  throw new Error('Invalid measurement duration.');
const profile = await mkdtemp(join(tmpdir(), 'nihon-perf-'));
const snapshot = await mkdtemp(join(tmpdir(), 'nihon-perf-app-'));
const buildSource = process.env.NIHON_PERF_SOURCE ?? root;
for (const name of ['dist', 'dist-electron']) {
  await cp(join(buildSource, 'apps/desktop', name), join(snapshot, 'apps/desktop', name), {
    recursive: true,
  });
}
await mkdir(join(snapshot, 'node_modules/@electron-internal'), { recursive: true });
await cp(
  join(root, 'node_modules/@electron-internal/extract-zip'),
  join(snapshot, 'node_modules/@electron-internal/extract-zip'),
  { recursive: true },
);
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as {
  name: string;
  version: string;
  main: string;
  type: string;
};
await writeFile(
  join(snapshot, 'package.json'),
  JSON.stringify({ name: pkg.name, version: pkg.version, main: pkg.main, type: pkg.type }),
);
await writeFile(
  join(profile, 'app-settings.json'),
  JSON.stringify({ version: 1, onboardingComplete: true }),
);
const state = createCatalogState(),
  manga = state.mangas.get(101)!;
manga.inLibrary = true;
manga.chapters.nodes.forEach((chapter) => {
  chapter.pageCount = 24;
  chapter.isDownloaded = false;
  chapter.isRead = false;
});
const progress = createServer((request, response) => {
  let body = '';
  request.on('data', (chunk) => (body += String(chunk)));
  request.on('end', () => {
    const input = JSON.parse(body) as { variables: { id: number; patch: UpdateChapterPatchInput } };
    const chapter = manga.chapters.nodes.find((c) => c.id === input.variables.id)!;
    Object.assign(chapter, input.variables.patch);
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ data: { updateChapter: { chapter } } }));
  });
});
await new Promise<void>((done) => progress.listen(0, '127.0.0.1', done));
const address = progress.address();
if (!address || typeof address === 'string') throw new Error('Missing progress address');
const progressUrl = `http://127.0.0.1:${address.port}/progress`;
const errors: string[] = [];
const consoleErrors: string[] = [];
const exploratoryConsoleErrors: string[] = [];
let exploring = false;
const owned: Array<{ pid: number; guardianPid: number }> = [];
let app: ElectronApplication | undefined;
const result: Record<string, unknown> = {
  phase,
  profile,
  snapshot,
  started: new Date().toISOString(),
  durationMinutes: Number(minutesArg),
  runtime: 'v2.4.2366 pre-provisioned JRE; network download excluded',
  errors,
  consoleErrors,
  exploratoryConsoleErrors,
};
const save = async () => {
  await writeFile(output + '.tmp', JSON.stringify(result, null, 2));
  await rename(output + '.tmp', output);
};
async function launch() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter((x): x is [string, string] => typeof x[1] === 'string'),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  const start = Date.now();
  app = await electron.launch({
    args: [snapshot],
    cwd: snapshot,
    env: { ...env, NIHON_E2E: '1', NIHON_USER_DATA_DIR: profile },
  });
  const page = await app.firstWindow();
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
      if (exploring) exploratoryConsoleErrors.push(message.text());
    }
  });
  await mockCatalogApi(app, page, state);
  await page.route(/http:\/\/127\.0\.0\.1:\d+\/api\/v1\/(?:extension|source)\/icon\//, (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: bluePng(),
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await app.evaluate((_electron, url) => {
    const original = globalThis.fetch;
    globalThis.fetch = (input, init) =>
      typeof init?.body === 'string' && init.body.includes('NihonReaderProgress')
        ? original(url, init)
        : original(input, init);
  }, progressUrl);
  await page.route('http://127.0.0.1:*/api/graphql', async (route) => {
    const body = route.request().postDataJSON() as {
      query: string;
      variables: { id: number; input: { chapterId: number } };
    };
    if (body.query.includes('NihonReaderContext')) {
      const chapter = manga.chapters.nodes.find((c) => c.id === body.variables.id)!;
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
      const chapter = manga.chapters.nodes.find((c) => c.id === body.variables.input.chapterId)!;
      await route.fulfill({
        json: {
          data: {
            fetchChapterPages: {
              chapter,
              pages: Array.from(
                { length: 24 },
                (_, i) => `/api/v1/manga/101/chapter/${chapter.id}/page/${i}`,
              ),
            },
          },
        },
      });
      return;
    }
    await route.fallback();
  });
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 6000;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#dfeafb';
    c.fillRect(0, 0, 600, 6000);
    c.fillStyle = '#173452';
    c.font = '30px sans-serif';
    c.fillText('Original performance fixture', 20, 50);
    for (let y = 90; y < 5900; y += 180) {
      c.strokeStyle = '#246685';
      c.lineWidth = 4;
      c.strokeRect(25, y, 550, 150);
      c.beginPath();
      c.moveTo(40, y + 130);
      c.lineTo(550, y + 20);
      c.stroke();
    }
    return canvas.toDataURL('image/png').split(',')[1]!;
  });
  await page.route('http://127.0.0.1:*/api/v1/manga/101/chapter/*/page/*', (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(png, 'base64'),
      headers: { 'access-control-allow-origin': '*' },
    }),
  );
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
    timeout: 130000,
  });
  const interactiveMs = Date.now() - start;
  const timing = await page.evaluate(async () => ({
    paint: performance
      .getEntriesByType('paint')
      .map((x) => ({ name: x.name, ms: performance.timeOrigin + x.startTime })),
    status: await window.nihon.suwayomi.getStatus(),
  }));
  await writeFile(output.replace(/\.json$/, '.connection.json'), JSON.stringify(timing.status));
  if (timing.status.pid && timing.status.guardianPid)
    owned.push({ pid: timing.status.pid, guardianPid: timing.status.guardianPid });
  const marker = await stat(join(profile, 'suwayomi/connection.json'));
  return {
    page,
    startup: {
      interactiveMs,
      firstPaintMs:
        (timing.paint.find((x) => x.name === 'first-contentful-paint')?.ms ?? start) - start,
      serverReadyObservedMs: interactiveMs,
      serverReadyMs: marker.mtimeMs - start,
      status: timing.status,
    },
  };
}
async function memory(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap = await cdp.send('Runtime.getHeapUsage');
  await cdp.detach();
  const processes = await app!.evaluate(({ app }) =>
    app
      .getAppMetrics()
      .map((x) => ({ type: x.type, workingSetKiB: x.memory.workingSetSize, pid: x.pid })),
  );
  return {
    elapsedMs: Date.now() - measurementStart,
    heapUsedBytes: heap.usedSize,
    electronWorkingSetKiB: processes.reduce((a, p) => a + p.workingSetKiB, 0),
    processes,
  };
}
let measurementStart = Date.now();
try {
  let { page, startup } = await launch();
  result.cold = startup;
  await save();
  if (process.env.NIHON_PERF_STARTUP_ONLY === '1') {
    await app!.close();
    app = undefined;
    ({ page, startup } = await launch());
    result.warm = startup;
    result.finished = new Date().toISOString();
    await save();
  } else {
    const menu = page.getByRole('navigation', { name: 'Main menu' });
    await menu.getByRole('button', { name: 'Settings', exact: true }).click();
    if (phase === 'after')
      await page
        .getByRole('tablist', { name: 'Settings sections' })
        .getByRole('tab', { name: 'Audio', exact: true })
        .click();
    else if (await page.getByRole('tab', { name: 'Audio', exact: true }).count())
      await page.getByRole('tab', { name: 'Audio', exact: true }).click();
    await page.getByLabel('Master volume', { exact: true }).fill('0');
    await menu.getByRole('button', { name: 'Library', exact: true }).click();
    await page
      .getByTestId('manga-101')
      .getByRole('button', { name: 'Open Starlight Stories', exact: true })
      .click();
    async function openReader() {
      await page.getByRole('button', { name: /^(Start reading|Resume reading|Resume)$/ }).click();
      await expect(page.locator('[data-page-ready="1"]')).toBeVisible({ timeout: 20000 });
    }
    await openReader();
    await page.getByRole('button', { name: 'Reader preferences', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Reader preferences' });
    await dialog.getByLabel('Reading style', { exact: true }).selectOption('strip');
    await dialog.getByLabel('Image fit', { exact: true }).selectOption('width');
    await dialog.getByLabel('Top bar mode', { exact: true }).selectOption('simple');
    await dialog.getByLabel('Upscaling', { exact: true }).selectOption('off');
    await dialog.getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('region', { name: 'Reading pages' }).focus();
    result.scroll = await page.evaluate(async () => {
      const area = document.querySelector<HTMLElement>('[aria-label="Reading pages"]')!;
      const times: number[] = [];
      let previous = performance.now();
      const start = previous;
      await new Promise<void>((done) => {
        function frame(now: number) {
          times.push(now - previous);
          previous = now;
          area.scrollTop += 18;
          if (now - start < 5000) requestAnimationFrame(frame);
          else done();
        }
        requestAnimationFrame(frame);
      });
      const sorted = times.slice().sort((a, b) => a - b);
      return {
        frames: times.length,
        elapsedMs: previous - start,
        fps: times.length / ((previous - start) / 1000),
        p95FrameMs: sorted[Math.floor(sorted.length * 0.95)],
        visibility: document.visibilityState,
        focused: document.hasFocus(),
      };
    });
    await page.getByRole('button', { name: 'Back to manga', exact: true }).click();
    await expect(page.locator('[data-reader-root]')).toHaveCount(0);
    measurementStart = Date.now();
    const leak = [];
    leak.push(await memory(page));
    for (let i = 0; i < 20; i++) {
      await openReader();
      await page.waitForTimeout(200);
      await page.getByRole('button', { name: 'Back to manga', exact: true }).click();
      await expect(page.locator('[data-reader-root]')).toHaveCount(0);
      if ((i + 1) % 5 === 0) leak.push({ cycle: i + 1, ...(await memory(page)) });
    }
    result.readerCycles = leak;
    await save();
    await page.getByRole('button', { name: 'Back to collection', exact: true }).click();
    measurementStart = Date.now();
    exploring = true;
    const samples = [];
    let cycle = 0;
    while (Date.now() - measurementStart < duration) {
      for (const name of [
        'Library',
        'Browse',
        'Updates',
        'History',
        'Downloads',
        'Extensions',
        'Settings',
      ]) {
        await menu.getByRole('button', { name, exact: true }).click();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
        await page.waitForTimeout(1000);
      }
      if (cycle++ % 4 === 0) {
        samples.push(await memory(page));
        result.memory = samples;
        result.exploratoryElapsedMs = Date.now() - measurementStart;
        await save();
        console.log(
          `${phase}: ${Math.round((Date.now() - measurementStart) / 60000)} min; heap ${Math.round(samples.at(-1)!.heapUsedBytes / 1048576)} MiB`,
        );
      }
      await page.waitForTimeout(8000);
    }
    exploring = false;
    const finalMemory = await memory(page);
    result.memoryAfterRun = finalMemory;
    if (Number(minutesArg) >= 30) result.memoryAfter30Minutes = finalMemory;
    await app!.close();
    app = undefined;
    ({ page, startup } = await launch());
    result.warm = startup;
    await page.screenshot({ path: output.replace(/\.json$/, '.png') });
    result.finished = new Date().toISOString();
    await save();
  }
  console.log(`Completed ${phase}: ${output}`);
} catch (error) {
  result.failure = String(error);
  await save();
  throw error;
} finally {
  await app?.close();
  const cleanup = [];
  for (const entry of owned)
    for (const pid of [entry.pid, entry.guardianPid]) {
      const alive = () => {
        try {
          process.kill(pid, 0);
          return true;
        } catch {
          return false;
        }
      };
      const deadline = Date.now() + 15000;
      while (alive() && Date.now() < deadline)
        await new Promise<void>((done) => setTimeout(done, 100));
      cleanup.push({ pid, gone: !alive() });
    }
  result.processCleanup = cleanup;
  await save();
  if (cleanup.some((entry) => !entry.gone)) process.exitCode = 1;
  await new Promise<void>((done) => progress.close(() => done()));
}
