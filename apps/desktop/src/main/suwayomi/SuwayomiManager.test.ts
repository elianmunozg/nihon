// @vitest-environment node
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SuwayomiManager } from './SuwayomiManager';
import type {
  Distribution,
  ManagedExit,
  ManagedServer,
  ManagerDependencies,
  ProvisionContext,
} from './types';

const profiles: string[] = [];
const managers: SuwayomiManager[] = [];

afterEach(async () => {
  for (const manager of managers.splice(0)) await manager.stop();
  for (const directory of profiles.splice(0)) {
    const target = resolve(directory);
    if (
      dirname(target) !== resolve(tmpdir()) ||
      !basename(target).startsWith('nihon-manager-unit-')
    )
      throw new Error('Unsafe test cleanup path.');
    await rm(target, { recursive: true, force: true, maxRetries: 3 });
  }
});

function fakeServer(pid = 101): ManagedServer & { exit: (value: ManagedExit) => void } {
  let exit: (value: ManagedExit) => void = () => undefined;
  const exited = new Promise<ManagedExit>((resolve) => {
    exit = resolve;
  });
  return {
    pid,
    guardianPid: pid + 1000,
    exited,
    exit,
    stop: vi.fn(async () => {
      exit({ code: 0, signal: null });
    }),
  };
}

async function setup(
  overrides: Partial<ManagerDependencies> = {},
  maxRestarts = 2,
  healthTimeoutMs = 120_000,
) {
  const userDataDir = await mkdtemp(join(tmpdir(), 'nihon-manager-unit-'));
  profiles.push(userDataDir);
  const child = fakeServer();
  const dependencies: ManagerDependencies = {
    prepareData: vi.fn(async () => join(userDataDir, 'dedicated-data')),
    provision: vi.fn(async (context) => {
      context.onStatus({
        state: 'downloading',
        message: 'Downloading',
        progress: { receivedBytes: 1, totalBytes: 4, percent: 25 },
      });
      context.onStatus({ state: 'extracting', message: 'Extracting' });
      return { directory: '/runtime', javaPath: '/runtime/java', jarPath: '/runtime/server.jar' };
    }),
    choosePort: vi.fn(async () => 50_001),
    launch: vi.fn(async () => child),
    probe: vi.fn(async () => true),
    delay: vi.fn(async () => undefined),
    ...overrides,
  };
  const manager = new SuwayomiManager({
    userDataDir,
    guardianPath: '/guardian.cjs',
    healthTimeoutMs,
    maxRestarts,
    dependencies,
  });
  managers.push(manager);
  return { manager, dependencies, child, userDataDir };
}

describe('Suwayomi lifecycle state machine', () => {
  it('publishes real provisioning progress, starts once, and waits for health', async () => {
    const setupResult = await setup();
    const { manager } = setupResult;
    const states: string[] = [];
    manager.onStatusChange((status) => states.push(status.state));
    const first = manager.start();
    expect(manager.start()).toBe(first);
    expect(await first).toMatchObject({
      state: 'ready',
      endpoint: 'http://127.0.0.1:50001/api/graphql',
      pid: 101,
    });
    expect(states).toEqual(['starting', 'downloading', 'extracting', 'starting', 'ready']);
    expect(setupResult.dependencies.launch).toHaveBeenCalledTimes(1);
    expect(setupResult.dependencies.probe).toHaveBeenCalledWith(
      'http://127.0.0.1:50001/api/graphql',
      expect.any(AbortSignal),
    );
    await manager.stop();
    expect(setupResult.child.stop).toHaveBeenCalled();
    expect(manager.getStatus().state).toBe('stopped');
  });

  it('bounds unexpected-exit restarts and chooses a fresh port on every attempt', async () => {
    const children = [fakeServer(201), fakeServer(202), fakeServer(203)];
    const launch = vi.fn(async () => {
      const child = children[launch.mock.calls.length - 1];
      if (!child) throw new Error('No fake child.');
      return child;
    });
    const base = await setup({ launch });
    const { manager } = base;
    expect((await manager.start()).state).toBe('ready');
    children[0]?.exit({ code: 1, signal: null });
    await vi.waitFor(() => expect(manager.getStatus().pid).toBe(202));
    children[1]?.exit({ code: 1, signal: null });
    await vi.waitFor(() => expect(manager.getStatus().pid).toBe(203));
    children[2]?.exit({ code: 1, signal: null });
    await vi.waitFor(() => expect(manager.getStatus().state).toBe('crashed'));
    expect(launch).toHaveBeenCalledTimes(3);
    expect(base.dependencies.choosePort).toHaveBeenCalledTimes(3);
    expect(manager.getStatus()).toMatchObject({
      attempt: 3,
      error: expect.stringContaining('exited unexpectedly'),
    });
  });

  it('enters crashed with a readable timeout and stops the failed child', async () => {
    const { manager, child } = await setup({ probe: vi.fn(async () => false) }, 0, 0);
    const status = await manager.start();
    expect(status).toMatchObject({
      state: 'crashed',
      error: expect.stringContaining('startup timeout'),
    });
    expect(child.stop).toHaveBeenCalled();
  });

  it('recovers a port conflict by launching on a newly selected loopback port', async () => {
    const next = fakeServer(301);
    const choosePort = vi.fn().mockResolvedValueOnce(50_001).mockResolvedValueOnce(50_002);
    const launch = vi
      .fn()
      .mockRejectedValueOnce(
        Object.assign(new Error('Address already in use'), { code: 'EADDRINUSE' }),
      )
      .mockResolvedValueOnce(next);
    const { manager } = await setup({ choosePort, launch });
    expect(await manager.start()).toMatchObject({
      state: 'ready',
      endpoint: 'http://127.0.0.1:50002/api/graphql',
      attempt: 2,
    });
    expect(launch.mock.calls.map((call) => call[0]?.port)).toEqual([50_001, 50_002]);
  });

  it('restarts explicitly after stopping the previous process', async () => {
    const first = fakeServer(401);
    const second = fakeServer(402);
    const launch = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    const { manager } = await setup({ launch });
    expect((await manager.start()).pid).toBe(401);
    expect((await manager.restart()).pid).toBe(402);
    expect(first.stop).toHaveBeenCalled();
    expect(manager.getStatus().attempt).toBe(1);
  });

  it('reports missing write permissions before launching any process', async () => {
    const { manager, dependencies } = await setup({
      prepareData: vi.fn(async () => {
        throw Object.assign(new Error('denied'), { code: 'EACCES' });
      }),
    });
    expect(await manager.start()).toMatchObject({
      state: 'crashed',
      error: expect.stringContaining('permissions'),
    });
    expect(dependencies.launch).not.toHaveBeenCalled();
  });

  it('reports first-download network failure without spawning Java', async () => {
    const { manager, dependencies } = await setup({
      provision: vi.fn(async () => {
        throw new Error('First launch needs internet access.');
      }),
    });
    expect(await manager.start()).toMatchObject({
      state: 'crashed',
      error: expect.stringContaining('internet'),
    });
    expect(dependencies.launch).not.toHaveBeenCalled();
  });

  it('stops during a pending download without starting Java or leaving a crashed state', async () => {
    const { manager, dependencies } = await setup({
      provision: vi.fn(
        (context: ProvisionContext) =>
          new Promise<Distribution>((_resolve, reject) => {
            context.signal.addEventListener('abort', () => reject(context.signal.reason), {
              once: true,
            });
          }),
      ),
    });
    const start = manager.start();
    await vi.waitFor(() => expect(dependencies.provision).toHaveBeenCalled());
    await manager.stop();
    expect((await start).state).toBe('stopped');
    expect(dependencies.launch).not.toHaveBeenCalled();
  });

  it('returns detached snapshots and supports unsubscribing listeners', async () => {
    const { manager } = await setup();
    const callback = vi.fn();
    const off = manager.onStatusChange(callback);
    const snapshot = manager.getStatus();
    snapshot.message = 'modified';
    expect(manager.getStatus().message).not.toBe('modified');
    off();
    await manager.stop();
    expect(callback).not.toHaveBeenCalled();
  });
});
