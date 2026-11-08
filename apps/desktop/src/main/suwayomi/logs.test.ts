// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { RotatingLog } from './logs';

async function removeTestDirectory(directory: string): Promise<void> {
  const target = resolve(directory);
  if (dirname(target) !== resolve(tmpdir()) || !basename(target).startsWith('nihon-logs-unit-')) {
    throw new Error('Unsafe test cleanup path.');
  }
  await rm(target, { recursive: true, force: true });
}

it('bounds diagnostic memory, strips terminal escapes, and rotates files', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nihon-logs-unit-'));
  try {
    const log = new RotatingLog(directory, 100, 3, 2);
    for (let index = 0; index < 8; index += 1)
      log.write(`\u001b[31mline ${index} with a sufficiently long diagnostic message\u001b[0m`);
    await log.flush();
    expect(log.getLines()).toHaveLength(3);
    expect(log.getLines()[2]).toContain('line 7');
    expect(log.getLines().join('')).not.toContain('\u001b');
    expect((await readdir(directory)).sort()).toEqual([
      'sidecar.1.log',
      'sidecar.2.log',
      'sidecar.log',
    ]);
    expect(await readFile(join(directory, 'sidecar.log'), 'utf8')).toContain('line 7');
  } finally {
    await removeTestDirectory(directory);
  }
});
