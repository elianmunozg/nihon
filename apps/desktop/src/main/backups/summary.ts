import { gunzipSync } from 'node:zlib';
import type { BackupSummary } from '../../shared/backups';

export const MAX_BACKUP_BYTES = 64 * 1024 * 1024;
// Only metadata is inspected here. Suwayomi remains the authoritative format validator.
// ProtoNumbers are verified against the v2.4.2366 backup models (see DECISIONS.md).
function fields(bytes: Uint8Array): Array<{ number: number; bytes?: Uint8Array }> {
  let offset = 0;
  function integer(): bigint {
    let result = 0n;
    for (let shift = 0n; shift < 70n; shift += 7n) {
      const next = bytes[offset++];
      if (next === undefined) throw new Error('Truncated protobuf value.');
      result |= BigInt(next & 127) << shift;
      if (!(next & 128)) return result;
    }
    throw new Error('Invalid protobuf integer.');
  }
  const result: Array<{ number: number; bytes?: Uint8Array }> = [];
  while (offset < bytes.length) {
    if (result.length >= 1_000_000) throw new Error('Backup contains too many fields.');
    const tag = integer();
    const number = Number(tag >> 3n),
      wire = Number(tag & 7n);
    if (!number || number > 536870911) throw new Error('Invalid protobuf tag.');
    if (wire === 0) {
      integer();
      result.push({ number });
      continue;
    }
    const length = wire === 1 ? 8 : wire === 5 ? 4 : wire === 2 ? Number(integer()) : -1;
    if (length < 0 || length > bytes.length - offset)
      throw new Error('Truncated or unsupported protobuf field.');
    const value = bytes.subarray(offset, offset + length);
    offset += length;
    result.push(wire === 2 ? { number, bytes: value } : { number });
  }
  return result;
}
export function summarizeBackup(compressed: Uint8Array): BackupSummary {
  if (!compressed.length || compressed.length > MAX_BACKUP_BYTES)
    throw new Error('Backup must be between 1 byte and 64 MiB.');
  try {
    const bytes = gunzipSync(compressed, { maxOutputLength: 256 * 1024 * 1024 });
    const root = fields(bytes);
    if (!root.some((field) => [1, 2, 101, 9000, 9001].includes(field.number)))
      throw new Error('No compatible backup records.');
    const manga = root.filter((field) => field.number === 1);
    let chapters = 0,
      history = 0;
    for (const item of manga) {
      if (!item.bytes) throw new Error('Invalid manga record.');
      const nested = fields(item.bytes);
      chapters += nested.filter((field) => field.number === 16).length;
      history += nested.filter((field) => field.number === 104).length;
    }
    const categories = root
      .filter((field) => field.number === 2)
      .map((field) => {
        if (!field.bytes) throw new Error('Invalid category record.');
        const name = fields(field.bytes).find((child) => child.number === 1)?.bytes;
        return name
          ? new TextDecoder('utf-8', { fatal: true }).decode(name).slice(0, 300)
          : 'Unnamed category';
      });
    return {
      manga: manga.length,
      chapters,
      history,
      categories,
      sourceCount: root.filter((field) => field.number === 101).length,
      hasServerSettings: root.some((field) => field.number === 9001),
    };
  } catch (cause) {
    throw new Error(
      'This file is corrupted, too large, or not a supported gzip protobuf backup (.tachibk / .proto.gz).',
      { cause },
    );
  }
}
