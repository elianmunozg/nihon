import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron as electron, expect, test } from '@playwright/test';
import type { ElectronApplication, Page } from '@playwright/test';
import { fixtureExtension, fixtureRepositoryUrl, mockExtensionApi } from '../support/extension-api';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));

async function launch(profile: string) {
  const env: Record<string, string> = Object.fromEntries(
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

async function menu(page: Page, name: string) {
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('button', { name, exact: true })
    .click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${name}.`);
}

async function cleanup(app: ElectronApplication | undefined, profile: string) {
  await app?.close();
  const target = resolve(profile);
  if (dirname(target) !== resolve(tmpdir()) || !/^nihon-extensions-/.test(basename(target))) {
    throw new Error('Refusing to delete a profile outside the isolated M4 test directory.');
  }
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

test('extension repositories, filters, install trust, source metadata and uninstall work end to end', async () => {
  const profile = await mkdtemp(join(tmpdir(), 'nihon-extensions-'));
  let app: ElectronApplication | undefined;
  try {
    app = await launch(profile);
    const page = await app.firstWindow();
    const mock = await mockExtensionApi(app, page);
    await expect(page.getByRole('navigation', { name: 'Main menu' })).toBeVisible({
      timeout: 130_000,
    });
    await menu(page, 'Extensions');
    await expect(
      page.getByText('Add a repository URL to see extensions', { exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Manage repositories', exact: true }).click();
    const repositories = page.getByRole('dialog', { name: 'Extension repositories' });
    await repositories.getByLabel('Repository URL', { exact: true }).fill('file:///bad-index.json');
    await repositories.getByRole('button', { name: 'Add repository', exact: true }).click();
    await expect(repositories.getByRole('alert')).toContainText('HTTP');
    await repositories.getByLabel('Repository URL', { exact: true }).fill(fixtureRepositoryUrl);
    await repositories.getByRole('button', { name: 'Add repository', exact: true }).click();
    await expect(repositories.getByText(fixtureRepositoryUrl, { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('tab', { name: 'Available', exact: true }).click();
    await expect(page.getByTestId('extension-org.nihon.fixture.english')).toBeVisible();
    await expect(page.getByTestId('extension-org.nihon.fixture.spanish')).toBeVisible();
    await expect(page.getByTestId('extension-org.nihon.fixture.adult')).toHaveCount(0);
    await page.getByRole('button', { name: /^Languages/ }).click();
    await page.getByRole('checkbox', { name: 'Language English', exact: true }).check();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByTestId('extension-org.nihon.fixture.spanish')).toHaveCount(0);
    const english = page.getByTestId('extension-org.nihon.fixture.english');
    await english.getByRole('button', { name: 'Install Fixture English', exact: true }).click();
    const trust = page.getByRole('dialog', { name: 'Trust this extension?' });
    await expect(trust).toContainText('third-party');
    await trust.getByRole('checkbox').check();
    await trust.getByRole('button', { name: 'Install extension', exact: true }).click();
    await page.getByRole('tab', { name: 'Installed', exact: true }).click();
    await expect(
      english.getByRole('button', { name: 'Uninstall Fixture English', exact: true }),
    ).toBeVisible();
    await menu(page, 'Browse');
    const source = page.getByTestId('source-912345678901234567');
    await expect(source).toContainText('Fixture source');
    await source.getByRole('button', { name: 'Browse Fixture source', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Source browse placeholder' })).toContainText(
      'Manga browsing arrives in M5.',
    );
    await expect(page.getByRole('button', { name: 'Back to sources', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('searchbox', { name: 'Sources search' })).toBeFocused();
    await source.getByRole('switch').click();
    await expect(source.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
    await source.getByRole('button', { name: /Pin/ }).click();
    await expect
      .poll(() =>
        mock.sources[0]?.meta.some((meta) => meta.key === 'nihon.pinned' && meta.value === 'true'),
      )
      .toBe(true);
    await menu(page, 'Extensions');
    await expect(
      english.getByRole('button', { name: 'Uninstall Fixture English', exact: true }),
    ).toBeVisible();
    await english.getByRole('button', { name: 'Uninstall Fixture English', exact: true }).click();
    await expect(english).toHaveCount(0);
    await page.getByRole('tab', { name: 'Available', exact: true }).click();
    mock.failInstall();
    await english.getByRole('button', { name: 'Install Fixture English', exact: true }).click();
    await expect(
      page.getByText('Fixture install blocked by server.', { exact: false }).first(),
    ).toBeVisible();
    expect(mock.extensions[0]?.isInstalled).toBe(false);
    expect(mock.refreshes).toBeGreaterThan(0);
    mock.extensions.push(
      ...Array.from({ length: 200 }, (_, index) =>
        fixtureExtension({
          pkgName: `org.nihon.fixture.generated${index}`,
          name: `Generated extension ${index}`,
        }),
      ),
    );
    await page.getByRole('button', { name: 'Refresh', exact: true }).click();
    await page.getByRole('button', { name: /^Languages/ }).click();
    await page.getByRole('checkbox', { name: 'Language English', exact: true }).check();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    const list = page.getByRole('list', { name: 'Extensions', exact: true });
    await expect(page.getByText('201 extensions', { exact: true })).toBeVisible();
    expect(await list.locator('[data-row-index]').count()).toBeLessThan(12);
    await page.getByRole('button', { name: 'Next rows', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await page.getByRole('tab', { name: 'Available', exact: true }).focus();
    await page.keyboard.press('PageDown');
    await expect(page.getByRole('tab', { name: 'Updates', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  } finally {
    await cleanup(app, profile);
  }
});
