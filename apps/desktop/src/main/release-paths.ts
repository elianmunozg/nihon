import { lstat, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

/** Packaged tests keep the real profile untouched without bypassing the single-instance lock. */
export function packagedTestProfile(
  args: readonly string[],
  env: NodeJS.ProcessEnv,
): string | undefined {
  if (env.NIHON_PACKAGED_TEST !== '1' || !args.includes('--nihon-packaged-test')) return;
  const input = env.NIHON_USER_DATA_DIR;
  if (!input || !isAbsolute(input))
    throw new Error('Packaged smoke tests require an absolute temporary profile.');
  const path = resolve(input);
  const envelope = basename(path) === 'data' ? dirname(path) : path;
  if (dirname(envelope) !== resolve(tmpdir()) || !basename(envelope).startsWith('nihon-packaged-'))
    throw new Error(
      'Packaged test profiles must be nihon-packaged-* temporary folders or their data child.',
    );
  for (const key of ['APPDATA', 'LOCALAPPDATA', 'USERPROFILE']) {
    const input = env[key];
    if (!input) continue;
    const inside = relative(envelope, resolve(input));
    if (
      !isAbsolute(input) ||
      inside === '..' ||
      inside.startsWith(`..${sep}`) ||
      isAbsolute(inside)
    )
      throw new Error('Packaged test environment folders must stay inside the temporary profile.');
  }
  return path;
}
export function guardianLocation(
  packaged: boolean,
  resources: string,
  developmentDirectory: string,
): string {
  return packaged
    ? join(resources, 'app.asar.unpacked', 'apps', 'desktop', 'dist-electron', 'guardian.cjs')
    : join(developmentDirectory, 'guardian.cjs');
}
/** Called only by the native uninstaller after its separate default-No confirmation. */
export async function removeOwnProfile(
  userData: string,
  appData: string,
  testProfile?: string,
): Promise<void> {
  const path = resolve(userData);
  const expected = testProfile ? resolve(testProfile) : resolve(appData, 'Nihon');
  if (path !== expected) throw new Error('Refusing to remove a profile outside Nihon userData.');
  const info = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!info) return;
  if (!info.isDirectory() || info.isSymbolicLink())
    throw new Error('Linked userData roots must be removed manually.');
  const marker = join(path, 'suwayomi', 'connection.json');
  try {
    const status = await lstat(marker);
    if (status.isSymbolicLink() || status.size > 16384)
      throw new Error('Unsafe connection marker. Close Nihon before deleting data.');
    const value: unknown = JSON.parse(await readFile(marker, 'utf8'));
    if (
      value &&
      typeof value === 'object' &&
      'pid' in value &&
      Number.isSafeInteger(value.pid) &&
      Number(value.pid) > 0
    ) {
      let alive = false;
      try {
        process.kill(Number(value.pid), 0);
        alive = true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error;
      }
      if (alive) throw new Error('Nihon is still running. Close it before removing user data.');
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  // Node removes descendant links themselves; it does not recurse through their targets.
  await rm(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
