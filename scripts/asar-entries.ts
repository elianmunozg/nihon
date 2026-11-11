export interface AsarMember {
  name: string;
  directory: boolean;
  size: number;
  unpacked: boolean;
  offset?: string;
}
/** Read ordinary and compacted scoped-directory headers without resolving links. */
export function asarEntries(header: unknown): AsarMember[] {
  const result: AsarMember[] = [];
  function visit(value: unknown, prefix: string, depth: number) {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      depth > 64 ||
      result.length > 100000
    )
      throw new Error('Invalid ASAR header.');
    const node = value as Record<string, unknown>;
    if ('link' in node) throw new Error('ASAR links are forbidden.');
    if (prefix) {
      if (
        prefix.startsWith('/') ||
        prefix.includes(':') ||
        prefix.includes('\0') ||
        prefix.split('/').includes('..')
      )
        throw new Error('Unsafe ASAR path.');
      if (node.files) result.push({ name: prefix, directory: true, size: 0, unpacked: false });
      else {
        if (
          typeof node.size !== 'number' ||
          !Number.isSafeInteger(node.size) ||
          node.size < 0 ||
          (node.unpacked !== true &&
            (typeof node.offset !== 'string' || !/^\d+$/.test(node.offset)))
        )
          throw new Error('Invalid ASAR file extent.');
        result.push({
          name: prefix,
          directory: false,
          size: node.size,
          unpacked: node.unpacked === true,
          ...(typeof node.offset === 'string' ? { offset: node.offset } : {}),
        });
      }
    }
    if (node.files) {
      if (typeof node.files !== 'object' || Array.isArray(node.files))
        throw new Error('Invalid ASAR directory.');
      for (const [name, child] of Object.entries(node.files))
        visit(
          child,
          prefix ? `${prefix}/${name.replaceAll('\\', '/')}` : name.replaceAll('\\', '/'),
          depth + 1,
        );
    }
  }
  visit(header, '', 0);
  return result;
}
