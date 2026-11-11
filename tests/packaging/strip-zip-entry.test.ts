// @vitest-environment node
import { expect, it } from 'vitest';
import { strToU8, unzipSync, zipSync } from 'fflate';
import { stripZipEntry } from '../../scripts/strip-zip-entry';

function fixture(zip64: boolean) {
  const bytes = Buffer.from(
    zipSync({
      'code/Original.class': strToU8('original generated code'),
      'res/raw/fallbackring.ogg': strToU8('generated test resource'),
      LICENSE: strToU8('original fixture notice'),
    }),
  );
  if (!zip64) return bytes;
  const end = bytes.length - 22,
    centralSize = bytes.readUInt32LE(end + 12),
    central = bytes.readUInt32LE(end + 16);
  const record = Buffer.alloc(56),
    locator = Buffer.alloc(20),
    tail = Buffer.from(bytes.subarray(end));
  record.writeUInt32LE(0x06064b50);
  record.writeBigUInt64LE(44n, 4);
  record.writeUInt16LE(45, 12);
  record.writeUInt16LE(45, 14);
  record.writeBigUInt64LE(3n, 24);
  record.writeBigUInt64LE(3n, 32);
  record.writeBigUInt64LE(BigInt(centralSize), 40);
  record.writeBigUInt64LE(BigInt(central), 48);
  locator.writeUInt32LE(0x07064b50);
  locator.writeBigUInt64LE(BigInt(end), 8);
  locator.writeUInt32LE(1, 16);
  tail.writeUInt16LE(0xffff, 8);
  tail.writeUInt16LE(0xffff, 10);
  tail.writeUInt32LE(0xffffffff, 12);
  tail.writeUInt32LE(0xffffffff, 16);
  return Buffer.concat([bytes.subarray(0, end), record, locator, tail]);
}
it.each([false, true])(
  'removes only the banned resource and preserves code/notices in ZIP64=%s',
  (zip64) => {
    const source = fixture(zip64),
      original = Buffer.from(source);
    const result = stripZipEntry(source, 'res/raw/fallbackring.ogg');
    const files = unzipSync(result);
    expect(Object.keys(files).sort()).toEqual(['LICENSE', 'code/Original.class']);
    expect(files['code/Original.class']).toEqual(strToU8('original generated code'));
    expect(files['LICENSE']).toEqual(strToU8('original fixture notice'));
    expect(source).toEqual(original);
    expect(stripZipEntry(source, 'res/raw/fallbackring.ogg')).toEqual(result);
    expect(() => stripZipEntry(source, 'missing.ogg')).toThrow('exactly one');
  },
);
