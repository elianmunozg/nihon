// @vitest-environment node
import { expect, it } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import {
  DEFAULT_APP_SETTINGS,
  parseAppSettings,
  validateSettingsPatch,
} from '../../shared/app-settings';
import { AppSettingsStore } from './AppSettingsStore';
it('migrates partial settings and rejects unsafe or malformed writes', () => {
  expect(parseAppSettings({ onboardingComplete: true, language: 'es', portOverride: -10 })).toEqual(
    { ...DEFAULT_APP_SETTINGS, onboardingComplete: true, language: 'es' },
  );
  expect(() => validateSettingsPatch({ dataDirectory: 'anything' })).toThrow(/Unknown/);
  expect(() => validateSettingsPatch({ language: 'xx' })).toThrow(/Invalid/);
  expect(() => validateSettingsPatch({ portOverride: 1 })).toThrow(/Invalid/);
});
async function cleanup(path: string) {
  if (dirname(resolve(path)) !== resolve(tmpdir()) || !basename(path).startsWith('nihon-settings-'))
    throw new Error('Unsafe cleanup');
  await rm(path, { recursive: true, force: true });
}
it('persists concurrent patches without losing existing settings and reloads them', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nihon-settings-'));
  try {
    await writeFile(
      join(root, 'app-settings.json'),
      JSON.stringify({ version: 0, onboardingComplete: true }),
    );
    const store = new AppSettingsStore(root);
    expect((await store.load()).onboardingComplete).toBe(true);
    await Promise.all([
      store.save({ language: 'es' }),
      store.save({ confirmOnExit: true }),
      store.save({ startupScreen: 'history' }),
    ]);
    expect(await new AppSettingsStore(root).load()).toMatchObject({
      language: 'es',
      confirmOnExit: true,
      startupScreen: 'history',
      onboardingComplete: true,
    });
  } finally {
    await cleanup(root);
  }
});
