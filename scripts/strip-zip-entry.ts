/** Remove one resource while preserving every other compressed entry byte-for-byte, including ZIP64 JARs. */
export function stripZipEntry(input: Buffer, resource: string): Buffer {
  let end = input.length - 22;
  while (end >= Math.max(0, input.length - 65557) && input.readUInt32LE(end) !== 0x06054b50) end--;
  if (
    end < 0 ||
    input.readUInt32LE(end) !== 0x06054b50 ||
    end + 22 + input.readUInt16LE(end + 20) !== input.length
  )
    throw new Error('Invalid ZIP end record.');
  if (input.readUInt16LE(end + 4) || input.readUInt16LE(end + 6))
    throw new Error('Multi-volume ZIPs are unsupported.');
  const locator = end - 20;
  const zip64 = locator >= 0 && input.readUInt32LE(locator) === 0x07064b50;
  const integer = (offset: number) => {
    const value = Number(input.readBigUInt64LE(offset));
    if (!Number.isSafeInteger(value) || value < 0 || value > input.length)
      throw new Error('Invalid ZIP64 offset.');
    return value;
  };
  const end64 = zip64 ? integer(locator + 8) : 0;
  if (zip64 && input.readUInt32LE(end64) !== 0x06064b50)
    throw new Error('Invalid ZIP64 end record.');
  const count = zip64 ? Number(input.readBigUInt64LE(end64 + 32)) : input.readUInt16LE(end + 10);
  const centralSize = zip64 ? integer(end64 + 40) : input.readUInt32LE(end + 12);
  const central = zip64 ? integer(end64 + 48) : input.readUInt32LE(end + 16);
  const entries: Array<{
    name: string;
    offset: number;
    record: Buffer;
    offset64?: number;
    replacement?: number;
  }> = [];
  let cursor = central;
  for (let index = 0; index < count; index++) {
    if (input.readUInt32LE(cursor) !== 0x02014b50) throw new Error('Invalid ZIP directory.');
    const length =
      46 +
      input.readUInt16LE(cursor + 28) +
      input.readUInt16LE(cursor + 30) +
      input.readUInt16LE(cursor + 32);
    const record = Buffer.from(input.subarray(cursor, cursor + length));
    const name = record.subarray(46, 46 + record.readUInt16LE(28)).toString('utf8');
    let offset = record.readUInt32LE(42),
      offset64: number | undefined;
    if (offset === 0xffffffff) {
      let extra = 46 + record.readUInt16LE(28);
      const extraEnd = extra + record.readUInt16LE(30);
      while (extra + 4 <= extraEnd) {
        const id = record.readUInt16LE(extra),
          size = record.readUInt16LE(extra + 2);
        if (id === 1) {
          offset64 =
            extra +
            4 +
            (record.readUInt32LE(24) === 0xffffffff ? 8 : 0) +
            (record.readUInt32LE(20) === 0xffffffff ? 8 : 0);
          offset = Number(record.readBigUInt64LE(offset64));
          break;
        }
        extra += 4 + size;
      }
      if (offset64 === undefined) throw new Error('Missing ZIP64 local offset.');
    }
    if (
      !Number.isSafeInteger(offset) ||
      offset < 0 ||
      offset >= central ||
      input.readUInt32LE(offset) !== 0x04034b50
    )
      throw new Error('Invalid ZIP local record.');
    entries.push({ name, offset, record, ...(offset64 !== undefined ? { offset64 } : {}) });
    cursor += length;
  }
  if (
    cursor !== central + centralSize ||
    entries.filter((entry) => entry.name === resource).length !== 1
  )
    throw new Error('Expected exactly one removable resource in a complete ZIP directory.');
  const groups = new Map<number, typeof entries>();
  for (const entry of entries)
    groups.set(entry.offset, [...(groups.get(entry.offset) ?? []), entry]);
  const local = [...groups].sort(([a], [b]) => a - b);
  const chunks: Buffer[] = [input.subarray(0, local[0]![0])];
  let position = chunks[0]!.length;
  local.forEach(([offset, group], index) => {
    const limit = local[index + 1]?.[0] ?? central;
    if (limit <= offset) throw new Error('Overlapping ZIP local records.');
    if (group.some((entry) => entry.name === resource)) {
      if (group.length !== 1) throw new Error('The removable resource shares a local record.');
      return;
    }
    for (const entry of group) entry.replacement = position;
    const bytes = input.subarray(offset, limit);
    chunks.push(bytes);
    position += bytes.length;
  });
  const newCentral = position;
  for (const entry of entries) {
    if (entry.replacement === undefined) continue;
    if (entry.offset64 === undefined) entry.record.writeUInt32LE(entry.replacement, 42);
    else entry.record.writeBigUInt64LE(BigInt(entry.replacement), entry.offset64);
    chunks.push(entry.record);
    position += entry.record.length;
  }
  const newCentralSize = position - newCentral;
  const endRecord = Buffer.from(input.subarray(end));
  endRecord.writeUInt16LE(Math.min(count - 1, 0xffff), 8);
  endRecord.writeUInt16LE(Math.min(count - 1, 0xffff), 10);
  endRecord.writeUInt32LE(newCentralSize, 12);
  endRecord.writeUInt32LE(newCentral, 16);
  if (zip64) {
    const record = Buffer.from(input.subarray(end64, locator));
    record.writeBigUInt64LE(BigInt(count - 1), 24);
    record.writeBigUInt64LE(BigInt(count - 1), 32);
    record.writeBigUInt64LE(BigInt(newCentralSize), 40);
    record.writeBigUInt64LE(BigInt(newCentral), 48);
    const locatorRecord = Buffer.from(input.subarray(locator, end));
    locatorRecord.writeBigUInt64LE(BigInt(position), 8);
    chunks.push(record, locatorRecord);
  }
  chunks.push(endRecord);
  return Buffer.concat(chunks);
}
