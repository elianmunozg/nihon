import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { root } from './paths.mjs';

// Development-only compiler. The app ships the original, checked-in class files.
const compilerVersion = '3.46.100';
const compilerSha256 = '74c93172475fee0cd4e6eefb44233516dd40525642da35d009146d97ea598229';
const compilerDir = join(tmpdir(), 'nihon-build-tools');
const compiler = join(compilerDir, `ecj-${compilerVersion}.jar`);
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

await mkdir(compilerDir, { recursive: true });
let cached;
try {
  cached = await readFile(compiler);
} catch {
  /* First compiler build. */
}
if (!cached || sha256(cached) !== compilerSha256) {
  const url = `https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/${compilerVersion}/ecj-${compilerVersion}.jar`;
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`Compiler download failed: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (sha256(bytes) !== compilerSha256) throw new Error('Compiler integrity verification failed.');
  await writeFile(compiler, bytes);
}

const bootstrapRoot = resolve(root, 'apps/desktop/src/main/suwayomi/bootstrap');
const source = resolve(bootstrapRoot, 'NihonSidecarBootstrap.java');
const classesRoot = resolve(bootstrapRoot, 'classes');
const java =
  process.env.NIHON_JAVA ??
  (process.env.JAVA_HOME
    ? resolve(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')
    : 'java');
const result = spawnSync(
  java,
  ['-jar', compiler, '-17', '-encoding', 'UTF-8', '-d', classesRoot, source],
  {
    stdio: 'inherit',
    windowsHide: true,
  },
);
if (result.error) throw result.error;
if (result.status !== 0)
  throw new Error(
    'Bootstrap compilation failed. Set NIHON_JAVA to Java 21+ (the downloaded Suwayomi JRE works).',
  );

const classes = {};
for (const file of (await readdir(resolve(classesRoot, 'nihon/sidecar'))).sort()) {
  if (file.endsWith('.class'))
    classes[`nihon/sidecar/${file}`] = sha256(
      await readFile(resolve(classesRoot, 'nihon/sidecar', file)),
    );
}
await writeFile(
  resolve(bootstrapRoot, 'compiled.json'),
  `${JSON.stringify(
    {
      sourceSha256: sha256(await readFile(source)),
      compiler: `Eclipse ECJ ${compilerVersion}`,
      compilerSha256,
      target: 'Java 17',
      classes,
    },
    null,
    2,
  )}\n`,
);
console.info('Built and checksummed original Java lifecycle adapter.');
