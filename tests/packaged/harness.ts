import { createHash } from 'node:crypto';
import { execFile, spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { access, copyFile, lstat, mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { _electron, chromium, expect } from '@playwright/test';
import { createPackage } from '@electron/asar';
import type { Browser, ElectronApplication, Page } from '@playwright/test';
import type { SuwayomiStatus } from '../../apps/desktop/src/shared/suwayomi';
import { sineWaveWav } from '../../packages/audio/src/importer/test-fixtures';
import { bluePng } from '../support/media';
import { discoverOwned, liveOwned } from '../support/process-ownership';
import type { ProcessRecord } from '../support/process-ownership';
import { getSuwayomiAsset } from '../../apps/desktop/src/main/suwayomi/config';

const execute = promisify(execFile);
export const root = resolve(import.meta.dirname, '../..');
export type Variant = 'online' | 'offline';
export type Kind = 'setup' | 'portable';
export const exists = (path: string) =>
  access(path).then(
    () => true,
    () => false,
  );
export const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
export async function hash(path: string): Promise<string> {
  const digest = createHash('sha256');
  for await (const bytes of createReadStream(path)) digest.update(bytes);
  return digest.digest('hex');
}
export async function powershell(script: string): Promise<string> {
  return (
    await execute('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024,
    })
  ).stdout.trim();
}
export async function run(
  executable: string,
  args: string[],
  env: Record<string, string>,
): Promise<void> {
  const started = Date.now();
  // NSIS requires its unquoted /D= argument LAST, even when that path contains spaces.
  const result = spawn(executable, args, {
    argv0: `"${executable}"`,
    env,
    windowsHide: true,
    stdio: 'ignore',
    windowsVerbatimArguments: true,
  });
  const tracker = {
    launchedAt: started,
    owned: new Set(result.pid ? [result.pid] : []),
    identities: new Map<number, number>(),
  };
  const recorded = collectOwned(tracker).catch(() => undefined);
  await new Promise<void>((done, reject) => {
    const timeout = setTimeout(() => {
      if (result.pid) {
        void recorded
          .then(() => stopOwned(tracker))
          .catch(() => undefined)
          .finally(() => reject(new Error('Native command timed out.')));
      } else reject(new Error('Native command timed out.'));
    }, 180_000);
    result.once('error', (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    result.once('exit', (code) => {
      clearTimeout(timeout);
      if (code === 0) done();
      else reject(new Error(`${basename(executable)} exited ${code}.`));
    });
  });
}
export interface Profile {
  envelope: string;
  path: string;
  env: Record<string, string>;
}
export async function profile(): Promise<Profile> {
  const envelope = await mkdtemp(join(tmpdir(), 'nihon-packaged-smoke-'));
  const path = join(envelope, 'data');
  const env = Object.fromEntries(
    Object.entries(process.env).filter((v): v is [string, string] => typeof v[1] === 'string'),
  );
  Object.assign(env, {
    NIHON_PACKAGED_TEST: '1',
    NIHON_USER_DATA_DIR: path,
    USERPROFILE: join(envelope, 'user'),
    APPDATA: join(envelope, 'user/AppData/Roaming'),
    LOCALAPPDATA: join(envelope, 'user/AppData/Local'),
  });
  for (const name of [
    'ELECTRON_RUN_AS_NODE',
    'NIHON_E2E',
    'NIHON_TEST_RESOURCES_DIR',
    'NIHON_TEST_ARCHIVE',
    'VITE_DEV_SERVER_URL',
    'NIHON_PACKAGED_ARCHIVE',
  ])
    delete env[name];
  for (const name of [
    'AppData/Roaming/Microsoft/Windows/Start Menu/Programs',
    'AppData/Local',
    'AppData/LocalLow',
    'Desktop',
    'Documents',
    'Downloads',
  ])
    await mkdir(join(env.USERPROFILE!, name), { recursive: true });
  const pack = join(path, 'packs/Test Pack');
  for (const folder of ['sfx', 'music', 'wall'])
    await mkdir(join(pack, folder), { recursive: true });
  await writeFile(join(pack, 'sfx/tone.wav'), sineWaveWav(0.12));
  await writeFile(join(pack, 'music/tone.wav'), sineWaveWav(1));
  await writeFile(join(pack, 'wall/blue.png'), bluePng());
  // A cached upstream launcher contains ASARs. Exercise deletion without entering their virtual FS.
  await mkdir(join(envelope, 'archive-fixture'), { recursive: true });
  await writeFile(join(envelope, 'archive-fixture/generated.txt'), 'Original generated fixture');
  await createPackage(join(envelope, 'archive-fixture'), join(path, 'cached-launcher.asar'));
  await writeFile(join(env.USERPROFILE!, 'keep.txt'), 'Outside Nihon app data');
  await writeFile(
    join(pack, 'manifest.json'),
    JSON.stringify({
      name: 'Test Pack',
      music: { mainMenu: ['music/tone.wav'], settings: ['music/tone.wav'] },
      sfx: { cursorMove: 'sfx/tone.wav', confirm: 'sfx/tone.wav' },
      wallpapers: { global: 'wall/blue.png' },
    }),
  );
  return { envelope, path, env };
}
/** Repeat-run fixture only; the production executable has no archive override. */
export async function seedArchive(p: Profile): Promise<void> {
  const input = process.env.NIHON_PACKAGED_ARCHIVE;
  if (!input) throw new Error('No repeat-run archive supplied.');
  const source = resolve(input),
    asset = getSuwayomiAsset(),
    info = await lstat(source);
  if (
    !info.isFile() ||
    info.isSymbolicLink() ||
    info.size !== asset.bytes ||
    (await hash(source)) !== asset.sha256
  )
    throw new Error(
      'The repeat-run archive must match the exact official pinned size and SHA-256.',
    );
  const destination = join(p.path, 'suwayomi/downloads', asset.name);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}
export async function removeTemporary(path: string): Promise<void> {
  if (dirname(resolve(path)) !== resolve(tmpdir()) || !basename(path).startsWith('nihon-packaged-'))
    throw new Error('Unsafe packaged-test cleanup target.');
  await rm(path, { recursive: true, force: true, maxRetries: 8, retryDelay: 500 });
}
export async function assertNoExistingInstall(): Promise<void> {
  const result = await powershell(
    "@(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -eq 'Nihon' } | Select-Object -ExpandProperty InstallLocation) | ConvertTo-Json -Compress",
  );
  if (result && result !== '[]')
    throw new Error(
      'An existing Nihon installation must be preserved. Run packaged tests in another Windows account.',
    );
  const running = await powershell(
    '@(Get-CimInstance Win32_Process -Filter "name = \'Nihon.exe\'" | Select-Object -ExpandProperty ProcessId) | ConvertTo-Json -Compress',
  );
  if (running && running !== '[]')
    throw new Error('Close Nihon before testing; NSIS must never terminate an unrelated session.');
}
export async function artifact(variant: Variant, kind: Kind): Promise<string> {
  const path = join(root, `release/${variant}/Nihon-1.0.0-${variant}-${kind}-x64.exe`);
  expect(await exists(path), 'Build release artifacts with npm run dist first.').toBe(true);
  return path;
}
export async function install(source: string, destination: string, p: Profile): Promise<string> {
  await run(source, ['/S', '/CURRENTUSER', `/D=${destination}`], p.env);
  const executable = join(destination, 'Nihon.exe');
  expect(await exists(executable)).toBe(true);
  return executable;
}
export async function uninstall(
  destination: string,
  p: Profile,
  deleteData: boolean,
): Promise<void> {
  const name = (await readdir(destination)).find((name) => /^Uninstall.*\.exe$/i.test(name));
  if (!name) throw new Error('Missing uninstaller.');
  await run(
    join(destination, name),
    ['/S', '/NIHONPACKAGEDTEST', ...(deleteData ? ['/DELETEUSERDATA'] : [])],
    p.env,
  );
  await expect.poll(() => exists(join(destination, 'Nihon.exe')), { timeout: 30_000 }).toBe(false);
}
async function freePort(): Promise<number> {
  const socket = createServer();
  await new Promise<void>((done) => socket.listen(0, '127.0.0.1', done));
  const address = socket.address();
  if (!address || typeof address === 'string') throw new Error('No local debug port.');
  await new Promise<void>((done, reject) =>
    socket.close((error) => (error ? reject(error) : done())),
  );
  return address.port;
}
export interface Running {
  page: Page;
  started: number;
  launchedAt: number;
  errors: string[];
  states: SuwayomiStatus[];
  owned: Set<number>;
  identities: Map<number, number>;
  electron?: ElectronApplication;
  browser?: Browser;
}
export async function launch(
  executable: string,
  kind: Kind,
  p: Profile,
  network: 'normal' | 'blocked' = 'normal',
): Promise<Running> {
  const started = Date.now(),
    owned = new Set<number>();
  const identities = new Map<number, number>();
  let app: ElectronApplication | undefined, browser: Browser | undefined, page: Page;
  try {
    if (kind === 'setup') {
      app = await _electron.launch({
        executablePath: executable,
        args: ['--nihon-packaged-test'],
        env: p.env,
        timeout: 60_000,
      });
      owned.add(app.process().pid!);
      if (network === 'blocked')
        await app.evaluate(() => {
          const original = globalThis.fetch;
          Object.defineProperty(globalThis, '__nihonRestoreNetwork', {
            configurable: true,
            value: () => {
              globalThis.fetch = original;
            },
          });
          globalThis.fetch = (input, init) => {
            const url = input instanceof Request ? input.url : String(input);
            return url.startsWith('https:')
              ? Promise.reject(new Error('Simulated first-download network failure'))
              : original(input, init);
          };
        });
      page = await app.firstWindow();
      expect(await app.evaluate(({ app }) => app.getPath('userData'))).toBe(p.path);
      expect(await app.evaluate(({ app }) => app.isPackaged)).toBe(true);
      expect(
        await app.evaluate(() => {
          const fs = process.getBuiltinModule('node:fs');
          return (
            fs.existsSync(`${process.resourcesPath}/docs/README.md`) &&
            fs.existsSync(`${process.resourcesPath}/docs/docs/RELEASE.md`)
          );
        }),
      ).toBe(true);
    } else {
      const port = await freePort();
      const child = spawn(
        executable,
        [
          '--nihon-packaged-test',
          `--remote-debugging-port=${port}`,
          '--remote-debugging-address=127.0.0.1',
        ],
        { env: p.env, windowsHide: true, stdio: 'ignore' },
      );
      if (!child.pid) throw new Error('Portable launcher failed.');
      owned.add(child.pid);
      child.on('error', () => undefined);
      await expect
        .poll(
          async () => {
            try {
              const response = await fetch(`http://127.0.0.1:${port}/json/version`);
              return response.ok;
            } catch {
              return false;
            }
          },
          { timeout: 90_000 },
        )
        .toBe(true);
      browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
      await expect.poll(() => browser!.contexts()[0]?.pages().length ?? 0).toBeGreaterThan(0);
      page = browser.contexts()[0]!.pages()[0]!;
      const cdp = await browser.newBrowserCDPSession();
      const processes = await cdp.send('SystemInfo.getProcessInfo');
      for (const process of processes.processInfo) owned.add(process.id);
      await cdp.detach();
    }
    const running: Running = {
      page,
      started,
      launchedAt: started,
      errors: [],
      states: [],
      owned,
      identities,
      ...(app ? { electron: app } : {}),
      ...(browser ? { browser } : {}),
    };
    page.on('pageerror', (error) => running.errors.push(error.message));
    await page.exposeFunction('__nihonRecordStatus', (value: SuwayomiStatus) =>
      running.states.push(value),
    );
    await page.evaluate(() => {
      const record = Reflect.get(globalThis, '__nihonRecordStatus') as (
        value: SuwayomiStatus,
      ) => Promise<void>;
      window.nihon.suwayomi.onStatusChange((value) => {
        void record(value);
      });
      void window.nihon.suwayomi.getStatus().then(record);
    });
    await collectOwned(running);
    return running;
  } catch (error) {
    await stopOwned({ launchedAt: started, owned, identities });
    await browser?.close().catch(() => undefined);
    throw error;
  }
}
export async function waitReady(r: Running): Promise<SuwayomiStatus> {
  await expect
    .poll(async () => (await r.page.evaluate(() => window.nihon.suwayomi.getStatus())).state, {
      timeout: 1_200_000,
      intervals: [250, 500, 1000],
    })
    .toMatch(/^(ready|crashed)$/);
  const status = await r.page.evaluate(() => window.nihon.suwayomi.getStatus());
  expect(status.state, JSON.stringify(status)).toBe('ready');
  for (const pid of [status.pid, status.guardianPid]) if (pid) r.owned.add(pid);
  const menu = r.page.getByRole('navigation', { name: 'Main menu' });
  const enter = r.page.getByRole('button', { name: 'Open main menu', exact: true });
  await expect
    .poll(async () => (await menu.isVisible()) || (await enter.isVisible()), { timeout: 30_000 })
    .toBe(true);
  if (await enter.isVisible()) await enter.click();
  await expect(r.page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
    timeout: 30_000,
  });
  if (await r.page.getByRole('button', { name: 'Skip setup', exact: true }).isVisible())
    await r.page.getByRole('button', { name: 'Skip setup', exact: true }).click();
  return status;
}
type Tracker = Pick<Running, 'launchedAt' | 'owned' | 'identities'>;
async function processRecords(): Promise<ProcessRecord[]> {
  return JSON.parse(
    await powershell(
      '@(Get-CimInstance Win32_Process | Where-Object { $_.CreationDate } | ForEach-Object { [PSCustomObject]@{ id=$_.ProcessId; parentId=$_.ParentProcessId; createdAt=([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() } }) | ConvertTo-Json -Compress',
    ),
  ) as ProcessRecord[];
}
export async function collectOwned(r: Tracker): Promise<number[]> {
  const next = discoverOwned(await processRecords(), r.owned, r.launchedAt, r.identities);
  r.identities.clear();
  for (const [pid, createdAt] of next) r.identities.set(pid, createdAt);
  return [...r.identities.keys()];
}
async function stopOwned(r: Tracker): Promise<void> {
  await collectOwned(r);
  const remaining = new Set(liveOwned(await processRecords(), r.identities));
  for (const pid of [...r.identities.keys()].reverse())
    if (remaining.has(pid))
      await powershell(
        `$owned = Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if ($owned -and ([DateTimeOffset]$owned.StartTime).ToUnixTimeMilliseconds() -eq ${r.identities.get(pid)}) { $owned.Kill() }`,
      ).catch(() => undefined);
}
export async function close(r: Running): Promise<void> {
  await collectOwned(r);
  await r.page.evaluate(() => window.nihon.window.close()).catch(() => undefined);
  await expect
    .poll(async () => liveOwned(await processRecords(), r.identities), {
      timeout: 30_000,
      message: 'Normal quit must remove every owned Electron/Java/guardian process.',
    })
    .toEqual([]);
  await r.browser?.close();
}
export async function emergencyCleanup(r: Running | undefined): Promise<void> {
  if (!r) return;
  await stopOwned(r);
  await r.browser?.close().catch(() => undefined);
}
export async function copyPortable(source: string, directory: string): Promise<string> {
  const path = join(directory, 'Nihon Portable.exe');
  await mkdir(directory, { recursive: true });
  await copyFile(source, path);
  return path;
}
