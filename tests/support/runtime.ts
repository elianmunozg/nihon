import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { provisionDistribution } from '../../apps/desktop/src/main/suwayomi/artifacts';
import { getSuwayomiAsset } from '../../apps/desktop/src/main/suwayomi/config';

export const testCacheDir = join(tmpdir(), 'nihon-suwayomi-test-cache');

export function testArchivePath(): string {
  return (
    process.env.NIHON_TEST_ARCHIVE ??
    join(
      testCacheDir,
      'suwayomi',
      'downloads',
      getSuwayomiAsset(process.platform, process.arch).name,
    )
  );
}

export async function prepareTestRuntime(): Promise<string> {
  const resource = process.env.NIHON_TEST_RESOURCES_DIR;
  let reported = -1;
  const distribution = await provisionDistribution({
    userDataDir: testCacheDir,
    ...(resource ? { resourcesDir: resource } : {}),
    ...(process.env.NIHON_TEST_ARCHIVE ? { archivePath: process.env.NIHON_TEST_ARCHIVE } : {}),
    platform: process.platform,
    arch: process.arch,
    signal: AbortSignal.timeout(600_000),
    onLine: (line) => console.info(`[test runtime] ${line}`),
    onStatus: (status) => {
      const bucket = Math.floor((status.progress?.percent ?? 0) / 20);
      if (status.state !== 'downloading' || bucket !== reported) {
        console.info(
          `[test runtime] ${status.state} ${status.progress ? `${Math.floor(status.progress.percent)}%` : ''}`,
        );
        reported = bucket;
      }
    },
  });
  process.env.NIHON_TEST_RESOURCES_DIR = distribution.directory;
  return distribution.directory;
}
