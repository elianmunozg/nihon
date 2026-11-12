export interface ProcessRecord {
  id: number;
  parentId: number;
  createdAt: number;
}

/** Windows retains historical parent PIDs after exit; an equal number is not proof of ownership. */
export function discoverOwned(
  records: readonly ProcessRecord[],
  seeds: ReadonlySet<number>,
  started: number,
  previous: ReadonlyMap<number, number> = new Map(),
): Map<number, number> {
  const current = new Map(records.map((record) => [record.id, record]));
  const owned = new Map(previous);
  for (const id of seeds) {
    const record = current.get(id),
      known = previous.get(id);
    if (
      record &&
      record.createdAt >= started &&
      (known === undefined || known === record.createdAt)
    )
      owned.set(id, record.createdAt);
  }
  for (let pass = 0; pass < 8; pass++)
    for (const record of records) {
      const parent = current.get(record.parentId),
        identity = owned.get(record.parentId);
      if (
        parent &&
        identity !== undefined &&
        parent.createdAt === identity &&
        record.createdAt >= started &&
        record.createdAt >= parent.createdAt
      ) {
        const known = owned.get(record.id);
        if (known === undefined || known === record.createdAt)
          owned.set(record.id, record.createdAt);
      }
    }
  return owned;
}
export function liveOwned(
  records: readonly ProcessRecord[],
  identities: ReadonlyMap<number, number>,
): number[] {
  return records
    .filter((record) => identities.get(record.id) === record.createdAt)
    .map((record) => record.id);
}
