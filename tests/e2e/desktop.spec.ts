import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { onboardedProfile } from '../support/profile';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, _electron as electron } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { SUWAYOMI_VERSION } from '../../apps/desktop/src/main/suwayomi/config';
import { testArchivePath } from '../support/runtime';
import { sineWaveWav, writeKhsFixtures } from '../../packages/audio/src/importer/test-fixtures';
import { bluePng } from '../support/media';
import type { PackManifest } from '../../packages/audio/src/manifest';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));

async function removeProfile(profile: string): Promise<void> {
  const target = resolve(profile);
  if (
    dirname(target) !== resolve(tmpdir()) ||
    !/^nihon-(smoke|preferences|crash|audio)-/.test(basename(target))
  ) {
    throw new Error('Refusing to remove a directory outside the isolated test profiles.');
  }
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

async function launch(profile: string, cold = false): Promise<ElectronApplication> {
  await onboardedProfile(profile);
  const env: Record<string, string> = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  env.NIHON_E2E = '1';
  env.NIHON_USER_DATA_DIR = profile;
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  if (cold) {
    delete env.NIHON_TEST_RESOURCES_DIR;
    env.NIHON_TEST_ARCHIVE = testArchivePath();
  }
  return electron.launch({ args: [root], cwd: root, env });
}

async function openMenu(page: Page, name: string): Promise<void> {
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('button', { name, exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
}

async function waitForReady(page: Page): Promise<void> {
  await expect
    .poll(
      async () =>
        page.evaluate(async () => (await window.nihon?.suwayomi.getStatus())?.state ?? 'loading'),
      { timeout: 130_000 },
    )
    .toBe('ready');
}

async function enterMenu(page: Page): Promise<void> {
  await waitForReady(page);
  if (await page.getByRole('button', { name: 'Open main menu', exact: true }).isVisible())
    await page.getByRole('button', { name: 'Open main menu', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible();
}

async function waitUntilGone(pid: number): Promise<void> {
  await expect
    .poll(
      () => {
        try {
          process.kill(pid, 0);
          return true;
        } catch {
          return false;
        }
      },
      { timeout: 15_000, message: `Managed process ${pid} should have exited` },
    )
    .toBe(false);
}

async function controllerButton(page: Page, button: number): Promise<void> {
  await page.bringToFront();
  // Native window focus settles asynchronously; the real poller ignores background windows.
  await expect
    .poll(() => page.evaluate(() => document.hasFocus()), {
      message: 'The desktop window must have focus before sending a controller button',
    })
    .toBe(true);
  await page.evaluate(async (index) => {
    type TestPad = { buttons: Array<{ pressed: boolean; touched: boolean; value: number }> };
    const local = globalThis as typeof globalThis & { nihonTestPad?: TestPad };
    if (!local.nihonTestPad) {
      const pad = {
        id: 'Nihon generated test controller',
        index: 0,
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        timestamp: performance.now(),
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
      };
      local.nihonTestPad = pad;
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] });
    }
    const pressed = local.nihonTestPad.buttons[index];
    if (!pressed) throw new Error('Invalid generated controller button.');
    pressed.pressed = true;
    pressed.value = 1;
    await new Promise<void>((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => done())),
    );
    pressed.pressed = false;
    pressed.value = 0;
    await new Promise<void>((done) =>
      requestAnimationFrame(() => requestAnimationFrame(() => done())),
    );
  }, button);
}

test('built Electron provisions a cold runtime and opens the live service and menu shell', async () => {
  const testInfo = test.info();
  const profile = await mkdtemp(join(tmpdir(), 'nihon-smoke-'));
  let app: ElectronApplication | undefined;
  let javaPid: number | undefined;
  let guardianPid: number | undefined;
  try {
    app = await launch(profile, true);
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await expect(page).toHaveTitle('Nihon');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Preparing your reading space',
    );
    await page.screenshot({ path: testInfo.outputPath('boot.png'), fullPage: true });
    await waitForReady(page);
    await page.getByRole('button', { name: 'Open service diagnostics' }).click();
    await expect(page.getByTestId('server-version')).toContainText(SUWAYOMI_VERSION);
    await expect(page.getByTestId('installed-extensions-count')).toHaveText('0');
    await expect(page.getByTestId('sources-count')).toHaveText('1');
    const service = await page.evaluate(() => window.nihon.suwayomi.getStatus());
    javaPid = service.pid;
    guardianPid = service.guardianPid;
    await page.getByRole('button', { name: 'Show diagnostics', exact: true }).click();
    await expect(
      page.getByRole('region', { name: 'Service diagnostics', exact: true }),
    ).toContainText('GraphQL is ready');
    await page.getByRole('button', { name: 'Hide diagnostics', exact: true }).click();
    await page.screenshot({ path: testInfo.outputPath('server-ready.png'), fullPage: true });
    await enterMenu(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await expect(
      page.getByRole('navigation', { name: 'Main menu' }).getByRole('button'),
    ).toHaveCount(7);
    const info = await page.evaluate(() => window.nihon.app.getInfo());
    expect(info).toMatchObject({ name: 'Nihon', version: '0.1.0-dev.0', milestone: 'M8' });
    expect(info.platform).toBe(process.platform);

    const rendererGlobals = await page.evaluate(() => ({
      require: typeof require,
      process: typeof process,
      bridgeKeys: Object.keys(window.nihon).sort(),
    }));
    expect(rendererGlobals).toEqual({
      require: 'undefined',
      process: 'undefined',
      bridgeKeys: [
        'app',
        'backups',
        'downloads',
        'library',
        'packs',
        'reader',
        'repositories',
        'suwayomi',
        'window',
      ],
    });
    expect(
      await app.evaluate(({ BrowserWindow }) =>
        BrowserWindow.getAllWindows()[0]?.webContents.getType(),
      ),
    ).toBe('window');
    await expect
      .poll(() =>
        app!.evaluate(({ BrowserWindow }) => {
          const window = BrowserWindow.getAllWindows()[0];
          if (!window) throw new Error('No desktop window.');
          return window.isVisible();
        }),
      )
      .toBe(true);

    await page.screenshot({ path: testInfo.outputPath('library.png'), fullPage: true });
    const menu = page.getByRole('navigation', { name: 'Main menu' });
    await menu.getByRole('button', { name: 'Library', exact: true }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('button', { name: 'Browse', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Browse.');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await expect(menu.getByRole('button', { name: 'Library', exact: true })).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(menu.getByRole('button', { name: 'Settings', exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    await page
      .getByRole('tablist', { name: 'Settings sections' })
      .getByRole('tab', { name: 'Theme', exact: true })
      .click();
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeVisible();

    for (const name of ['Updates', 'History', 'Downloads']) {
      await openMenu(page, name);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
    }
    await openMenu(page, 'Extensions');
    await expect(
      page.getByText('Add a repository URL to see extensions', { exact: true }),
    ).toBeVisible();
    await openMenu(page, 'Settings');
    await page
      .getByRole('tablist', { name: 'Settings sections' })
      .getByRole('tab', { name: 'About', exact: true })
      .click();
    await expect(page.getByText('v0.1.0-dev.0', { exact: true })).toBeVisible();

    // A renderer cannot open an external browser window through Electron.
    await page.evaluate(() => {
      window.open('https://example.com/');
    });
    expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(1);
    const csp = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(errors).toEqual([]);
  } finally {
    await app?.close();
    if (javaPid) await waitUntilGone(javaPid);
    if (guardianPid) await waitUntilGone(guardianPid);
    await removeProfile(profile);
  }
});

test('appearance survives a full desktop restart and supports the minimum window', async () => {
  const testInfo = test.info();
  const profile = await mkdtemp(join(tmpdir(), 'nihon-preferences-'));
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    let page = await app.firstWindow();
    await enterMenu(page);
    await openMenu(page, 'Settings');
    await page
      .getByRole('tablist', { name: 'Settings sections' })
      .getByRole('tab', { name: 'Theme', exact: true })
      .click();
    await page.getByRole('switch', { name: 'Simple mode' }).click();
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeChecked();
    const slider = page.getByRole('slider', { name: 'Interface scale' });
    await slider.focus();
    await page.keyboard.press('End');
    await expect(slider).toHaveValue('150');
    await app.close();
    app = undefined;

    app = await launch(profile);
    page = await app.firstWindow();
    await enterMenu(page);
    await openMenu(page, 'Settings');
    await page
      .getByRole('tablist', { name: 'Settings sections' })
      .getByRole('tab', { name: 'Theme', exact: true })
      .click();
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeChecked();
    await expect(page.getByRole('slider', { name: 'Interface scale' })).toHaveValue('150');
    await app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.setSize(1024, 720);
    });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('switch', { name: 'Simple mode' }).scrollIntoViewIfNeeded();
    await expect(page.getByRole('switch', { name: 'Simple mode' })).toBeInViewport();
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('body *')]
        .filter((element) => element.getBoundingClientRect().right > innerWidth + 1)
        .slice(0, 12)
        .map((element) => ({
          tag: element.tagName,
          className: element.className,
          right: element.getBoundingClientRect().right,
          width: element.getBoundingClientRect().width,
          text: element.textContent?.slice(0, 70),
        })),
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      JSON.stringify(overflow),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath('settings-150-percent.png'),
      fullPage: true,
    });
    // Esc and arrow navigation remain usable after scaling and a restart.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Browse.');
  } finally {
    await app?.close();
    await removeProfile(profile);
  }
});

test('a forcibly terminated Electron main process leaves no Java or guardian orphan', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-crash-'));
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    const page = await app.firstWindow();
    await waitForReady(page);
    const status = await page.evaluate(() => window.nihon.suwayomi.getStatus());
    const mainPid = await app.evaluate(() => process.pid);
    // Terminate only the known main process; the independently running guardian must clean Java.
    process.kill(mainPid, 'SIGKILL');
    await waitUntilGone(status.pid!);
    await waitUntilGone(status.guardianPid!);
  } finally {
    await app?.close().catch(() => undefined);
    await removeProfile(profile);
  }
});

test('a generated personal pack plays, maps sounds, displays wallpaper and persists volume', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-audio-'));
  const source = join(profile, 'generated-source');
  let app: ElectronApplication | undefined;
  try {
    await writeKhsFixtures(source);
    await mkdir(join(source, 'music'), { recursive: true });
    await mkdir(join(source, 'wall'), { recursive: true });
    await writeFile(join(source, 'music/menu.wav'), sineWaveWav(3, 220, 16000));
    await writeFile(join(source, 'wall/global.png'), bluePng());
    execFileSync(process.execPath, ['scripts/pack-import.mjs', source, '--name', 'Test Pack'], {
      cwd: root,
      env: { ...process.env, NIHON_USER_DATA_DIR: profile },
      stdio: 'pipe',
    });
    const manifestPath = join(profile, 'packs/Test Pack/manifest.json');
    const initial = JSON.parse(await readFile(manifestPath, 'utf8')) as PackManifest;
    expect(initial.sfx.confirm).not.toBe(initial.sfx.error);
    expect(initial.sfx.pageTurn).toBeUndefined();
    app = await launch(profile);
    let page = await app.firstWindow();
    await enterMenu(page);
    await openMenu(page, 'Settings');
    await page
      .getByRole('tablist', { name: 'Settings sections' })
      .getByRole('tab', { name: 'Audio', exact: true })
      .click();
    await page.getByLabel('Audio pack', { exact: true }).selectOption('Test Pack');
    await expect(page.getByText('Test Pack is ready.', { exact: true })).toBeVisible();
    await page.getByText('Audio diagnostics', { exact: true }).click();
    const diagnostics = page.getByTestId('audio-diagnostics');
    await expect
      .poll(async () => JSON.parse(await diagnostics.innerText()).decodedSfx as number)
      .toBe(6);
    await expect
      .poll(async () => JSON.parse(await diagnostics.innerText()).unlocked as boolean)
      .toBe(true);
    await expect
      .poll(async () => JSON.parse(await diagnostics.innerText()).activeMusicTrack as string | null)
      .toBeTruthy();
    await expect(page.getByTestId('experience-backdrop')).toHaveAttribute(
      'data-wallpaper',
      initial.wallpapers.global!,
    );
    await page.getByRole('tab', { name: 'Sound Mapper', exact: true }).click();
    await expect(page.getByRole('tabpanel', { name: 'Sound Mapper' })).toBeVisible();
    await page.getByLabel(`Assign ${initial.sfx.confirm}`).selectOption('sfx:error');
    await page.getByRole('button', { name: 'Save mapping', exact: true }).click();
    await expect(
      page.getByText('Sound mapping saved. Your media files were not changed.'),
    ).toBeVisible();
    const changed = JSON.parse(await readFile(manifestPath, 'utf8')) as PackManifest;
    expect(changed.sfx.error).toBe(initial.sfx.confirm);
    expect(changed.sfx.cursorMove).toBe(initial.sfx.cursorMove);
    await page.getByLabel('Event to test').selectOption('error');
    await page.getByRole('button', { name: 'Test event', exact: true }).click();
    await expect
      .poll(async () => JSON.parse(await diagnostics.innerText()).lastPlayed as string)
      .toBe('error');
    await page
      .getByRole('tablist', { name: 'Audio sections' })
      .getByRole('tab', { name: 'Audio', exact: true })
      .click();
    const music = page.getByRole('slider', { name: 'Music volume', exact: true });
    await music.focus();
    await page.keyboard.press('Home');
    for (let step = 0; step < 30; step += 1) await page.keyboard.press('ArrowRight');
    await expect(music).toHaveValue('30');
    await page.getByLabel('page-turn sound', { exact: true }).check();
    await page.screenshot({ path: test.info().outputPath('sound-settings.png'), fullPage: true });
    const analysis = JSON.parse(
      await readFile(join(profile, 'packs/Test Pack/.analysis.json'), 'utf8'),
    ) as { files: Record<string, unknown> };
    expect(Object.keys(analysis.files)).toHaveLength(6);
    await app.close();
    app = undefined;
    app = await launch(profile);
    page = await app.firstWindow();
    await enterMenu(page);
    await openMenu(page, 'Settings');
    await page
      .getByRole('tablist', { name: 'Settings sections' })
      .getByRole('tab', { name: 'Audio', exact: true })
      .click();
    await expect(page.getByLabel('Audio pack', { exact: true })).toHaveValue('Test Pack');
    await expect(page.getByRole('slider', { name: 'Music volume', exact: true })).toHaveValue('30');
    await expect(page.getByLabel('page-turn sound', { exact: true })).toBeChecked();
    await expect(page.getByTestId('experience-backdrop')).toHaveAttribute(
      'data-wallpaper',
      initial.wallpapers.global!,
    );
    await page.getByRole('button', { name: 'Component gallery', exact: true }).click();
    await expect(page).toHaveURL(/#\/demo$/);
    await expect(page.getByRole('heading', { name: 'Component gallery' })).toBeVisible();
  } finally {
    await app?.close();
    await removeProfile(profile);
  }
});

test('standard gamepad navigation opens commands, switches tabs and closes the gallery', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-audio-'));
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    const page = await app.firstWindow();
    await enterMenu(page);
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.focus());
    const menu = page.getByRole('navigation', { name: 'Main menu' });
    await menu.getByRole('button', { name: 'Library', exact: true }).focus();
    await controllerButton(page, 13);
    await expect(menu.getByRole('button', { name: 'Browse', exact: true })).toBeFocused();
    await controllerButton(page, 0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Browse.');
    await expect(page.locator('html')).toHaveAttribute('data-input-device', 'gamepad');
    await controllerButton(page, 1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library.');
    await openMenu(page, 'Settings');
    await page
      .getByRole('tablist', { name: 'Settings sections' })
      .getByRole('tab', { name: 'Audio', exact: true })
      .click();
    await page
      .getByRole('tablist', { name: 'Audio sections' })
      .getByRole('tab', { name: 'Audio', exact: true })
      .focus();
    await controllerButton(page, 5);
    await expect(page.getByRole('tab', { name: 'Sound Mapper', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await controllerButton(page, 1);
    await expect(
      page
        .getByRole('tablist', { name: 'Audio sections' })
        .getByRole('tab', { name: 'Audio', exact: true }),
    ).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('button', { name: 'Component gallery', exact: true }).click();
    await controllerButton(page, 1);
    await expect(page).not.toHaveURL(/#\/demo$/);
  } finally {
    await app?.close();
    await removeProfile(profile);
  }
});
