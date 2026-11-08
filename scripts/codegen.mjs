import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generate } from '@graphql-codegen/cli';
import {
  buildClientSchema,
  getIntrospectionQuery,
  lexicographicSortSchema,
  parse,
  printSchema,
  validate,
} from 'graphql';
import { format } from 'prettier';
import { SUWAYOMI_VERSION } from '../apps/desktop/src/main/suwayomi/config.ts';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const apiRoot = join(root, 'packages/api-client');

function validateEndpoint(value) {
  const url = new URL(value);
  if (
    url.protocol !== 'http:' ||
    url.hostname !== '127.0.0.1' ||
    !url.port ||
    url.pathname !== '/api/graphql' ||
    url.search ||
    url.hash ||
    url.username ||
    url.password
  )
    throw new Error(
      'Only a managed http://127.0.0.1:<port>/api/graphql endpoint may be introspected.',
    );
  return url.href;
}

function defaultUserData() {
  if (process.env.NIHON_USER_DATA_DIR) return resolve(process.env.NIHON_USER_DATA_DIR);
  if (process.platform === 'win32') {
    if (!process.env.APPDATA) throw new Error('APPDATA is unavailable; set NIHON_USER_DATA_DIR.');
    return join(process.env.APPDATA, 'Nihon');
  }
  if (process.platform === 'darwin') return join(homedir(), 'Library/Application Support/Nihon');
  return join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'Nihon');
}

async function endpointFromRunningApp() {
  if (process.env.NIHON_GRAPHQL_ENDPOINT)
    return validateEndpoint(process.env.NIHON_GRAPHQL_ENDPOINT);
  try {
    const connection = JSON.parse(
      await readFile(join(defaultUserData(), 'suwayomi/connection.json'), 'utf8'),
    );
    if (connection.version !== SUWAYOMI_VERSION || typeof connection.endpoint !== 'string') {
      throw new Error('The saved connection does not match the pinned Suwayomi release.');
    }
    return validateEndpoint(connection.endpoint);
  } catch (error) {
    throw new Error(
      'Start Nihon with npm run dev and wait for the server connection screen, then rerun npm run codegen. Alternatively set NIHON_GRAPHQL_ENDPOINT to that managed loopback endpoint.',
      { cause: error },
    );
  }
}

async function request(endpoint, query, operationName) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/graphql-response+json, application/json',
    },
    body: JSON.stringify({ query, ...(operationName ? { operationName } : {}) }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Suwayomi returned HTTP ${response.status}.`);
  const result = await response.json();
  if (result.errors?.length)
    throw new Error(result.errors.map((error) => error.message).join('; '));
  if (!result.data) throw new Error('Suwayomi returned no GraphQL data.');
  return result.data;
}

const endpoint = await endpointFromRunningApp();
console.info(`Introspecting pinned Suwayomi ${SUWAYOMI_VERSION} at ${endpoint}`);
const introspection = await request(endpoint, getIntrospectionQuery());
const schema = lexicographicSortSchema(buildClientSchema(introspection));
const documentText = await readFile(join(apiRoot, 'src/operations.graphql'), 'utf8');
const validationErrors = validate(schema, parse(documentText));
if (validationErrors.length)
  throw new Error(validationErrors.map((error) => error.message).join('\n'));

// This verified operation is selected from the document validated against the live schema above.
const info = await request(endpoint, documentText, 'NihonServerInfo');
const version = info.aboutServer?.version;
if (
  typeof version !== 'string' ||
  version.replace(/^v/, '') !== SUWAYOMI_VERSION.replace(/^v/, '')
) {
  throw new Error(
    `Expected ${SUWAYOMI_VERSION}, but the running server reports ${String(version)}.`,
  );
}

await mkdir(join(apiRoot, 'schema'), { recursive: true });
const schemaText = await format(`${printSchema(schema)}\n`, { parser: 'graphql', printWidth: 100 });
await writeFile(join(apiRoot, 'schema/suwayomi.graphql'), schemaText);
await writeFile(
  join(apiRoot, 'schema/introspection.json'),
  await format(JSON.stringify(introspection), { parser: 'json', printWidth: 100 }),
);
await writeFile(
  join(apiRoot, 'schema/source.json'),
  `${JSON.stringify(
    {
      release: SUWAYOMI_VERSION,
      serverVersion: version,
      source: `https://github.com/Suwayomi/Suwayomi-Server/releases/tag/${SUWAYOMI_VERSION}`,
      schemaSha256: createHash('sha256').update(schemaText).digest('hex'),
    },
    null,
    2,
  )}\n`,
);

await generate(
  {
    cwd: root,
    overwrite: true,
    schema: join(apiRoot, 'schema/suwayomi.graphql'),
    documents: join(apiRoot, 'src/operations.graphql'),
    generates: {
      [join(apiRoot, 'src/schema-types.ts')]: {
        plugins: ['typescript'],
        config: {
          useTypeImports: true,
          enumsAsTypes: true,
          defaultScalarType: 'unknown',
          strictScalars: true,
          scalars: {
            Cursor: 'string',
            Duration: 'string',
            LongString: 'string',
            Upload: 'unknown',
          },
        },
      },
      [join(apiRoot, 'src/generated.ts')]: {
        plugins: ['typescript-operations', 'typed-document-node'],
        config: {
          useTypeImports: true,
          enumsAsTypes: true,
          defaultScalarType: 'unknown',
          strictScalars: true,
          scalars: {
            Cursor: 'string',
            Duration: 'string',
            LongString: 'string',
            Upload: 'unknown',
          },
        },
      },
    },
  },
  true,
);
for (const filename of ['generated.ts', 'schema-types.ts']) {
  const generatedPath = join(apiRoot, 'src', filename);
  await writeFile(
    generatedPath,
    await format(await readFile(generatedPath, 'utf8'), {
      parser: 'typescript',
      singleQuote: true,
      trailingComma: 'all',
      printWidth: 100,
    }),
  );
}
console.info(`Generated schema snapshot and typed operations for Suwayomi ${version}.`);
