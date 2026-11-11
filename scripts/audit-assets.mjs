import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { lstat, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as asar from '@electron/asar';
import { path7za } from '7zip-bin';
import { assertAssetAllowed, isImage, isMedia, USER_PACK_FILENAMES } from './asset-policy.ts';
import { asarEntries } from './asar-entries.ts';
import { SUWAYOMI_BUNDLED_JAR_SHA256 } from '../apps/desktop/src/main/suwayomi/config.ts';
import { root } from './paths.mjs';

const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function fileHash(path) {
  const hash = createHash('sha256');
  for await (const bytes of createReadStream(path)) hash.update(bytes);
  return hash.digest('hex');
}
function sevenZip(args) {
  const result = spawnSync(path7za, args, {
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  });
  const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
  if (
    result.error ||
    (result.status !== 0 &&
      !(
        result.status === 1 &&
        /data after the end of archive/i.test(output) &&
        !/ERROR:/i.test(output)
      ))
  )
    throw new Error(`Archive inspection failed: ${result.error?.message ?? output.slice(-2000)}`);
  return output;
}
function archiveNames(path) {
  const output = sevenZip(['l', '-slt', '-sccUTF-8', path]);
  const content = output.split(/\r?\n----------\r?\n/)[1];
  if (!content) throw new Error(`Archive has no inspectable entries: ${path}`);
  if (/^(?:Symbolic Link|Hard Link) =/m.test(content))
    throw new Error(`Linked archive member: ${path}`);
  return [...content.matchAll(/^Path = (.*)\r?$/gm)].map((match) => match[1].trimEnd());
}
async function inspectJar(path) {
  if (
    basename(path) === 'Suwayomi-Server.jar' &&
    (await fileHash(path)) !== SUWAYOMI_BUNDLED_JAR_SHA256
  )
    throw new Error('Release JAR is not the pinned resource-only derivation.');
  for (const name of archiveNames(path)) assertAssetAllowed(name, undefined, true);
}
async function inspectAsar(path) {
  const raw = asar.getRawHeader(path),
    names = asarEntries(raw.header),
    archive = await readFile(path);
  const bytesFor = async (entry) => {
    if (entry.unpacked) return readFile(join(path + '.unpacked', entry.name));
    const offset = 8 + raw.headerSize + Number(entry.offset);
    if (
      !Number.isSafeInteger(offset) ||
      offset < 8 + raw.headerSize ||
      offset + entry.size > archive.length
    )
      throw new Error('ASAR extent is outside its archive.');
    return archive.subarray(offset, offset + entry.size);
  };
  for (const entry of names) {
    const name = entry.name;
    if (entry.directory) {
      assertAssetAllowed(name);
      continue;
    }
    assertAssetAllowed(
      name,
      isImage(name) || isMedia(name) ? digest(await bytesFor(entry)) : undefined,
    );
    if (
      name.startsWith('node_modules/') &&
      !name.startsWith('node_modules/@electron-internal/extract-zip/')
    )
      throw new Error(`Unexpected runtime dependency: ${name}`);
    if (/\.(?:zip|7z|jar)$/i.test(name)) throw new Error(`Unreviewed nested ASAR archive: ${name}`);
  }
  const metadata = names.find((entry) => entry.name === 'package.json' && !entry.directory);
  if (!metadata) throw new Error('Missing application metadata.');
  const pkg = JSON.parse((await bytesFor(metadata)).toString('utf8'));
  const source = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  if (
    pkg.version !== source.version ||
    pkg.devDependencies ||
    Object.keys(pkg.dependencies ?? {}).join() !== '@electron-internal/extract-zip'
  )
    throw new Error('ASAR runtime metadata/dependencies do not match the minimal release stage.');
  return names.length;
}
async function inspectTree(directory, base = directory) {
  let count = 0,
    asars = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name),
      name = relative(base, path).split(sep).join('/');
    if (entry.isSymbolicLink()) throw new Error(`Linked artifact: ${name}`);
    if (entry.isDirectory()) {
      assertAssetAllowed(name);
      const nested = await inspectTree(path, base);
      count += nested.count;
      asars += nested.asars;
      continue;
    }
    if (!entry.isFile()) throw new Error(`Special artifact file: ${name}`);
    assertAssetAllowed(name, isImage(name) || isMedia(name) ? await fileHash(path) : undefined);
    if (entry.name.endsWith('.asar')) {
      await inspectAsar(path);
      asars++;
    } else if (entry.name.endsWith('.jar')) await inspectJar(path);
    else if (/\.(zip|7z)$/i.test(entry.name))
      throw new Error(`Unreviewed application archive: ${name}`);
    if (entry.name === 'app-update.yml')
      throw new Error('Automatic-update metadata must remain disabled.');
    count++;
  }
  return { count, asars };
}
function historyAudit() {
  const output = execFileSync(
    'git',
    ['-c', 'core.quotePath=false', 'rev-list', '--objects', '--all'],
    { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  );
  const paths = output.split('\n').map((line) => line.slice(line.indexOf(' ') + 1));
  const bad = paths.filter(
    (path) =>
      isMedia(path) ||
      /(^|[\\/])(packs|KHS)([\\/]|$)/i.test(path) ||
      USER_PACK_FILENAMES.some(
        (name) => basename(path.replaceAll('\\', '/')).toLowerCase() === name.toLowerCase(),
      ),
  );
  if (bad.length) throw new Error(`Media found in Git history:\n${[...new Set(bad)].join('\n')}`);
  return { objectLines: paths.length, mediaPaths: [], userPackFiles: [] };
}
async function removeAuditDirectory(temporary) {
  if (
    dirname(resolve(temporary)) !== resolve(tmpdir()) ||
    !basename(temporary).startsWith('nihon-asset-audit-')
  )
    throw new Error('Unsafe audit cleanup path.');
  await rm(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
export async function auditRelease(variant) {
  if (!['online', 'offline'].includes(variant))
    throw new Error('Audit variant must be online or offline.');
  const output = join(root, 'release', variant),
    manifest = JSON.parse(await readFile(join(output, 'build-manifest.json'), 'utf8'));
  const history = historyAudit();
  const unpacked = await inspectTree(join(output, 'win-unpacked'));
  if (unpacked.asars !== 1) throw new Error('Expected one application ASAR in the unpacked build.');
  const files = manifest.artifacts.filter((path) => path.endsWith('.exe'));
  if (files.length !== 2) throw new Error('Expected both installer and portable artifacts.');
  const artifacts = [];
  for (const name of files) {
    const path = resolve(root, name);
    if (dirname(path) !== output) throw new Error('Unexpected artifact location.');
    const entries = archiveNames(path);
    // Validate every payload path before asking the archive tool to extract it.
    for (const entry of entries) assertAssetAllowed(entry, undefined, true);
    const temporary = await mkdtemp(join(tmpdir(), 'nihon-asset-audit-'));
    try {
      sevenZip(['x', '-y', '-bd', path, `-o${temporary}`]);
      const scan = await inspectTree(temporary);
      if (scan.asars !== 1)
        throw new Error('The executable payload did not contain exactly one application ASAR.');
      artifacts.push({
        name: relative(root, path).split(sep).join('/'),
        bytes: (await lstat(path)).size,
        sha256: await fileHash(path),
        inspectedFiles: scan.count,
      });
    } finally {
      await removeAuditDirectory(temporary);
    }
  }
  const report = {
    version: 1,
    variant,
    passed: true,
    recordedMediaAllowlist: [],
    unpacked,
    artifacts,
    history,
  };
  await writeFile(join(output, 'asset-audit.json'), JSON.stringify(report, null, 2) + '\n');
  console.info(
    `Asset audit passed (${variant}): installer, portable, ASAR, resources/JARs and Git history.`,
  );
  return report;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const selected = process.argv.find((arg) => arg.startsWith('--variant='))?.slice(10) ?? 'all';
  for (const variant of selected === 'all' ? ['online', 'offline'] : [selected])
    await auditRelease(variant);
}
