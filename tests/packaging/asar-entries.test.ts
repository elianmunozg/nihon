// @vitest-environment node
import { expect, it } from 'vitest';
import { asarEntries } from '../../scripts/asar-entries';
it('includes compacted scoped paths and ordinary nested files in the audit', () => {
  const entries = asarEntries({
    files: {
      node_modules: {
        files: { '@scope/tool': { files: { 'index.node': { size: 3, unpacked: true } } } },
      },
      apps: { files: { 'main.js': { size: 5, offset: '0' } } },
    },
  });
  expect(entries.filter((entry) => !entry.directory).map((entry) => entry.name)).toEqual([
    'node_modules/@scope/tool/index.node',
    'apps/main.js',
  ]);
});
it('rejects links, traversal and malformed file extents instead of silently skipping them', () => {
  expect(() => asarEntries({ files: { bad: { link: '../outside' } } })).toThrow('links');
  expect(() => asarEntries({ files: { '../outside': { size: 0, offset: '0' } } })).toThrow(
    'Unsafe',
  );
  expect(() => asarEntries({ files: { bad: { size: -1, offset: '0' } } })).toThrow('extent');
});
