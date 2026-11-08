# Nihon contributor instructions

## Product and architecture

- Keep Nihon a native Electron application with a React frontend.
- Use Suwayomi-Server for Tachiyomi/Mihon-compatible APK extensions. Do not create an extension runtime in JavaScript.
- Ship no extension repositories by default.
- Pin the Suwayomi release before implementing M1. Generate GraphQL types from an introspected schema from that exact release; never invent fields or payloads.
- Keep runtime downloads, child processes, privileged filesystem operations, and packaging in the Electron main process. The renderer must have no Node.js integration.
- Expose narrowly scoped, typed preload methods. Validate arguments on the receiving side. Do not expose raw IPC, shell access, or arbitrary filesystem paths.
- Record significant implementation decisions and adaptations in `docs/DECISIONS.md`.

## Structure and code

- `apps/desktop` owns main process, preload, and renderer composition.
- `packages/ui` owns reusable visual primitives and theme variables.
- `packages/api-client` owns schema snapshots, generated API types, and typed client operations once M1 starts.
- `packages/audio` owns the eventual audio engine and pack contracts.
- Use TypeScript in strict mode. Do not use `any` without a precise comment explaining why a typed alternative is impractical.
- Keep functions focused and typed. Prefer well-maintained dependencies and explicit package boundaries.
- Use CSS modules and CSS custom properties for the original theme. Respect reduced-motion preferences, keyboard focus, and readable contrast.
- Include only original or appropriately licensed assets. Do not include Square Enix/Disney artwork, fonts, game audio, sprites, or UI textures. Record third-party visual/audio assets and their licenses in `docs/CREDITS.md` before inclusion.
- Distinguish working behavior from future screens. Do not fill unimplemented manga/server flows with fake success responses or invented library data.

## Commands

Use Node.js 24 LTS (minimum 22.13.0) and npm 10 or newer from the repository root.

```powershell
npm ci
npm run dev
npm run check
```

The full check runs `format:check`, `lint`, `typecheck`, `test`, and `test:e2e`; E2E global setup builds the app before launch. Use `npm run format` before checking formatting. Playwright tests launch the real built Electron app, so an interactive desktop must be available.

## Milestone workflow

Complete milestones in the order defined in `docs/BRIEF.md`. Each milestone should leave a launchable application and one conventional commit, such as `feat(m0): scaffold the desktop workspace`.

Before calling a milestone complete:

1. Run the application and exercise the behavior added by that milestone.
2. Run the applicable checks and resolve failures. Run the full check at a milestone boundary.
3. Review the rendered UI when visual changes are involved.
4. Update README, decisions, architecture, and milestone status to reflect verified behavior and known limitations.
5. Commit the milestone after verification. Never claim a test passed or an installer was produced without running the corresponding command.

Use meaningful tests for behavior and risks; do not add tests that merely duplicate the implementation. Do not bundle build output, node_modules, test reports, credentials, downloaded sidecars, personal manga files, backups, or local server data in Git.
