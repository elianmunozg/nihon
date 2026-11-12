// @vitest-environment node
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { guardianLocation, packagedTestProfile, removeOwnProfile } from './release-paths';
describe('packaged paths and uninstall boundaries', () => {
  it('requires two explicit test signals and confines packaged test profiles', () => {
    const path = join(tmpdir(), 'nihon-packaged-unit');
    expect(
      packagedTestProfile([], { NIHON_PACKAGED_TEST: '1', NIHON_USER_DATA_DIR: path }),
    ).toBeUndefined();
    expect(
      packagedTestProfile(['--nihon-packaged-test'], {
        NIHON_PACKAGED_TEST: '1',
        NIHON_USER_DATA_DIR: path,
      }),
    ).toBe(resolve(path));
    expect(() =>
      packagedTestProfile(['--nihon-packaged-test'], {
        NIHON_PACKAGED_TEST: '1',
        NIHON_USER_DATA_DIR: join(tmpdir(), 'personal'),
      }),
    ).toThrow('nihon-packaged');
    expect(guardianLocation(true, 'resources', 'development')).toBe(
      join('resources', 'app.asar.unpacked', 'apps', 'desktop', 'dist-electron', 'guardian.cjs'),
    );
  });
  it('removes only the selected own profile and preserves linked external data', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nihon-packaged-remove-'));
    if (
      dirname(resolve(root)) !== resolve(tmpdir()) ||
      !basename(root).startsWith('nihon-packaged-remove-')
    )
      throw new Error('Unsafe test cleanup path.');
    const profile = join(root, 'Nihon'),
      outside = join(root, 'personal');
    try {
      await mkdir(profile);
      await mkdir(outside);
      await writeFile(join(outside, 'keep.txt'), 'keep');
      await symlink(outside, join(profile, 'linked'), 'junction');
      await expect(removeOwnProfile(outside, root)).rejects.toThrow('outside');
      await removeOwnProfile(profile, root);
      expect(await readFile(join(outside, 'keep.txt'), 'utf8')).toBe('keep');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it('separates app data from the fake Windows profile without admitting external folders', () => {
    const envelope = join(tmpdir(), 'nihon-packaged-unit');
    const env = {
      NIHON_PACKAGED_TEST: '1',
      NIHON_USER_DATA_DIR: join(envelope, 'data'),
      USERPROFILE: join(envelope, 'user'),
      APPDATA: join(envelope, 'user/AppData/Roaming'),
    };
    expect(packagedTestProfile(['--nihon-packaged-test'], env)).toBe(resolve(envelope, 'data'));
    expect(() =>
      packagedTestProfile(['--nihon-packaged-test'], { ...env, USERPROFILE: tmpdir() }),
    ).toThrow('inside');
    expect(() =>
      packagedTestProfile(['--nihon-packaged-test'], {
        ...env,
        NIHON_USER_DATA_DIR: join(envelope, 'arbitrary'),
      }),
    ).toThrow('nihon-packaged');
  });
});
