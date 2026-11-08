import { execFile, spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import type { LaunchSpec, ManagedExit, ManagedServer } from './types';

function killTree(pid: number): Promise<void> {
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
    // The guardian itself is not a group leader; Java is launched in its own group.
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      /* Already gone. */
    }
  }
  return Promise.resolve();
}

export async function launchGuardedServer(spec: LaunchSpec): Promise<ManagedServer> {
  const guardian = spawn(process.execPath, [spec.guardianPath], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
  });
  let javaPid: number | undefined;
  let javaExit: ManagedExit | undefined;
  let resolveExit: (value: ManagedExit) => void = () => undefined;
  const exited = new Promise<ManagedExit>((resolve) => {
    resolveExit = resolve;
  });
  guardian.once('error', (error) =>
    resolveExit({ code: null, signal: null, reason: error.message }),
  );
  let failStart: (error: Error) => void = () => undefined;
  const started = new Promise<number>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new Error(
            'The Suwayomi guardian did not launch Java within 10 seconds. Check antivirus quarantine and retry.',
          ),
        ),
      10_000,
    );
    failStart = (error) => {
      clearTimeout(timer);
      reject(error);
    };
    guardian.once('error', failStart);
    guardian.once('exit', (code) => {
      if (!javaPid)
        failStart(
          new Error(
            `The Suwayomi guardian exited before Java started (code ${code}). Check the bundled runtime and antivirus quarantine.`,
          ),
        );
    });
    guardian.on('message', (message: unknown) => {
      if (!message || typeof message !== 'object' || !('type' in message)) return;
      if (message.type === 'line' && 'line' in message && typeof message.line === 'string')
        spec.onLine(message.line);
      if (message.type === 'started' && 'pid' in message && typeof message.pid === 'number') {
        clearTimeout(timer);
        javaPid = message.pid;
        resolve(message.pid);
      }
      if (message.type === 'failure' && 'reason' in message && typeof message.reason === 'string') {
        spec.onLine(message.reason);
        failStart(new Error(message.reason));
      }
      if (
        message.type === 'exit' &&
        'code' in message &&
        (typeof message.code === 'number' || message.code === null)
      ) {
        javaExit = {
          code: message.code,
          signal: 'signal' in message && typeof message.signal === 'string' ? message.signal : null,
        };
      }
    });
  });
  for (const stream of [guardian.stdout, guardian.stderr]) {
    stream?.on('data', (chunk: Buffer) =>
      spec.onLine(`[guardian] ${chunk.toString('utf8').trim()}`),
    );
  }
  guardian.once('exit', (code, signal) => {
    resolveExit(javaExit ?? { code, signal, reason: 'The server guardian exited.' });
  });
  const send = (message: object, onError: (error: Error) => void = () => undefined) => {
    if (!guardian.connected) {
      onError(new Error('The Suwayomi guardian connection is closed.'));
      return;
    }
    try {
      guardian.send(message, (error) => {
        if (error) onError(error);
      });
    } catch (error: unknown) {
      onError(error instanceof Error ? error : new Error(String(error)));
    }
  };
  const waitForExit = async (milliseconds: number): Promise<ManagedExit | 'timeout'> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<'timeout'>((resolve) => {
      timer = setTimeout(() => resolve('timeout'), milliseconds);
    });
    const result = await Promise.race([exited, deadline]);
    if (timer) clearTimeout(timer);
    return result;
  };
  send(
    {
      type: 'start',
      javaPath: spec.distribution.javaPath,
      jarPath: spec.distribution.jarPath,
      dataDir: spec.dataDir,
      port: spec.port,
      bootstrapDir: join(dirname(spec.guardianPath), 'bootstrap'),
    },
    failStart,
  );
  let pid: number;
  try {
    pid = await started;
  } catch (error: unknown) {
    send({ type: 'stop' });
    if ((await waitForExit(11_000)) === 'timeout' && guardian.pid) await killTree(guardian.pid);
    throw error;
  }
  const guardianPid = guardian.pid;
  if (!guardianPid) throw new Error('The Suwayomi guardian has no process identifier.');
  let stopTask: Promise<void> | undefined;
  const stop = async () => {
    send({ type: 'stop' });
    if ((await waitForExit(11_000)) === 'timeout') {
      spec.onLine(
        '[Nihon] Guardian did not stop in time; forcing Java and guardian process trees.',
      );
      await killTree(pid);
      await killTree(guardianPid);
      if ((await waitForExit(2_000)) === 'timeout')
        throw new Error(
          `Unable to terminate the Suwayomi process tree (Java PID ${pid}). Check process permissions.`,
        );
    }
  };
  return {
    pid,
    guardianPid,
    exited,
    async stop() {
      stopTask ??= stop();
      await stopTask;
    },
  };
}
