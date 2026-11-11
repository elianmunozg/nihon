// @vitest-environment node
import { expect, it } from 'vitest';
import { createServer } from 'node:net';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { copyDataToEmptyDirectory, redactDiagnostics } from './native-settings';
import { chooseLoopbackPort } from '../suwayomi/runtime';
async function cleanup(root: string) {
  if (
    dirname(resolve(root)) !== resolve(tmpdir()) ||
    !basename(root).startsWith('nihon-native-settings-')
  )
    throw new Error('Unsafe cleanup');
  await rm(root, { recursive: true, force: true });
}
it('copies a stopped dedicated profile without overwriting another folder or changing the source', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nihon-native-settings-'));
  try {
    const source = join(root, 'original'),
      target = join(root, 'copy');
    await mkdir(source);
    await writeFile(join(source, 'database-fixture'), 'original metadata');
    await copyDataToEmptyDirectory(source, target);
    expect(await readFile(join(target, 'database-fixture'), 'utf8')).toBe('original metadata');
    expect(await readFile(join(source, 'database-fixture'), 'utf8')).toBe('original metadata');
    await expect(copyDataToEmptyDirectory(source, target)).rejects.toThrow(/empty/);
    await expect(copyDataToEmptyDirectory(source, join(source, 'nested'))).rejects.toThrow(
      /outside/,
    );
  } finally {
    await cleanup(root);
  }
});
it('checks a requested loopback port and reports an occupied port', async () => {
  const listener = createServer();
  await new Promise<void>((done) => listener.listen(0, '127.0.0.1', done));
  try {
    const address = listener.address();
    if (!address || typeof address === 'string') throw new Error('No test port');
    await expect(chooseLoopbackPort(address.port)).rejects.toMatchObject({ code: 'EADDRINUSE' });
  } finally {
    await new Promise<void>((done) => listener.close(() => done()));
  }
});
it('redacts local profile paths and common credential labels from exported diagnostics', () => {
  const result = redactDiagnostics(
    'C:/private/profile token:visible password=secret authorization:Bearer',
    'C:/private/profile',
  );
  expect(result).toContain('<userData>');
  expect(result).not.toContain('secret');
  expect(result).not.toContain('Bearer');
});
