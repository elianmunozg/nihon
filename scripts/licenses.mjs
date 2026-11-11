import { createRequire } from 'node:module';
import { mkdir, readFile, readdir, writeFile, access, cp } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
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
  const binaries = join(root, 'build/notices');
  async function appendNotices(directory) {
    for (const file of (await readdir(directory, { withFileTypes: true })).sort((a, b) =>
      a.name.localeCompare(b.name),
    )) {
      const path = join(directory, file.name);
      if (file.isSymbolicLink()) throw new Error('Linked binary license notice.');
      if (file.isDirectory()) await appendNotices(path);
      else if (file.isFile())
        sections.push(
          `\n===== ${relative(binaries, path).split(sep).join('/')} =====\n`,
          await readFile(path, 'utf8'),
        );
    }
  }
  await appendNotices(binaries);
  await cp(binaries, join(output, 'binaries'), { recursive: true });
  sections.push(
    `\nSuwayomi-Server ${SUWAYOMI_VERSION} — MPL-2.0; corresponding source: https://github.com/Suwayomi/Suwayomi-Server/tree/${SUWAYOMI_VERSION} .`,
    'Bundled releases remove only res/raw/fallbackring.ogg. All remaining compressed JAR entries are unchanged. The exact derivation and source transformation accompany the binary notices. Online downloaded/cache copies remain original.',
    'The managed OpenJDK runtime carries GPLv2 with Classpath/assembly exceptions. Its complete component notices are included above and remain in jre/legal. Runtime/source information: https://www.azul.com/downloads/ and https://github.com/openjdk/jdk25u .',
    'Electron and Chromium notices remain beside the executable as LICENSE.electron.txt and LICENSES.chromium.html. Anime4K-WebGPU and Anime4K MIT texts are copied below. Personal packs and user-selected extensions are not distributed.',
    'Optional waifu2x-ncnn-vulkan (nihui, MIT), Real-ESRGAN-ncnn-vulkan (Xintao Wang/nihui, MIT) and Real-ESRGAN (BSD-3-Clause) are not bundled, downloaded or enabled; model licenses require separate review before future distribution.',
  );
  for (const name of ['Anime4K-MIT.txt', 'Anime4K-WebGPU-MIT.txt'])
    sections.push(
      `\n===== ${name} =====\n`,
      await readFile(join(root, 'apps/desktop/public/licenses', name), 'utf8'),
    );
  await writeFile(join(output, 'THIRD_PARTY_LICENSES.txt'), sections.join('\n') + '\n');
  await writeFile(join(output, 'dependencies.json'), JSON.stringify(entries, null, 2) + '\n');
  console.info(`Generated ${entries.length} runtime dependency license entries.`);
}
if (process.argv[1]?.endsWith('licenses.mjs')) await generateLicenses();
