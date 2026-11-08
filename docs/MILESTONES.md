# Milestone status

The original acceptance criteria and full feature list are in [BRIEF.md](BRIEF.md). This file tracks delivery scope; it does not turn planned capabilities into implemented features.

| Milestone | Scope                                                                          | Status                                   |
| --------- | ------------------------------------------------------------------------------ | ---------------------------------------- |
| M0        | Monorepo, tooling, Electron window, original shell, documentation, tests       | Complete; verified on Windows 2026-11-07 |
| M1        | Pinned Suwayomi sidecar lifecycle and introspected typed GraphQL client        | Not started                              |
| M2        | Theme engine, reusable menu components, full keyboard/gamepad navigation, demo | Not started                              |
| M3        | Audio engine, user packs, original procedural SFX, audio settings              | Not started                              |
| M4        | Repository management, extensions, sources and filters                         | Not started                              |
| M5        | Source browsing, manga detail, library and categories                          | Not started                              |
| M6        | Reader modes, pages, preload, progress sync and controls                       | Not started                              |
| M7        | Updates, history, downloads and offline reading                                | Not started                              |
| M8        | Backup/restore, settings, polish, performance and Simple mode                  | Not started                              |
| M9        | Installer/portable packaging, E2E acceptance flows and final docs              | Not started                              |

## M0 boundaries

The application shell can launch before the manga backend exists. Its menu destinations and empty states do not install extensions, browse a source, read pages, sync progress, restore a backup, or play audio. The full end-to-end manga acceptance flow cannot pass until the later integrations exist.

## M0 verification

Verified on Windows on 2026-11-07 with Node.js 24.14.0 and npm 11.9.0:

- `npm run check` exited successfully: Prettier, ESLint, strict typechecking, 18 Vitest tests, production build, and 2 Playwright Electron tests.
- The built application launched through `npm start`. The development application launched through `npm run dev` using the local Vite server at `127.0.0.1:5173`.
- Closing the native desktop window ended the development process with exit code 0.
- Electron smoke tests verified the sandboxed preload bridge with a real `getInfo` call, absence of renderer Node.js globals, blocked new windows, navigation across seven destinations by mouse and keyboard, Escape behavior, and selection wrapping.
- A second E2E flow restarted the application with the same isolated temporary profile and verified persisted Simple mode and 150% UI scale. It also checked the minimum 1024×720 window for horizontal overflow.
- Screenshots were inspected at default scale and at 150% scale in the minimum window size.
- A clean `npm ci` reinstalled 265 packages and reported zero audit vulnerabilities at verification time.

The M0 conventional commit records this milestone. Test profiles and build/test output are excluded from Git.

## Next: M1

Pin a verified Suwayomi release and platform artifact with bundled JRE, implement detect/download and the managed child-process lifecycle, wait for health on a free local port, provide startup/retry diagnostics, and shut down cleanly. Generate GraphQL types from introspection of that exact running release. No sidecar version, API schema, extension compatibility claim, or later manga acceptance flow has been verified by M0.
