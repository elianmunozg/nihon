import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { describe, expect, it } from 'vitest';
import { SuwayomiManager } from '../../apps/desktop/src/main/suwayomi/SuwayomiManager';
import { SUWAYOMI_VERSION } from '../../apps/desktop/src/main/suwayomi/config';
import { createNihonApi } from '../../packages/api-client/src/client';
import { prepareTestRuntime, testArchivePath } from '../support/runtime';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const guardianPath = join(root, 'apps/desktop/dist-electron/guardian.cjs');
const enabled = !process.env.CI || process.env.NIHON_RUN_INTEGRATION === '1';

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

async function waitUntilGone(pid: number): Promise<void> {
  const deadline = Date.now() + 15_000;
  while (alive(pid) && Date.now() < deadline) await delay(100);
  expect(alive(pid), `Process ${pid} must not survive its managed lifetime`).toBe(false);
}

async function removeProfile(profile: string): Promise<void> {
  const target = resolve(profile);
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('nihon-integration-')) {
    throw new Error('Refusing to remove a directory outside the isolated integration profiles.');
  }
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}

describe.skipIf(!enabled)('real pinned Suwayomi lifecycle', () => {
  it('provisions a cold cache, runs generated operations, restarts from cache and stops without orphan processes', async () => {
    const profile = await mkdtemp(join(tmpdir(), 'nihon-integration-'));
    const states: string[] = [];
    const manager = new SuwayomiManager({
      userDataDir: profile,
      guardianPath,
      archivePath: testArchivePath(),
    });
    manager.onStatusChange((status) => states.push(status.state));
    try {
      const coldStarted = Date.now();
      const first = await manager.start();
      expect(first.state, manager.getLogs().join('\n')).toBe('ready');
      expect(first.endpoint).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/api\/graphql$/);
      expect(first.pid).toBeTypeOf('number');
      expect(first.guardianPid).toBeTypeOf('number');
      expect(states).toContain('extracting');
      const coldMs = Date.now() - coldStarted;
      const api = await createNihonApi({ getStatus: async () => manager.getStatus() });
      const summary = await api.getServerSummary();
      expect(summary.version.replace(/^v/, '')).toBe(SUWAYOMI_VERSION.replace(/^v/, ''));
      expect(summary.installedExtensions).toBe(0);
      expect(summary.sources).toBeGreaterThanOrEqual(1); // Suwayomi includes Local source.
      expect(summary.extensionStores).toEqual([]);
      expect((await api.listInstalledExtensions()).totalCount).toBe(0);
      expect((await api.listSources()).totalCount).toBeGreaterThanOrEqual(1);
      expect((await api.listCategories()).totalCount).toBeGreaterThanOrEqual(1);
      const settings = await api.getSettings();
      expect(settings.ip).toBe('127.0.0.1');
      expect(settings.port).toBe(Number(new URL(first.endpoint!).port));
      expect(settings.initialOpenInBrowserEnabled).toBe(false);
      expect(settings.systemTrayEnabled).toBe(false);
      expect(settings.kcefEnabled).toBe(false);
      expect((await fetch(new URL('/', first.endpoint))).status).toBe(404);
      const saved = await api.setSettings({ maxSourcesInParallel: settings.maxSourcesInParallel });
      expect(saved.maxSourcesInParallel).toBe(settings.maxSourcesInParallel);
      await api.setExtensionRepositories([]);
      expect((await api.listExtensionRepositories()).totalCount).toBe(0);
      const marker = JSON.parse(
        await readFile(join(profile, 'suwayomi/connection.json'), 'utf8'),
      ) as { endpoint: string };
      expect(marker.endpoint).toBe(first.endpoint);
      await manager.stop();
      await waitUntilGone(first.pid!);
      await waitUntilGone(first.guardianPid!);
      expect(
        manager.getLogs().some((line) => line.includes('Graceful JVM shutdown requested')),
      ).toBe(true);
      await expect(access(join(profile, 'suwayomi/connection.json'))).rejects.toThrow();

      states.length = 0;
      const warmStarted = Date.now();
      const second = await manager.start();
      expect(second.state, manager.getLogs().join('\n')).toBe('ready');
      expect(states).not.toContain('downloading');
      expect(states).not.toContain('extracting');
      expect(manager.getLogs().some((line) => line.includes('verified cached'))).toBe(true);
      console.info(`Cold provision/start ${coldMs}ms; cached start ${Date.now() - warmStarted}ms.`);
      await manager.stop();
      await waitUntilGone(second.pid!);
      await waitUntilGone(second.guardianPid!);
    } finally {
      await manager.stop();
      await removeProfile(profile);
    }
  });

  it('closes Java through its stdin lifetime pipe when the guardian is forcibly terminated', async () => {
    const profile = await mkdtemp(join(tmpdir(), 'nihon-integration-'));
    const resourcesDir = await prepareTestRuntime();
    const manager = new SuwayomiManager({
      userDataDir: profile,
      guardianPath,
      resourcesDir,
      maxRestarts: 0,
    });
    try {
      const status = await manager.start();
      expect(status.state, manager.getLogs().join('\n')).toBe('ready');
      process.kill(status.guardianPid!, 'SIGKILL');
      await waitUntilGone(status.pid!);
      await waitUntilGone(status.guardianPid!);
      await expect.poll(() => manager.getStatus().state).toBe('crashed');
    } finally {
      await manager.stop();
      await removeProfile(profile);
    }
  });
});
