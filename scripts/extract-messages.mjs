import ts from 'typescript';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { root } from './paths.mjs';
// Reviewable source transformation: only JSX presentation text and explicit UI messages.
// It never rewrites state identifiers, GraphQL fields, media paths or user/server metadata.
const catalogFile = join(root, 'packages/ui/src/locales/en.json');
const catalog = JSON.parse(await readFile(catalogFile, 'utf8'));
const attrs = new Set([
  'aria-label',
  'placeholder',
  'alt',
  'label',
  'title',
  'description',
  'message',
  'eyebrow',
]);
const calls = new Set([
  'notify',
  'setError',
  'setMessage',
  'setActionError',
  'setBridgeError',
  'activityAction',
]);
const shouldTranslate = (value) =>
  /[a-z]{2}/i.test(value) && !/^https?:|^nihon-|^#[0-9a-f]+$/i.test(value);
const key = (value) => {
  catalog[value] = value;
  return JSON.stringify(value);
};
function clean(text) {
  const lines = text.replace(/\t/g, ' ').split(/\r?\n/);
  let last = 0;
  lines.forEach((line, i) => {
    if (/[^ ]/.test(line)) last = i;
  });
  let result = '';
  lines.forEach((line, i) => {
    let value = line;
    if (i !== 0) value = value.replace(/^ +/, '');
    if (i !== lines.length - 1) value = value.replace(/ +$/, '');
    if (value) {
      result += value;
      if (i !== last) result += ' ';
    }
  });
  return result;
}
async function scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'notices') await scan(file);
      continue;
    }
    if (!/\.tsx?$/.test(entry.name) || /\.test\.|\.d\.ts$|i18n\.ts|controls\.ts/.test(entry.name))
      continue;
    let source = await readFile(file, 'utf8');
    if (source.includes('\0')) throw new Error(`Refusing zeroed source ${file}`);
    const ast = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      ),
      edits = [];
    const add = (node, text) => edits.push({ start: node.getStart(ast), end: node.end, text });
    function translated(node) {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        if (shouldTranslate(node.text)) return `t(${key(node.text)})`;
      }
      if (ts.isTemplateExpression(node)) {
        let value = node.head.text;
        const values = [];
        node.templateSpans.forEach((span, index) => {
          const name = `value${index + 1}`;
          values.push(`${name}: ${span.expression.getText(ast)}`);
          value += `{{${name}}}` + span.literal.text;
        });
        if (shouldTranslate(value)) return `t(${key(value)}, {${values.join(', ')}})`;
      }
      return null;
    }
    function visit(node) {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 't' &&
        node.arguments[0] &&
        ts.isStringLiteral(node.arguments[0])
      )
        key(node.arguments[0].text);
      if (ts.isConditionalExpression(node)) {
        let parent = node.parent,
          presentation = false;
        while (parent && !ts.isSourceFile(parent)) {
          if (ts.isFunctionLike(parent) || ts.isCallExpression(parent)) break;
          if (ts.isJsxExpression(parent)) {
            presentation =
              !ts.isJsxAttribute(parent.parent) || attrs.has(parent.parent.name.getText(ast));
            break;
          }
          parent = parent.parent;
        }
        if (presentation)
          for (const branch of [node.whenTrue, node.whenFalse]) {
            const result = translated(branch);
            if (result && !edits.some((edit) => edit.start === branch.getStart(ast)))
              add(branch, result);
          }
      }
      if (ts.isJsxText(node)) {
        const text = clean(node.getText(ast));
        if (shouldTranslate(text)) {
          const value = text.trim(),
            leading = text.startsWith(' ') ? "{' '}" : '',
            trailing = text.endsWith(' ') ? "{' '}" : '';
          add(node, `${leading}{t(${key(value)})}${trailing}`);
        }
        return;
      }
      if (ts.isJsxAttribute(node) && attrs.has(node.name.getText(ast)) && node.initializer) {
        const init = node.initializer;
        if (ts.isStringLiteral(init)) {
          const value = translated(init);
          if (value) add(init, `{${value}}`);
          return;
        }
        if (ts.isJsxExpression(init) && init.expression) {
          const value = translated(init.expression);
          if (value) {
            add(init.expression, value);
            return;
          }
        }
      }
      if (
        ts.isJsxExpression(node) &&
        node.expression &&
        (!ts.isJsxAttribute(node.parent) || attrs.has(node.parent.name.getText(ast)))
      ) {
        const value = translated(node.expression);
        if (value) {
          add(node.expression, value);
          return;
        }
        if (ts.isConditionalExpression(node.expression))
          for (const branch of [node.expression.whenTrue, node.expression.whenFalse]) {
            const result = translated(branch);
            if (result) add(branch, result);
          }
      }
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        calls.has(node.expression.text) &&
        node.arguments[0]
      ) {
        const value = translated(node.arguments[0]);
        if (value) add(node.arguments[0], value);
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
    if (!edits.length) continue;
    edits.sort((a, b) => b.start - a.start);
    let last = source.length;
    for (const edit of edits) {
      if (edit.end > last) continue;
      source = source.slice(0, edit.start) + edit.text + source.slice(edit.end);
      last = edit.start;
    }
    const updated = ts.createSourceFile(
        file,
        source,
        ts.ScriptTarget.Latest,
        true,
        file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      ),
      hooks = [];
    function hook(node) {
      if (
        (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) &&
        node.name &&
        /^[A-Z]/.test(node.name.text) &&
        node.body &&
        !node.body.getText(updated).includes('useMessages()')
      ) {
        let jsx = false;
        function find(child) {
          if (
            ts.isJsxElement(child) ||
            ts.isJsxSelfClosingElement(child) ||
            ts.isJsxFragment(child)
          )
            jsx = true;
          ts.forEachChild(child, find);
        }
        find(node.body);
        if (jsx) hooks.push(node.body.getStart(updated) + 1);
      }
      ts.forEachChild(node, hook);
    }
    hook(updated);
    for (const offset of hooks.sort((a, b) => b - a))
      source = source.slice(0, offset) + '\n  useMessages();' + source.slice(offset);
    const module = relative(root, file).startsWith('packages') ? './i18n' : '@nihon/ui';
    if (!source.includes(`import { t, useMessages } from '${module}';`))
      source = `import { t, useMessages } from '${module}';\n` + source;
    if (!hooks.length && !source.includes('useMessages();'))
      source = source.replace('import { t, useMessages }', 'import { t }');
    await writeFile(file, source);
    console.info(relative(root, file));
  }
}
await scan(join(root, 'apps/desktop/src/renderer'));
await scan(join(root, 'packages/ui/src'));
await writeFile(
  catalogFile,
  JSON.stringify(
    Object.fromEntries(Object.entries(catalog).sort(([a], [b]) => a.localeCompare(b))),
    null,
    2,
  ) + '\n',
);
console.info(`${Object.keys(catalog).length} extracted presentation messages.`);
