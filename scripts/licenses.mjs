import { createRequire } from 'node:module';
import { mkdir, readFile, readdir, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { root } from './paths.mjs';
import { SUWAYOMI_VERSION } from '../apps/desktop/src/main/suwayomi/config.ts';

// Runtime dependency inventory only; dev tooling is not represented as shipped application code.
export async function generateLicenses() {
  const output = join(root, 'apps/desktop/src/main/notices');
  await mkdir(output, { recursive: true });
  const seen = new Map();
  async function packagePath(name, from) {
    const require = createRequire(join(from, 'package.json'));
    let entry;
    try {
      entry = require.resolve(name);
    } catch {
      for (const base of require.resolve.paths(name) ?? []) {
        const candidate = join(base, name, 'package.json');
        try {
          await access(candidate);
          entry = candidate;
          break;
        } catch {
          /* Try the next package search root. */
        }
      }
    }
    if (!entry) throw new Error(`Cannot locate dependency ${name}.`);
    let directory = dirname(entry);
    while (directory !== dirname(directory)) {
      try {
        const metadata = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8'));
        if (metadata.name === name) return directory;
      } catch {
        /* Continue to package owner. */
      }
      directory = dirname(directory);
    }
    throw new Error(`Cannot locate dependency metadata for ${name}.`);
  }
  async function collect(directory) {
    const metadata = JSON.parse(await readFile(join(directory, 'package.json'), 'utf8')),
      key = `${metadata.name}@${metadata.version}`;
    if (seen.has(key)) return;
    seen.set(key, { metadata, directory });
    for (const name of Object.keys(metadata.dependencies ?? {}))
      await collect(await packagePath(name, directory));
    for (const name of Object.keys(metadata.optionalDependencies ?? {})) {
      try {
        await collect(await packagePath(name, directory));
      } catch {
        /* Missing optional dependency is not shipped. */
      }
    }
  }
  for (const path of ['apps/desktop', 'packages/api-client', 'packages/audio', 'packages/ui'])
    await collect(join(root, path));
  const electronDirectory = join(root, 'node_modules/electron'),
    electron = JSON.parse(await readFile(join(electronDirectory, 'package.json'), 'utf8'));
  seen.set(`electron@${electron.version}`, { metadata: electron, directory: electronDirectory });
  const entries = [],
    sections = [
      'Nihon — licenses and credits',
      'Generated from pinned installed production dependencies. Original CSS/SVG artwork and procedural sounds are by Nihon. No game artwork, game fonts, soundtracks or user media are distributed.',
      '',
    ];
  for (const [key, { metadata, directory }] of [...seen].sort(([a], [b]) => a.localeCompare(b))) {
    if (metadata.name.startsWith('@nihon/')) continue;
    const files = (await readdir(directory, { withFileTypes: true }))
      .filter((file) => file.isFile() && /^(?:licen[cs]e|copying|notice)(?:\.|$)/i.test(file.name))
      .map((file) => file.name)
      .sort();
    if (!files.length) throw new Error(`Missing license for ${key}.`);
    const license =
      typeof metadata.license === 'string' ? metadata.license : metadata.license?.type;
    if (!license) throw new Error(`Missing license metadata for ${key}.`);
    entries.push({ name: metadata.name, version: metadata.version, license });
    for (const file of files)
      sections.push(
        `\n===== ${key} — ${license} — ${file} =====\n`,
        await readFile(join(directory, file), 'utf8'),
      );
  }
  sections.push(
    `\nSuwayomi-Server ${SUWAYOMI_VERSION} — MPL-2.0; unmodified server source and license: https://github.com/Suwayomi/Suwayomi-Server/tree/${SUWAYOMI_VERSION} .`,
    'The managed OpenJDK runtime carries GPLv2 with Classpath/assembly exceptions and additional third-party notices in its jre/legal folder. Electron Chromium notices remain in its runtime. Anime4K MIT notices are retained under renderer licenses. Personal packs and user-selected extensions are not included.',
  );
  await writeFile(join(output, 'THIRD_PARTY_LICENSES.txt'), sections.join('\n') + '\n');
  await writeFile(join(output, 'dependencies.json'), JSON.stringify(entries, null, 2) + '\n');
  console.info(`Generated ${entries.length} runtime dependency license entries.`);
}
if (process.argv[1]?.endsWith('licenses.mjs')) await generateLicenses();
