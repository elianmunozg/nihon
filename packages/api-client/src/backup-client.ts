import { print } from 'graphql';
import type { TypedDocumentNode } from '@graphql-typed-document-node/core';
import { ApiError } from './errors';
import { validateGraphqlEndpoint } from './client';
import {
  NihonCreateBackupDocument,
  NihonRestoreBackupDocument,
  NihonRestoreStatusDocument,
  NihonValidateBackupDocument,
} from './generated';
import type { PartialBackupFlagsInput } from './generated';

/** Main-only native-file transport. Documents and input fields come from codegen. */
export class BackupApi {
  readonly endpoint: string;
  constructor(
    endpoint: string,
    private readonly request: typeof fetch = globalThis.fetch,
  ) {
    this.endpoint = validateGraphqlEndpoint(endpoint);
  }
  private async run<T, V>(
    document: TypedDocumentNode<T, V>,
    variables: V,
    file?: Uint8Array,
    signal?: AbortSignal,
  ): Promise<T> {
    const query = print(document);
    let body: string | FormData;
    if (file) {
      body = new FormData();
      body.set('operations', JSON.stringify({ query, variables }));
      // v2.4.2366's multipart parser supports top-level variables only.
      body.set('map', JSON.stringify({ '0': ['variables.backup'] }));
      body.set(
        '0',
        new Blob([new Uint8Array(file)], { type: 'application/octet-stream' }),
        'backup.tachibk',
      );
    } else body = JSON.stringify({ query, variables });
    try {
      const response = await this.request(this.endpoint, {
        method: 'POST',
        redirect: 'error',
        body,
        ...(typeof body === 'string' ? { headers: { 'content-type': 'application/json' } } : {}),
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(90_000)])
          : AbortSignal.timeout(90_000),
      });
      if (!response.ok) throw new Error(`Local server returned HTTP ${response.status}.`);
      const result = (await response.json()) as { data?: T; errors?: Array<{ message: string }> };
      if (result.errors?.length)
        throw new Error(result.errors.map((error) => error.message).join('; '));
      if (!result.data) throw new Error('Local server returned no backup result.');
      return result.data;
    } catch (cause) {
      throw new ApiError(
        'invalid-response',
        cause instanceof Error ? cause.message : String(cause),
        cause,
      );
    }
  }
  async create(flags: PartialBackupFlagsInput, signal?: AbortSignal) {
    const result = await this.run(NihonCreateBackupDocument, { flags }, undefined, signal);
    const path = result.createBackup.url;
    const url = new URL(path, this.endpoint);
    if (
      url.origin !== new URL(this.endpoint).origin ||
      !/^\/api\/graphql\/files\/backup\/[^/]+$/.test(url.pathname) ||
      url.search ||
      url.hash
    )
      throw new Error('The server returned an unsafe backup download URL.');
    const response = await this.request(url, {
      redirect: 'error',
      signal: signal ?? AbortSignal.timeout(90_000),
    });
    if (!response.ok) throw new Error(`Backup download returned HTTP ${response.status}.`);
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (!response.body) throw new Error('Backup download has no body.');
    const reader = response.body.getReader();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 64 * 1024 * 1024) throw new Error('Backup exceeds the 64 MiB export limit.');
        chunks.push(value);
      }
    } finally {
      await reader.cancel();
    }
    const output = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      output.set(chunk, offset);
      offset += chunk.length;
    }
    return output;
  }
  async validate(file: Uint8Array, signal?: AbortSignal) {
    return (await this.run(NihonValidateBackupDocument, { backup: null }, file, signal))
      .validateBackup;
  }
  async restore(file: Uint8Array, flags: PartialBackupFlagsInput) {
    return (await this.run(NihonRestoreBackupDocument, { backup: null, flags }, file))
      .restoreBackup;
  }
  async status(id: string) {
    return (await this.run(NihonRestoreStatusDocument, { id })).restoreStatus;
  }
}
