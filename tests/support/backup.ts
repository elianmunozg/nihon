import { gzipSync } from 'node:zlib';
function integer(value: bigint | number): Buffer {
  let next = BigInt(value);
  const bytes: number[] = [];
  do {
    bytes.push(Number(next & 127n) | (next > 127n ? 128 : 0));
    next >>= 7n;
  } while (next);
  return Buffer.from(bytes);
}
function record(field: number, value: string | Buffer): Buffer {
  const bytes = Buffer.from(value);
  return Buffer.concat([integer(field * 8 + 2), integer(bytes.length), bytes]);
}
function scalar(field: number, value: number | bigint): Buffer {
  return Buffer.concat([integer(field * 8), integer(value)]);
}
/** Original metadata only; verified v2.4.2366 ProtoNumbers, no page or audio content. */
export function generatedBackup(): Buffer {
  const source = 123456789n;
  const chapter = Buffer.concat([
    record(1, '/original-fixture/chapter-1'),
    record(2, 'Original chapter'),
    scalar(4, 1),
    scalar(6, 7),
  ]);
  const history = Buffer.concat([
    record(1, '/original-fixture/chapter-1'),
    scalar(2, 1700000000000n),
  ]);
  const manga = Buffer.concat([
    scalar(1, source),
    record(2, '/original-fixture'),
    record(3, 'Original backup fixture'),
    record(16, chapter),
    scalar(17, 1),
    scalar(100, 1),
    record(104, history),
  ]);
  return gzipSync(
    Buffer.concat([
      record(1, manga),
      record(2, Buffer.concat([record(1, 'Original category'), scalar(2, 1)])),
      record(101, Buffer.concat([record(1, 'Missing fixture source'), scalar(2, source)])),
    ]),
  );
}
