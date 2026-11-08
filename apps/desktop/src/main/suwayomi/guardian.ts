import { execFile, spawn } from 'node:child_process';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { delimiter, dirname, isAbsolute } from 'node:path';
import { createInterface } from 'node:readline';

interface StartMessage {
  type: 'start';
  javaPath: string;
  jarPath: string;
  dataDir: string;
  port: number;
  bootstrapDir: string;
}

function isStartMessage(value: unknown): value is StartMessage {
  if (!value || typeof value !== 'object') return false;
  return (
    'type' in value &&
    value.type === 'start' &&
    'javaPath' in value &&
    typeof value.javaPath === 'string' &&
    isAbsolute(value.javaPath) &&
    'jarPath' in value &&
    typeof value.jarPath === 'string' &&
    isAbsolute(value.jarPath) &&
    'dataDir' in value &&
    typeof value.dataDir === 'string' &&
    isAbsolute(value.dataDir) &&
    'bootstrapDir' in value &&
    typeof value.bootstrapDir === 'string' &&
    isAbsolute(value.bootstrapDir) &&
    'port' in value &&
    typeof value.port === 'number' &&
    Number.isInteger(value.port) &&
    value.port > 0 &&
    value.port <= 65_535
  );
}

function send(message: object): void {
  try {
    if (process.connected) process.send?.(message, undefined, undefined, () => undefined);
  } catch {
    // Losing the parent pipe is expected when Electron is terminated abruptly.
  }
}

let server: ChildProcessWithoutNullStreams | undefined;
let stopping = false;
let ended = false;

function forceTree(pid: number): Promise<void> {
  if (process.platform === 'win32') {
    return new Promise((resolve) =>
      execFile('taskkill.exe', ['/PID', String(pid), '/T', '/F'], { windowsHide: true }, () =>
        resolve(),
      ),
    );
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      /* Already exited. */
    }
  }
  return Promise.resolve();
}

async function stop(): Promise<void> {
  if (stopping) return;
  stopping = true;
  if (ended) return;
  if (!server) {
    process.exit(0);
    return;
  }
  // Our original Java adapter handles this as System.exit(0), running JVM hooks.
  server.stdin.write('stop\n', () => undefined);
  const timer = setTimeout(() => {
    if (server?.pid && !ended) {
      send({
        type: 'line',
        line: '[Nihon] Graceful stop timed out; force-killing the server process tree.',
      });
      void forceTree(server.pid).finally(() => {
        if (!ended) process.exit(1);
      });
    }
  }, 8_000);
  server.once('exit', () => clearTimeout(timer));
}

function start(message: StartMessage): void {
  if (server || stopping) return;
  const property = (key: string, value: string | number | boolean) =>
    `-Dsuwayomi.tachidesk.config.server.${key}=${value}`;
  const args = [
    '-Djava.awt.headless=true',
    property('rootDir', message.dataDir),
    property('ip', '127.0.0.1'),
    property('port', message.port),
    property('webUIEnabled', false),
    property('initialOpenInBrowserEnabled', false),
    property('systemTrayEnabled', false),
    property('kcefEnabled', false),
    '-cp',
    `${message.bootstrapDir}${delimiter}${message.jarPath}`,
    'nihon.sidecar.NihonSidecarBootstrap',
    message.jarPath,
  ];
  server = spawn(message.javaPath, args, {
    cwd: dirname(message.jarPath),
    windowsHide: true,
    detached: process.platform !== 'win32',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const child = server;
  child.stdin.on('error', () => undefined);
  for (const [name, stream] of [
    ['stdout', child.stdout],
    ['stderr', child.stderr],
  ] as const) {
    createInterface({ input: stream }).on('line', (line) =>
      send({ type: 'line', line: `[${name}] ${line}` }),
    );
  }
  child.once('spawn', () => send({ type: 'started', pid: child.pid }));
  child.once('error', (error) => {
    ended = true;
    send({
      type: 'failure',
      reason: `Cannot launch bundled Java: ${error.message}. Check file permissions and antivirus quarantine.`,
    });
    process.exitCode = 1;
    if (process.connected) process.disconnect();
  });
  child.once('exit', (code, signal) => {
    ended = true;
    send({ type: 'exit', code, signal });
    if (process.connected) process.disconnect();
    process.exitCode = code ?? (stopping ? 0 : 1);
  });
  child.once('close', () => {
    if (ended) process.exit();
  });
}

process.on('message', (message: unknown) => {
  if (isStartMessage(message)) start(message);
  else if (message && typeof message === 'object' && 'type' in message && message.type === 'stop')
    void stop();
});
process.once('disconnect', () => void stop());
process.once('SIGTERM', () => void stop());
process.once('SIGINT', () => void stop());

// Refuse accidental execution outside the private fork channel.
if (!process.send) {
  console.error('Nihon Suwayomi guardian must be launched by the desktop process.');
  process.exit(1);
}
