// @vitest-environment node
import { gzipSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';
import { inspectRepository } from './inspect';

const indexUrl = 'https://example.test/index.min.json';
const legacyEntry = {
  name: 'Original fixture',
  pkg: 'example.extension.fixture',
  apk: 'fixture.apk',
  lang: 'en',
  code: 1,
  version: '1.0',
  sources: [],
};

function fetchResponse(body: string | Uint8Array, init: ResponseInit = {}): typeof fetch {
  return vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      new Response(typeof body === 'string' ? body : new Uint8Array(body).buffer, init),
    );
}

function varint(value: number): number[] {
  const result: number[] = [];
  do {
    const next = value % 128;
    value = Math.floor(value / 128);
    result.push(next | (value ? 128 : 0));
  } while (value);
  return result;
}

function field(number: number, value: string | Uint8Array): Uint8Array {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  return new Uint8Array([...varint(number * 8 + 2), ...varint(bytes.length), ...bytes]);
}

function storeIndex(): Uint8Array {
  return new Uint8Array([
    ...field(1, 'Original test store'),
    ...field(2, 'TEST'),
    ...field(3, 'fixture-signing-key'),
    ...field(4, field(1, 'https://example.test/')),
    ...field(101, new Uint8Array()),
  ]);
}

describe('repository index inspection', () => {
  it('accepts a reachable JSON extension index and canonicalizes whitespace', async () => {
    const fetch = fetchResponse(JSON.stringify([legacyEntry]));
    await expect(inspectRepository(`  ${indexUrl}  `, { fetch })).resolves.toMatchObject({
      url: indexUrl,
      valid: true,
      count: 1,
    });
    expect(fetch).toHaveBeenCalledWith(indexUrl, expect.objectContaining({ redirect: 'follow' }));
  });

  it('accepts an empty repository without pretending it contains extensions', async () => {
    await expect(
      inspectRepository(indexUrl, { fetch: fetchResponse('[]') }),
    ).resolves.toMatchObject({
      valid: true,
      count: 0,
    });
  });

  it('accepts legacy repo metadata and modern JSON stores supported by the pinned server', async () => {
    const legacyMetadata = {
      meta: { name: 'Test', website: 'https://example.test/', signingKeyFingerprint: 'fixture' },
      index_v2: 'https://example.test/index.pb',
    };
    const modernStore = {
      name: 'Test',
      badgeLabel: 'TEST',
      signingKey: 'fixture',
      contact: { website: 'https://example.test/' },
      extensionList: { extensions: [] },
      extensionListUrl: null,
    };
    for (const store of [legacyMetadata, modernStore]) {
      expect(
        (await inspectRepository(indexUrl, { fetch: fetchResponse(JSON.stringify(store)) })).valid,
      ).toBe(true);
    }
  });

  it('checks protobuf store metadata and supports gzip payloads', async () => {
    for (const body of [storeIndex(), gzipSync(storeIndex())]) {
      await expect(
        inspectRepository('https://example.test/index.pb', { fetch: fetchResponse(body) }),
      ).resolves.toMatchObject({ valid: true, count: 0 });
    }
  });

  it('rejects random binary, HTML, malformed JSON and unrelated JSON', async () => {
    for (const body of [
      new Uint8Array([10, 255]),
      '<html>Not an index</html>',
      '[bad',
      '{}',
      '[{}]',
    ]) {
      await expect(
        inspectRepository(indexUrl, { fetch: fetchResponse(body) }),
      ).resolves.toMatchObject({
        valid: false,
        message: expect.any(String),
      });
    }
  });

  it('rejects unsafe URLs without a network request', async () => {
    const fetch = fetchResponse('[]');
    for (const input of [
      null,
      '',
      'file:///C:/index.json',
      'https://user:secret@example.test/index',
      `${indexUrl}#fragment`,
    ]) {
      expect((await inspectRepository(input, { fetch })).valid).toBe(false);
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('reports offline, HTTP errors and timeouts in readable language', async () => {
    const offline = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));
    expect((await inspectRepository(indexUrl, { fetch: offline })).message).toContain('connection');
    expect(
      (await inspectRepository(indexUrl, { fetch: fetchResponse('bad', { status: 404 }) })).message,
    ).toContain('HTTP 404');
    const stalled = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')), {
            once: true,
          });
        }),
    );
    expect((await inspectRepository(indexUrl, { fetch: stalled, timeoutMs: 1 })).message).toContain(
      'timed out',
    );
  });

  it('bounds both declared and streamed response sizes', async () => {
    const declared = fetchResponse('[]', { headers: { 'content-length': '100' } });
    const streamed = fetchResponse(JSON.stringify([legacyEntry]));
    for (const fetch of [declared, streamed]) {
      expect((await inspectRepository(indexUrl, { fetch, maxBytes: 20 })).message).toContain(
        'size limit',
      );
    }
    expect(
      (
        await inspectRepository(indexUrl, {
          fetch: fetchResponse(gzipSync(storeIndex())),
          maxBytes: 90,
        })
      ).valid,
    ).toBe(false);
  });

  it('resolves global fetch when invoked so requests can be mocked at the network boundary', async () => {
    vi.stubGlobal('fetch', fetchResponse('[]'));
    try {
      expect((await inspectRepository(indexUrl)).valid).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
