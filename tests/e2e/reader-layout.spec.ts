import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { _electron, test } from '@playwright/test';
import { onboardedProfile } from '../support/profile';
import { openGeneratedReader, readerLayoutMatrix } from '../support/reader-layout';

async function removeProfile(profile: string): Promise<void> {
  if (
    dirname(resolve(profile)) !== resolve(tmpdir()) ||
    !basename(profile).startsWith('nihon-reader-layout-')
  )
    throw new Error('Unsafe reader test cleanup.');
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

test('actual reader surfaces preserve red frames, full-window geometry, per-style migration and transform pan at every fit and window state', async () => {
  test.setTimeout(900_000);
  const profile = await mkdtemp(join(tmpdir(), 'nihon-reader-layout-'));
  await onboardedProfile(profile);
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.VITE_DEV_SERVER_URL;
  const app = await _electron.launch({
    args: [resolve('.')],
    env: { ...env, NIHON_E2E: '1', NIHON_USER_DATA_DIR: profile },
  });
  try {
    const page = await app.firstWindow();
    await openGeneratedReader(app, page);
    await readerLayoutMatrix(app, page, resolve('docs/screens/v2/source'));
  } finally {
    await app.close();
    await removeProfile(profile);
  }
});
