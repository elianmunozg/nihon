import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SuwayomiManager } from '../../apps/desktop/src/main/suwayomi/SuwayomiManager';
import { BackupService } from '../../apps/desktop/src/main/backups/BackupService';
import { backupFlags } from '../../apps/desktop/src/shared/backups';
import { createNihonApi, MangaApi } from '@nihon/api-client';
import { prepareTestRuntime } from '../support/runtime';
import { generatedBackup } from '../support/backup';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
async function cleanup(profile: string) {
  const target = resolve(profile);
  if (
    dirname(target) !== resolve(tmpdir()) ||
    !basename(target).startsWith('nihon-backup-integration-')
  )
    throw new Error('Unsafe backup test cleanup');
  await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
describe.skipIf(Boolean(process.env.CI) && process.env.NIHON_RUN_INTEGRATION !== '1')(
  'real pinned backup round trip',
  () => {
    it('validates multipart uploads, preserves category/progress through restart, and preserves the supplied original', async () => {
      const profile = await mkdtemp(join(tmpdir(), 'nihon-backup-integration-'));
      const manager = new SuwayomiManager({
        userDataDir: profile,
        guardianPath: join(root, 'apps/desktop/dist-electron/guardian.cjs'),
        resourcesDir: await prepareTestRuntime(),
      });
      let selected = join(profile, 'generated.proto.gz');
      await writeFile(selected, generatedBackup());
      const service = new BackupService(profile, () => manager.getStatus().endpoint, {
        chooseImport: async () => selected,
        chooseExport: async () => join(profile, 'export.tachibk'),
      });
      try {
        expect((await manager.start()).state).toBe('ready');
        const validation = (await service.pickAndValidate())!;
        expect(validation.summary).toMatchObject({
          manga: 1,
          chapters: 1,
          history: 1,
          categories: ['Original category'],
        });
        expect(validation.validation.missingSources).toContainEqual({
          id: '123456789',
          name: 'Missing fixture source',
        });
        service.restore(validation.token, backupFlags);
        await service.flush();
        expect(service.getStatus(), manager.getLogs().join('\n')).toMatchObject({
          state: 'success',
        });
        let api = await createNihonApi({ getStatus: async () => manager.getStatus() });
        let library = await new MangaApi(api).library();
        expect(library).toHaveLength(1);
        let manga = await new MangaApi(api).manga(library[0]!.id);
        expect(manga.title).toBe('Original backup fixture');
        expect(manga.categories.nodes.map((c) => c.name)).toContain('Original category');
        expect(manga.chapters.nodes[0]).toMatchObject({ isRead: true, lastPageRead: 7 });
        await service.export(backupFlags);
        await manager.restart();
        api = await createNihonApi({ getStatus: async () => manager.getStatus() });
        library = await new MangaApi(api).library();
        manga = await new MangaApi(api).manga(library[0]!.id);
        expect(manga.chapters.nodes[0]).toMatchObject({ isRead: true, lastPageRead: 7 });
        if (process.env.NIHON_BACKUP_CHECK_FILE) {
          selected = resolve(process.env.NIHON_BACKUP_CHECK_FILE);
          const original = await readFile(selected);
          const hash = createHash('sha256').update(original).digest('hex');
          const provided = (await service.pickAndValidate())!;
          console.info(
            `Supplied backup: ${provided.summary.manga} manga, ${provided.summary.categories.length} categories, ${provided.summary.chapters} chapters; SHA-256 ${hash}.`,
          );
          service.restore(provided.token, backupFlags);
          await service.flush();
          expect(service.getStatus()).toMatchObject({ state: 'success' });
          expect(
            createHash('sha256')
              .update(await readFile(selected))
              .digest('hex'),
          ).toBe(hash);
        }
        const pids = [manager.getStatus().pid!, manager.getStatus().guardianPid!];
        await manager.stop();
        for (const pid of pids)
          await expect
            .poll(() => {
              try {
                process.kill(pid, 0);
                return true;
              } catch {
                return false;
              }
            })
            .toBe(false);
      } finally {
        await service.flush();
        await manager.stop();
        await cleanup(profile);
      }
    });
  },
);
