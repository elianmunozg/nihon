import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NihonBridge } from '../shared/bridge';
import type { SuwayomiStatus } from '../shared/suwayomi';
import { DEFAULT_APP_SETTINGS } from '../shared/app-settings';
import { DesktopRoot } from './DesktopRoot';

const apiMock = vi.hoisted(() => ({ create: vi.fn(), summary: vi.fn() }));
vi.mock('@nihon/api-client', () => ({ createNihonApi: apiMock.create }));
vi.mock('./App', () => ({
  App: ({ onDiagnostics }: { onDiagnostics: () => void }) => (
    <div>
      Menu preview<button onClick={onDiagnostics}>Open service diagnostics</button>
    </div>
  ),
}));
vi.mock('./audio/experience-context', () => ({
  useAudioExperience: () => ({ setScreen: () => undefined }),
}));
vi.mock('./extensions', () => ({
  ExtensionsScreen: () => null,
  SourcesScreen: () => null,
  ExtensionTrustSettings: () => null,
}));
vi.mock('./catalog', () => ({
  LibraryScreen: () => null,
  BrowseScreen: () => null,
  CatalogSettings: () => null,
}));

const ready: SuwayomiStatus = {
  state: 'ready',
  version: 'test-version',
  message: 'Ready',
  attempt: 1,
  endpoint: 'http://127.0.0.1:45678/api/graphql',
};

const summary = {
  name: 'Suwayomi-Server',
  version: 'test-version',
  installedExtensions: 3,
  sources: 7,
  categories: 2,
  extensionStores: [],
};

function desktopBridge(initial: Promise<SuwayomiStatus>) {
  let listener: ((status: SuwayomiStatus) => void) | undefined;
  const unsubscribe = vi.fn();
  const bridge: NihonBridge = {
    backups: {
      export: vi.fn(),
      pickAndValidate: vi.fn(),
      restore: vi.fn(),
      getStatus: vi.fn().mockResolvedValue({ state: 'idle', message: '' }),
      cancel: vi.fn(),
    },
    downloads: {
      getPolicy: vi.fn().mockResolvedValue({ deleteAfterRead: false }),
      setPolicy: vi.fn(),
      storage: vi.fn(),
      chooseLocation: vi.fn(),
    },
    reader: {
      progress: vi.fn().mockResolvedValue(undefined),
      flush: vi.fn().mockResolvedValue(undefined),
    },
    library: { load: vi.fn().mockResolvedValue(null), save: vi.fn() },
    repositories: { inspect: vi.fn() },
    app: {
      getSettings: vi.fn().mockResolvedValue({ ...DEFAULT_APP_SETTINGS, onboardingComplete: true }),
      setSettings: vi.fn(),
      chooseDataDirectory: vi.fn(),
      clearCaches: vi.fn(),
      exportDiagnostics: vi.fn(),
      copyDiagnostics: vi.fn(),
      reportError: vi.fn(),
      getLicenses: vi.fn(),
      openDocs: vi.fn(),
      restart: vi.fn(),
      onCloseRequested: () => () => {},
      confirmClose: vi.fn(),
      toggleFullscreen: vi.fn(),
      getInfo: vi
        .fn()
        .mockResolvedValue({ name: 'Nihon', version: 'test', platform: 'win32', milestone: 'M1' }),
    },
    window: {
      setFullscreen: vi.fn().mockResolvedValue(undefined),
      minimize: vi.fn().mockResolvedValue(undefined),
      toggleMaximize: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
    },
    suwayomi: {
      getStatus: vi.fn().mockReturnValue(initial),
      onStatusChange: vi.fn((callback) => {
        listener = callback;
        return unsubscribe;
      }),
      getLogs: vi.fn().mockResolvedValue(['[manager] Downloading the pinned release.']),
      restart: vi.fn().mockResolvedValue(undefined),
    },
    packs: {
      list: vi.fn().mockResolvedValue([]),
      load: vi.fn(),
      saveManifest: vi.fn(),
      saveAnalysis: vi.fn(),
      openFolder: vi.fn(),
    },
  };
  window.nihon = bridge;
  return { bridge, emit: (status: SuwayomiStatus) => listener?.(status), unsubscribe };
}

beforeEach(() => {
  apiMock.create.mockReset();
  apiMock.summary.mockReset();
  apiMock.create.mockResolvedValue({ getServerSummary: apiMock.summary });
  apiMock.summary.mockResolvedValue(summary);
});

afterEach(cleanup);

describe('desktop service connection', () => {
  it('shows actual download progress and the manager diagnostics', async () => {
    const harness = desktopBridge(
      Promise.resolve({
        state: 'downloading',
        version: 'test-version',
        message: 'Downloading the verified archive.',
        attempt: 1,
        progress: { receivedBytes: 50 * 1024 * 1024, totalBytes: 100 * 1024 * 1024, percent: 50 },
      }),
    );
    const view = render(<DesktopRoot />);
    expect(await screen.findByText('50%')).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Server download' })).toHaveAttribute(
      'value',
      String(50 * 1024 * 1024),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Show diagnostics' }));
    expect(await screen.findByText('[manager] Downloading the pinned release.')).toBeVisible();
    expect(harness.bridge.suwayomi.getLogs).toHaveBeenCalledOnce();
    view.unmount();
    expect(harness.unsubscribe).toHaveBeenCalledOnce();
  });

  it('keeps a newer ready event when the initial status reply arrives late', async () => {
    let resolveInitial: ((status: SuwayomiStatus) => void) | undefined;
    const harness = desktopBridge(
      new Promise((resolve) => {
        resolveInitial = resolve;
      }),
    );
    render(<DesktopRoot />);
    await waitFor(() => expect(harness.bridge.suwayomi.onStatusChange).toHaveBeenCalledOnce());
    act(() => harness.emit(ready));
    fireEvent.click(await screen.findByRole('button', { name: 'Open service diagnostics' }));
    expect(
      await screen.findByRole('heading', { name: 'Your reading service is ready.' }),
    ).toBeVisible();
    await act(async () => {
      resolveInitial?.({
        state: 'starting',
        version: 'test-version',
        message: 'Old snapshot',
        attempt: 1,
      });
      await Promise.resolve();
    });
    expect(screen.getByRole('heading', { name: 'Your reading service is ready.' })).toBeVisible();
    expect(screen.getByTestId('installed-extensions-count')).toHaveTextContent('3');
    expect(screen.getByTestId('sources-count')).toHaveTextContent('7');
  });

  it('retries a failed API proof without restarting a healthy server', async () => {
    apiMock.summary.mockRejectedValueOnce(new Error('The API query timed out.'));
    const harness = desktopBridge(Promise.resolve(ready));
    render(<DesktopRoot />);
    expect(await screen.findByText('The API query timed out.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Menu preview')).toBeVisible();
    expect(apiMock.summary).toHaveBeenCalledTimes(2);
    expect(harness.bridge.suwayomi.restart).not.toHaveBeenCalled();
  });
});
