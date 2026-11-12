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

test('reader viewport and pixels stay stable under overlay chrome in every style, direction and window size', async () => {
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
    const baseline = process.env.NIHON_READER_LAYOUT_CAPTURE === 'before';
    await readerLayoutMatrix(
      app,
      page,
      resolve('docs/screens', baseline ? 'before' : 'after'),
      baseline,
    );
  } finally {
    await app.close();
    await removeProfile(profile);
  }
});
