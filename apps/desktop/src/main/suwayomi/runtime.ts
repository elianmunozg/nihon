import { access, mkdir, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';

export async function chooseLoopbackPort(port = 0): Promise<number> {
  if (!Number.isInteger(port) || port < 0 || port > 65535)
    throw new Error('Invalid local server port.');
  return new Promise((resolve, reject) => {
    const listener = createServer();
    listener.once('error', reject);
    listener.listen(port, '127.0.0.1', () => {
      const address = listener.address();
      if (!address || typeof address === 'string') {
        listener.close();
        reject(new Error('Could not reserve a local Suwayomi port.'));
        return;
      }
      listener.close((error) => (error ? reject(error) : resolve(address.port)));
    });
  });
}

export async function prepareDataDirectory(
  userDataDir: string,
  override?: string,
): Promise<string> {
  const directory = override ?? join(userDataDir, 'suwayomi', 'data');
  await mkdir(directory, { recursive: true });
  await access(directory, constants.W_OK);
  // Initialize only; subsequent user settings (including extension stores) must survive.
  await writeFile(join(directory, 'server.conf'), 'server.extensionStores = []\n', {
    flag: 'wx',
  }).catch((error: unknown) => {
    if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
  });
  return directory;
}

export async function probeGraphQL(endpoint: string, signal: AbortSignal): Promise<boolean> {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query: 'query NihonHealth { __typename }' }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(3_000)]),
  });
  if (!response.ok) return false;
  const body: unknown = await response.json();
  return (
    typeof body === 'object' &&
    body !== null &&
    'data' in body &&
    typeof body.data === 'object' &&
    body.data !== null &&
    '__typename' in body.data &&
    typeof body.data.__typename === 'string'
  );
}

export function abortableDelay(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const done = () => {
      signal.removeEventListener('abort', abort);
      resolve();
    };
    const timer = setTimeout(done, milliseconds);
    const abort = () => {
      clearTimeout(timer);
      reject(signal.reason ?? new Error('Operation cancelled.'));
    };
    signal.addEventListener('abort', abort, { once: true });
  });
}
