# Nihon contributor instructions

## Product and architecture

- Keep Nihon a native Electron application with a React frontend.
- Use Suwayomi-Server for Tachiyomi/Mihon-compatible APK extensions. Do not create an extension runtime in JavaScript.
- Ship no extension repositories by default.
- Keep the Suwayomi release pinned in `apps/desktop/src/main/suwayomi/config.ts`; never resolve `latest`. Verify asset names, sizes, hashes, runtime configuration, and API changes before upgrading it.
- Generate GraphQL types from introspection of that exact running release. Never invent fields or payloads or hand-edit generated output. The stable API uses extension-store mutations for repository changes, not `setSettings`.
- Keep runtime downloads, child processes, privileged filesystem operations, and packaging in the Electron main process. The renderer must have no Node.js integration.
- Expose narrowly scoped, typed preload methods. Validate arguments on the receiving side. Do not expose raw IPC, shell access, or arbitrary filesystem paths.
- Record significant implementation decisions and adaptations in `docs/DECISIONS.md`.

## Structure and code

- `apps/desktop` owns main process, preload, and renderer composition.
- `packages/ui` owns reusable visual primitives and theme variables.
- `packages/api-client` owns live schema snapshots, generated API types/documents, typed errors, and the dynamic-endpoint urql client.
- Keep the guardian independent of Electron's lifetime. Preserve the original Java adapter's stdin/EOF shutdown behavior and process-descendant cleanup; do not replace graceful Windows shutdown with an unconditional `TerminateProcess` call.
- The small original adapter `.class` files and their checksummed manifest are intentional runtime source assets. After changing the Java source, run `npm run build:bootstrap` and commit matching source/classes/manifest. Ordinary builds verify those hashes and need no JDK.
- `packages/audio` owns the manifest contract, original procedural effects, Web Audio engine, and the separate Node-only importer. Never export importer filesystem code through the browser entry point.
- Personal media belongs only in userData/packs. Never commit it, embed it in fixtures, read the Downloads source at runtime, or include it in installer resources. Import by copying; preserve original files and existing SFX assignments on re-import.
- Pack media is served through the constrained nihon-pack protocol. Reject traversal, links that escape the packs root, linked JSON files, and unsafe writes; use new exclusive temporary files for atomic JSON updates.
- Use TypeScript in strict mode. Do not use `any` without a precise comment explaining why a typed alternative is impractical.
- Keep functions focused and typed. Prefer well-maintained dependencies and explicit package boundaries.
- Use CSS modules and CSS custom properties for the original theme. Respect reduced-motion preferences, keyboard focus, and readable contrast.
- Include only original or appropriately licensed assets. Do not include Square Enix/Disney artwork, fonts, game audio, sprites, or UI textures. Record third-party visual/audio assets and their licenses in `docs/CREDITS.md` before inclusion.
- Distinguish working behavior from future screens. Do not fill unimplemented manga/server flows with fake success responses or invented library data.

## Commands

Use Node.js 24 LTS (minimum 22.18.0) and npm 10 or newer from the repository root.

```powershell
npm ci
npm run dev
npm run check
npm run dist -- --variant=all
npm run audit:assets
npm run test:packaged
```

`dist` defaults to online; choose `--variant=offline` or `--variant=all` explicitly for bundled releases. It generates original icons, notices, minimal production staging and actual-payload asset audits. Packaged tests require no existing Nihon install/instance and use fresh validated temporary profiles. They exercise per-user silent NSIS installation, the real portable launcher, verified first download, retry, settings/packs, clean process exit and uninstall retention/deletion. Never push/publish or enable auto-update as part of these commands. See `docs/RELEASE.md` for optional certificate variables, the exact resource-only JAR derivation and the pending real-clean-machine checklist.

The full check runs `format:check`, `lint`, `typecheck`, `test`, and `test:e2e`; E2E global setup builds the app before launch. Use `npm run format` before checking formatting. Playwright tests launch the real built Electron app, so an interactive desktop must be available.

For sidecar changes also run `npm run test:integration` locally. It starts the real pinned server, runs generated queries/settings operations, restarts from cache, and verifies process cleanup. CI skips that heavier suite unless `NIHON_RUN_INTEGRATION=1`. Tests must use isolated profiles and check resolved cleanup paths before recursively deleting them. Never terminate unrelated Java processes by name.

After API changes, start the managed server, run `npm run codegen`, review the schema/operation diff, then run checks. `NIHON_GRAPHQL_ENDPOINT` may override only a validated loopback endpoint; default codegen discovers the current marker under userData. Keep generated artifacts deterministic and free of local endpoint/timestamp data.

## Milestone workflow

Complete milestones in the order defined in `docs/BRIEF.md`. Each milestone should leave a launchable application and one conventional commit, such as `feat(m0): scaffold the desktop workspace`.

Before calling a milestone complete:

1. Run the application and exercise the behavior added by that milestone.
2. Run the applicable checks and resolve failures. Run the full check at a milestone boundary.
3. Review the rendered UI when visual changes are involved.
4. Update README, decisions, architecture, and milestone status to reflect verified behavior and known limitations.
5. Commit the milestone after verification. Never claim a test passed or an installer was produced without running the corresponding command.

Use meaningful tests for behavior and risks; do not add tests that merely duplicate the implementation. Do not bundle build output, node_modules, test reports, credentials, downloaded sidecars, personal manga files, backups, or local server data in Git.

Token saving: prefer `rtk` for noisy commands, e.g. `rtk test npm test`, `rtk err npm run lint`, `rtk git status`, `rtk git diff`. Use plain commands only if rtk output hides something needed.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
