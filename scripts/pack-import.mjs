import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { importPack, formatImportReport } from '../packages/audio/src/importer/index.ts';

function defaultUserData() {
  if (process.env.NIHON_USER_DATA_DIR) return resolve(process.env.NIHON_USER_DATA_DIR);
  if (process.platform === 'win32') {
    if (!process.env.APPDATA) throw new Error('APPDATA is unavailable; set NIHON_USER_DATA_DIR.');
    return join(process.env.APPDATA, 'Nihon');
  }
  if (process.platform === 'darwin') return join(homedir(), 'Library/Application Support/Nihon');
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'Nihon');
}

const args = process.argv.slice(2);
let sourceDir;
let name;
let packsDir;
let dryRun = false;
let json = false;
for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === '--name' || arg === '--packs-dir') {
    const value = args[++index];
    if (!value || value.startsWith('--')) throw new Error(`${arg} needs a value.`);
    if (arg === '--name') name = value;
    else packsDir = value;
  } else if (arg === '--dry-run') dryRun = true;
  else if (arg === '--json') json = true;
  else if (arg === '--help' || arg === '-h') {
    console.info(
      'Usage: npm run pack:import -- [source-folder] [--name KHS] [--packs-dir folder] [--dry-run] [--json]',
    );
    console.info(
      'Default source: your Downloads/KHS folder. Default destination: Nihon userData/packs.',
    );
    process.exit(0);
  } else if (arg?.startsWith('-') || sourceDir) throw new Error(`Unexpected argument: ${arg}`);
  else sourceDir = arg;
}
sourceDir = resolve(sourceDir ?? join(homedir(), 'Downloads', 'KHS'));
try {
  const report = await importPack({
    sourceDir,
    name: name ?? basename(sourceDir),
    packsDir: resolve(packsDir ?? join(defaultUserData(), 'packs')),
    dryRun,
  });
  console.info(json ? JSON.stringify(report, null, 2) : formatImportReport(report));
} catch (error) {
  console.error(`Pack import failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
