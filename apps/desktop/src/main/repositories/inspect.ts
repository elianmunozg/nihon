import { validateRepositoryUrl } from '@nihon/api-client';
import { gunzipSync } from 'node:zlib';
import type { RepositoryHealth } from '../../shared/repositories';

const TIMEOUT_MS = 12_000;
const MAX_BYTES = 16 * 1024 * 1024;
const decoder = new TextDecoder('utf-8', { fatal: true });

interface InspectionOptions {
  fetch?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonempty(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function jsonIndexCount(value: unknown): number | undefined {
  // Legacy indexes use these documented APK metadata keys. Suwayomi performs the
  // definitive parse and any repo.json/index_v2 migration when the store is added.
  if (
    Array.isArray(value) &&
    value.every(
      (entry: unknown) =>
        object(entry) &&
        ['name', 'pkg', 'apk', 'lang', 'version'].every((key) => nonempty(entry[key])) &&
        Number.isSafeInteger(entry.code) &&
        Array.isArray(entry.sources),
    )
  ) {
    return value.length;
  }
  if (object(value) && object(value.meta)) {
    const metadata = value.meta;
    if (['name', 'website', 'signingKeyFingerprint'].every((key) => nonempty(metadata[key]))) {
      validateRepositoryUrl(String(metadata.website));
      if (value.index_v2 != null) validateRepositoryUrl(String(value.index_v2));
      return undefined;
    }
  }
  if (
    object(value) &&
    ['name', 'badgeLabel', 'signingKey'].every((key) => nonempty(value[key])) &&
    object(value.contact) &&
    nonempty(value.contact.website)
  ) {
    validateRepositoryUrl(value.contact.website);
    if (value.extensionListUrl != null) validateRepositoryUrl(String(value.extensionListUrl));
    if (object(value.extensionList) && Array.isArray(value.extensionList.extensions)) {
      const extensions: unknown[] = value.extensionList.extensions;
      if (
        extensions.every(
          (entry) =>
            object(entry) &&
            ['name', 'packageName', 'extensionLib', 'versionName'].every((key) =>
              nonempty(entry[key]),
            ) &&
            object(entry.resources) &&
            nonempty(entry.resources.apkUrl) &&
            Number.isSafeInteger(entry.versionCode),
        )
      ) {
        return extensions.length;
      }
    } else if (nonempty(value.extensionListUrl)) return undefined;
  }
  throw new Error('This JSON is not a supported extension repository index.');
}

interface ProtoField {
  number: number;
  wire: number;
  bytes?: Uint8Array;
}

// A bounded structural reader, not an extension runtime. Field numbers come from
// the pinned server's NetworkExtensionStore.kt. Unknown protobuf fields are skipped.
function protoFields(bytes: Uint8Array): ProtoField[] {
  let offset = 0;
  const readVarint = (): number => {
    let value = 0;
    let factor = 1;
    for (let index = 0; index < 10; index += 1) {
      const byte = bytes[offset++];
      if (byte === undefined) throw new Error('Truncated protobuf index.');
      // Lengths/tags fit safe integers. Large scalar values only need skipping.
      value += (byte & 127) * factor;
      if (!(byte & 128)) return value;
      factor *= 128;
    }
    throw new Error('Malformed protobuf index.');
  };
  const fields: ProtoField[] = [];
  while (offset < bytes.length) {
    const tag = readVarint();
    const number = Math.floor(tag / 8);
    const wire = tag % 8;
    if (!Number.isSafeInteger(tag) || number < 1) throw new Error('Invalid protobuf tag.');
    if (wire === 2) {
      const length = readVarint();
      if (!Number.isSafeInteger(length) || length < 0 || offset + length > bytes.length) {
        throw new Error('Truncated protobuf index.');
      }
      fields.push({ number, wire, bytes: bytes.subarray(offset, offset + length) });
      offset += length;
    } else if (wire === 0) {
      readVarint();
      fields.push({ number, wire });
    } else if (wire === 1 || wire === 5) {
      offset += wire === 1 ? 8 : 4;
      if (offset > bytes.length) throw new Error('Truncated protobuf index.');
      fields.push({ number, wire });
    } else {
      throw new Error('Unsupported protobuf wire type.');
    }
  }
  return fields;
}

function fieldBytes(fields: ProtoField[], number: number): Uint8Array | undefined {
  return fields.find((field) => field.number === number && field.wire === 2)?.bytes;
}

function textField(fields: ProtoField[], number: number): string {
  const bytes = fieldBytes(fields, number);
  if (!bytes) throw new Error('Missing repository metadata in protobuf index.');
  const value = decoder.decode(bytes);
  if (!value.trim() || [...value].some((character) => character.charCodeAt(0) < 32)) {
    throw new Error('Invalid repository metadata in protobuf index.');
  }
  return value;
}

function protobufIndexCount(bytes: Uint8Array): number | undefined {
  const fields = protoFields(bytes);
  textField(fields, 1); // store name
  textField(fields, 2); // badge label
  textField(fields, 3); // signing key
  const contact = fieldBytes(fields, 4);
  if (!contact) throw new Error('Missing repository contact in protobuf index.');
  validateRepositoryUrl(textField(protoFields(contact), 1));
  const list = fieldBytes(fields, 101);
  if (!list) {
    validateRepositoryUrl(textField(fields, 102));
    return undefined;
  }
  const extensions = protoFields(list).filter((field) => field.number === 1);
  for (const extension of extensions) {
    if (!extension.bytes) throw new Error('Invalid extension entry in protobuf index.');
    const entry = protoFields(extension.bytes);
    textField(entry, 1); // extension name
    textField(entry, 2); // package name
    textField(entry, 4); // extension library
    textField(entry, 6); // version name
    const resources = fieldBytes(entry, 3);
    if (!resources) throw new Error('Missing extension resources in protobuf index.');
    validateRepositoryUrl(textField(protoFields(resources), 1));
  }
  return extensions.length;
}

async function boundedBody(response: Response, maxBytes: number): Promise<Uint8Array> {
  const declared = Number(response.headers.get('content-length'));
  if (declared > maxBytes) throw new Error('Repository index exceeds the 16 MiB size limit.');
  if (!response.body) throw new Error('The repository returned an empty response.');
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) throw new Error('Repository index exceeds the 16 MiB size limit.');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}

export async function inspectRepository(
  input: unknown,
  options: InspectionOptions = {},
): Promise<RepositoryHealth> {
  let url = typeof input === 'string' ? input.trim() : '';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? TIMEOUT_MS);
  try {
    if (typeof input !== 'string') throw new Error('A repository index URL is required.');
    url = validateRepositoryUrl(input);
    const response = await (options.fetch ?? fetch)(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { accept: 'application/json, application/x-protobuf, application/octet-stream' },
    });
    if (!response.ok) throw new Error(`Repository request failed (HTTP ${response.status}).`);
    const resolvedUrl = validateRepositoryUrl(response.url || url);
    const body = await boundedBody(response, options.maxBytes ?? MAX_BYTES);
    // The server accepts raw gzip payloads as well as HTTP content-encoded bodies.
    const bytes =
      body[0] === 0x1f && body[1] === 0x8b
        ? gunzipSync(body, { maxOutputLength: options.maxBytes ?? MAX_BYTES })
        : body;
    if (!bytes.length) throw new Error('The repository returned an empty index.');
    const first = new TextDecoder().decode(bytes.subarray(0, 32)).trimStart()[0];
    const count =
      first === '[' || first === '{'
        ? jsonIndexCount(JSON.parse(decoder.decode(bytes)) as unknown)
        : protobufIndexCount(bytes);
    return { url, valid: true, resolvedUrl, ...(count === undefined ? {} : { count }) };
  } catch (error: unknown) {
    const message = controller.signal.aborted
      ? 'Repository request timed out after 12 seconds. Check the URL and connection, then retry.'
      : error instanceof SyntaxError
        ? 'The repository returned malformed JSON.'
        : error instanceof Error
          ? error.message === 'fetch failed'
            ? 'Cannot reach this repository. Check your connection and repository URL.'
            : error.message
          : 'Cannot inspect this repository index.';
    return { url, valid: false, message };
  } finally {
    clearTimeout(timeout);
  }
}
