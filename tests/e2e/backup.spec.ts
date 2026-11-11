import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { _electron as electron, expect, test } from '@playwright/test';
import { generatedBackup } from '../support/backup';

async function cleanup(profile: string) {
  const path = resolve(profile);
  if (dirname(path) !== resolve(tmpdir()) || !basename(path).startsWith('nihon-backup-e2e-'))
    throw new Error('Unsafe cleanup');
  await rm(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
test('native export, validation warning, safety backup and restore are reviewable', async ({
  browserName,
}, testInfo) => {
  void browserName;
  const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
  const profile = await mkdtemp(join(tmpdir(), 'nihon-backup-e2e-'));
  await writeFile(
    join(profile, 'app-settings.json'),
    JSON.stringify({ version: 1, onboardingComplete: true }),
  );
  const file = join(profile, 'original.tachibk'),
    out = join(profile, 'export.tachibk');
  const bytes = generatedBackup();
  await writeFile(file, bytes);
  const env = Object.fromEntries(
    Object.entries(process.env).filter((x): x is [string, string] => typeof x[1] === 'string'),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  const app = await electron.launch({
    args: [root],
    cwd: root,
    env: { ...env, NIHON_E2E: '1', NIHON_USER_DATA_DIR: profile },
  });
  try {
    await app.evaluate(
      ({ dialog }, paths) => {
        dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [paths.file] });
        dialog.showSaveDialog = async () => ({ canceled: false, filePath: paths.out });
        const original = globalThis.fetch;
        let polls = 0;
        globalThis.fetch = async (input, init) => {
          const url =
            typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
          if (url.endsWith('/api/graphql/files/backup/fixture.tachibk'))
            return new Response(Buffer.from(paths.bytes, 'base64'));
          const body = init?.body;
          const query =
            typeof body === 'string'
              ? (JSON.parse(body) as { query?: string }).query
              : body instanceof FormData
                ? (JSON.parse(String(body.get('operations'))) as { query?: string }).query
                : undefined;
          if (query?.includes('NihonCreateBackup'))
            return Response.json({
              data: { createBackup: { url: '/api/graphql/files/backup/fixture.tachibk' } },
            });
          if (query?.includes('NihonValidateBackup'))
            return Response.json({
              data: {
                validateBackup: {
                  missingSources: [{ id: '123456789', name: 'Missing fixture source' }],
                  missingTrackers: [],
                },
              },
            });
          if (query?.includes('NihonRestoreBackup'))
            return Response.json({
              data: {
                restoreBackup: {
                  id: 'test',
                  status: { state: 'RESTORING_MANGA', mangaProgress: 0, totalManga: 1 },
                },
              },
            });
          if (query?.includes('NihonRestoreStatus'))
            return Response.json({
              data: {
                restoreStatus: {
                  state: ++polls >= 2 ? 'SUCCESS' : 'RESTORING_MANGA',
                  mangaProgress: polls >= 2 ? 1 : 0,
                  totalManga: 1,
                },
              },
            });
          return original(input, init);
        };
      },
      { file, out, bytes: bytes.toString('base64') },
    );
    const page = await app.firstWindow();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
      timeout: 130000,
    });
    await page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name: 'Settings', exact: true })
      .click();
    if (await page.getByRole('tab', { name: 'Backup', exact: true }).count())
      await page.getByRole('tab', { name: 'Backup', exact: true }).click();
    await page.getByRole('button', { name: 'Create backup', exact: true }).click();
    await expect.poll(() => readFile(out).catch(() => null)).toEqual(bytes);
    await page.getByRole('button', { name: 'Choose backup to validate…', exact: true }).click();
    const summary = page.getByRole('region', { name: 'Validated backup' });
    await expect(summary).toContainText('Missing fixture source');
    await expect(summary).toContainText('Original category');
    await summary.getByRole('button', { name: 'Review restore', exact: true }).click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: testInfo.outputPath('backup-review.png') });
    const confirm = page.getByRole('dialog', { name: 'Restore this backup?' });
    await expect(confirm).toContainText('may overwrite');
    await confirm
      .getByRole('button', { name: 'Create safety backup and restore', exact: true })
      .click();
    await expect(
      page
        .getByRole('region', { name: 'Backup settings' })
        .locator('strong')
        .filter({ hasText: 'The server finished restoring.' }),
    ).toBeVisible();
    await expect(page.getByText(/Safety backup: nihon-safety-/)).toBeVisible();
    expect(await readFile(file)).toEqual(bytes);
    expect(errors).toEqual([]);
  } finally {
    await app.close();
    await cleanup(profile);
  }
});
