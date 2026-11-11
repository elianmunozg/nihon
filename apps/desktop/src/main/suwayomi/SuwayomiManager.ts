import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SuwayomiStatus } from '../../shared/suwayomi';
import { provisionDistribution } from './artifacts';
import { SUWAYOMI_VERSION } from './config';
import { launchGuardedServer } from './guardian-client';
import { RotatingLog } from './logs';
import { abortableDelay, chooseLoopbackPort, prepareDataDirectory, probeGraphQL } from './runtime';
import type { ManagedExit, ManagedServer, ManagerDependencies, StatusUpdate } from './types';

export interface SuwayomiManagerOptions {
  userDataDir: string;
  dataDirectory?: string;
  portOverride?: number;
  resourcesDir?: string;
  guardianPath?: string;
  archivePath?: string;
  platform?: NodeJS.Platform;
  arch?: string;
  healthTimeoutMs?: number;
  maxRestarts?: number;
  dependencies?: Partial<ManagerDependencies>;
}

function failureMessage(error: unknown): string {
  if (
    error instanceof Error &&
    'code' in error &&
    (error.code === 'EACCES' || error.code === 'EPERM')
  ) {
    return 'Nihon cannot write or execute its dedicated Suwayomi files. Check folder permissions and antivirus quarantine, then retry.';
  }
  if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
    return 'A required Suwayomi or Java file is missing. Antivirus may have quarantined it. Restore or allow the file and retry to repair the cache.';
  }
  return error instanceof Error ? error.message : String(error);
}

function describeExit(exit: ManagedExit): string {
  return `Suwayomi exited unexpectedly (code ${exit.code ?? 'none'}${exit.signal ? `, signal ${exit.signal}` : ''}). ${exit.reason ?? 'See diagnostics for the server output. A port conflict or quarantined runtime file can prevent startup.'}`;
}

/** Owns one server lifetime; all privileged work remains in the main process. */
export class SuwayomiManager {
  readonly #options: SuwayomiManagerOptions;
  readonly #dependencies: ManagerDependencies;
  readonly #log: RotatingLog;
  readonly #listeners = new Set<(status: SuwayomiStatus) => void>();
  #status: SuwayomiStatus = {
    state: 'stopped',
    version: SUWAYOMI_VERSION,
    message: 'The reading service is stopped.',
    attempt: 0,
  };
  #controller: AbortController | undefined;
  #runTask: Promise<void> | undefined;
  #startTask: Promise<SuwayomiStatus> | undefined;
  #settleStart: ((status: SuwayomiStatus) => void) | undefined;
  #server: ManagedServer | undefined;
  #attempt = 0;

  constructor(options: SuwayomiManagerOptions) {
    this.#options = options;
    this.#log = new RotatingLog(join(options.userDataDir, 'suwayomi', 'logs'));
    this.#dependencies = {
      provision: provisionDistribution,
      choosePort: () => chooseLoopbackPort(options.portOverride),
      launch: launchGuardedServer,
      probe: probeGraphQL,
      delay: abortableDelay,
      prepareData: (userData) => prepareDataDirectory(userData, options.dataDirectory),
      ...options.dependencies,
    };
  }

  getStatus(): SuwayomiStatus {
    return structuredClone(this.#status);
  }

  getLogs(): string[] {
    return this.#log.getLines();
  }

  onStatusChange(listener: (status: SuwayomiStatus) => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  start(): Promise<SuwayomiStatus> {
    if (this.#runTask && this.#status.state === 'crashed')
      return this.#runTask.then(() => this.start());
    if (this.#runTask)
      return this.#status.state === 'ready'
        ? Promise.resolve(this.getStatus())
        : (this.#startTask ?? Promise.resolve(this.getStatus()));
    const controller = new AbortController();
    this.#controller = controller;
    this.#attempt = 1;
    this.#startTask = new Promise((resolve) => {
      this.#settleStart = resolve;
    });
    this.#publish({ state: 'starting', message: 'Preparing your local reading service.' });
    this.#runTask = this.#run(controller.signal).finally(() => {
      this.#runTask = undefined;
    });
    return this.#startTask;
  }

  async stop(): Promise<void> {
    this.#controller?.abort(new Error('The reading service was stopped.'));
    await this.#server?.stop();
    await this.#runTask;
    await this.#removeConnection();
    this.#publish({ state: 'stopped', message: 'The reading service is stopped.' });
    await this.#log.flush();
  }

  async restart(): Promise<SuwayomiStatus> {
    await this.stop();
    return this.start();
  }

  #publish(update: StatusUpdate): void {
    this.#status = { ...update, version: SUWAYOMI_VERSION, attempt: this.#attempt };
    for (const listener of this.#listeners) {
      try {
        listener(this.getStatus());
      } catch (error: unknown) {
        this.#log.write(`A status listener failed: ${failureMessage(error)}`);
      }
    }
    if (['ready', 'crashed', 'stopped'].includes(update.state)) {
      this.#settleStart?.(this.getStatus());
      this.#settleStart = undefined;
    }
  }

  async #run(signal: AbortSignal): Promise<void> {
    try {
      const dataDir = await this.#dependencies.prepareData(this.#options.userDataDir);
      signal.throwIfAborted();
      const distribution = await this.#dependencies.provision({
        userDataDir: this.#options.userDataDir,
        ...(this.#options.resourcesDir ? { resourcesDir: this.#options.resourcesDir } : {}),
        ...(this.#options.archivePath ? { archivePath: this.#options.archivePath } : {}),
        platform: this.#options.platform ?? process.platform,
        arch: this.#options.arch ?? process.arch,
        signal,
        onStatus: (status) => this.#publish(status),
        onLine: (line) => this.#log.write(line),
      });
      const maxRestarts = this.#options.maxRestarts ?? 2;
      let lastFailure = '';
      for (let restart = 0; !signal.aborted; restart += 1) {
        this.#attempt = restart + 1;
        const healthController = new AbortController();
        let child: ManagedServer | undefined;
        try {
          const port = await this.#dependencies.choosePort();
          signal.throwIfAborted();
          const endpoint = `http://127.0.0.1:${port}/api/graphql`;
          this.#publish({
            state: 'starting',
            message: restart
              ? `Restarting the local service after an unexpected exit (attempt ${this.#attempt}).`
              : 'Starting the local service and waiting for GraphQL.',
          });
          this.#log.write(
            `Starting ${SUWAYOMI_VERSION} on 127.0.0.1:${port}; dedicated data directory: ${dataDir}`,
          );
          child = await this.#dependencies.launch({
            distribution,
            dataDir,
            port,
            guardianPath: this.#options.guardianPath ?? join(__dirname, 'guardian.cjs'),
            onLine: (line) => this.#log.write(line),
          });
          this.#server = child;
          signal.throwIfAborted();
          const healthSignal = AbortSignal.any([signal, healthController.signal]);
          await Promise.race([
            this.#waitForHealth(endpoint, healthSignal),
            child.exited.then((exit) => {
              throw new Error(describeExit(exit));
            }),
          ]);
          signal.throwIfAborted();
          await this.#writeConnection(endpoint, child.pid);
          this.#publish({
            state: 'ready',
            message: 'Your local reading service is ready.',
            endpoint,
            pid: child.pid,
            guardianPid: child.guardianPid,
          });
          this.#log.write(
            `GraphQL is ready at ${endpoint}. Java PID ${child.pid}; guardian PID ${child.guardianPid}.`,
          );
          const exit = await child.exited;
          if (!signal.aborted) throw new Error(describeExit(exit));
        } catch (error: unknown) {
          if (signal.aborted) break;
          lastFailure = failureMessage(error);
          this.#log.write(lastFailure);
        } finally {
          healthController.abort();
          await child?.stop();
          if (this.#server === child) this.#server = undefined;
          await this.#removeConnection();
        }
        if (signal.aborted) break;
        if (restart >= maxRestarts) {
          this.#publish({
            state: 'crashed',
            message: `The reading service could not stay running after ${this.#attempt} attempts.`,
            error: lastFailure,
          });
          return;
        }
        this.#publish({
          state: 'starting',
          message: `The local service exited. Retrying on a new local port. ${lastFailure}`,
        });
        await this.#dependencies.delay(Math.min(2_000, 300 * 2 ** restart), signal);
      }
    } catch (error: unknown) {
      if (!signal.aborted) {
        const reason = failureMessage(error);
        this.#log.write(reason);
        this.#publish({
          state: 'crashed',
          message: 'The local reading service could not start.',
          error: reason,
        });
      }
    } finally {
      await this.#removeConnection();
      if (signal.aborted)
        this.#publish({ state: 'stopped', message: 'The reading service is stopped.' });
      await this.#log.flush();
    }
  }

  async #waitForHealth(endpoint: string, signal: AbortSignal): Promise<void> {
    const deadline = Date.now() + (this.#options.healthTimeoutMs ?? 120_000);
    let interval = 100;
    while (Date.now() < deadline) {
      signal.throwIfAborted();
      try {
        if (await this.#dependencies.probe(endpoint, signal)) return;
      } catch (error: unknown) {
        if (signal.aborted) throw error;
      }
      await this.#dependencies.delay(interval, signal);
      interval = Math.min(2_000, interval * 2);
    }
    throw new Error(
      'Suwayomi did not answer GraphQL before the startup timeout. Check diagnostics for a port conflict, permissions, or an antivirus-quarantined Java file, then retry.',
    );
  }

  async #writeConnection(endpoint: string, pid: number): Promise<void> {
    const directory = join(this.#options.userDataDir, 'suwayomi');
    await mkdir(directory, { recursive: true });
    await writeFile(
      join(directory, 'connection.json'),
      JSON.stringify({ endpoint, version: SUWAYOMI_VERSION, pid }),
      { mode: 0o600 },
    );
  }

  async #removeConnection(): Promise<void> {
    await unlink(join(this.#options.userDataDir, 'suwayomi', 'connection.json')).catch(
      (error: unknown) => {
        if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT'))
          this.#log.write(`Cannot clear the service connection file: ${failureMessage(error)}`);
      },
    );
  }
}
