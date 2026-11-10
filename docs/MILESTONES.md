# Milestone status

The original acceptance criteria and full feature list are in [BRIEF.md](BRIEF.md). This file tracks delivery scope; it does not turn planned capabilities into implemented features.

| Milestone | Scope                                                                          | Status                                   |
| --------- | ------------------------------------------------------------------------------ | ---------------------------------------- |
| M0        | Monorepo, tooling, Electron window, original shell, documentation, tests       | Complete; verified on Windows 2026-11-07 |
| M1        | Pinned Suwayomi sidecar lifecycle and introspected typed GraphQL client        | Complete; verified on Windows 2026-11-07 |
| M2        | Theme engine, reusable menu components, full keyboard/gamepad navigation, demo | Complete in combined M2+M3 checkpoint    |
| M3        | Audio engine, user packs, original procedural SFX, audio settings              | Complete in combined M2+M3 checkpoint    |
| M4        | Repository management, extensions, sources and filters                         | Complete; verified on Windows 2026-11-10 |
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

## M1 implementation and verification

M1 pins Suwayomi **v2.4.2366**, selects the official bundled-JRE portable asset, verifies its bytes/SHA-256, stages extraction, and caches the runtime under Nihon's userData. The manager uses a dedicated data directory and a runtime-selected loopback port, exposes real lifecycle/download progress and diagnostics, retries unexpected exits, and owns server-tree shutdown through an independent guardian and original Java stdin/EOF adapter.

The temporary boot screen reaches a live connection screen through generated urql operations. Codegen introspects the actual pinned server, commits a deterministic schema/type/document contract, and supports server information, installed extensions, sources, settings, categories, and repository operations. Repository changes use the verified extension-store mutations rather than a nonexistent settings input.

Verified on Windows x64 on 2026-11-07 with Node.js 24.14.0 and npm 11.9.0:

- M0 baseline lint, strict typecheck and 18 tests passed before implementation.
- The M1 unit suite contains 49 passing tests, including manager/network/process mocks, cache corruption and repair, permissions/offline/cancellation failures, log rotation, API errors and renderer lifecycle behavior.
- Two real-server integration tests passed: cold cache provisioning, generated queries and settings round-trip, cached restart, normal process-tree shutdown, and forced guardian termination with Java EOF cleanup.
- Three Electron E2E tests passed using the real pinned server: cold runtime extraction by the compiled main process followed by boot-to-live-GraphQL and menu navigation; full desktop restart with saved appearance; and forced Electron main-process termination followed by Java/guardian exit.
- `npm run codegen` succeeded against the normal development app using its dynamic connection marker. Repeated generation produced identical schema/type/document artifacts.
- `npm run dev` downloaded the official Windows archive, verified and extracted it, then reached the live connection screen. A subsequent launch used the cache; Java launch to GraphQL readiness was approximately 5.6 seconds on this machine. The default server remained isolated under Nihon's userData and bound only to `127.0.0.1` on the selected port.
- Both normal development windows were visually inspected. Native closure exited the development command with code 0, removed `connection.json`, logged graceful JVM/Javalin shutdown, and left neither of the recorded Java/guardian PIDs alive.
- No extension repositories were inserted. The live debug screen showed 0 installed extensions, 1 Local source, 1 Default category and 0 stores.
- Lint, strict typecheck and production build passed; the dependency audit reported zero vulnerabilities at verification time. The full milestone check also validates formatting and launches the Electron suite.

The M1 conventional commit records this milestone. Runtime archives, data, logs and generated test reports remain excluded from Git. A full OS process-tree force-kill or power loss can bypass JVM hooks; the normal, parent-only kill and guardian-only kill paths above are the tested cleanup guarantees.

## M1 boundaries

Only Windows x64 runtime behavior is being verified. Other selected platform archives have verified metadata but have not been launched. KCEF is disabled, extension/source challenge flows are untested, and all manga feature screens remain previews. This milestone does not provide the full manga acceptance flow, audio, backup import, gamepad parity, or installers.

The M2+M3 checkpoint below extends this foundation. Packaging remains M9.

## M2 + M3 checkpoint

The combined milestone implements the original themed component layer, one keyboard/gamepad focus manager, two palettes and `#/demo`; private validated audio/wallpaper packs; copy-only KHS import; a Sound Mapper; decoded and normalized SFX with procedural defaults; streamed context music; and an original canvas backdrop with image/GIF/video alternatives. Readers and manga-source browsing remain later milestones.

Verification covers 97 unit tests and five Electron scenarios: retained sidecar/menu/security behavior, appearance persistence at 150% minimum-window scale, forced-parent cleanup, generated-pack import/playback/manifest reassignment/wallpaper/volume persistence, and simulated standard-controller navigation with tab/back actions. Test media is generated sine-wave PCM and a tiny original PNG. Physical controller hardware is not available, so hardware-specific mappings are unverified.

The personal KHS import mapped six MP3 effects and one later-added JPG, with no unmapped files or conflicts. Originals are outside the source tree and are never modified; no personal media is in Git or installer resources. Empty music remains silent, page turn is silent unless its 15% cursor-reuse toggle is enabled, and absent wallpapers use the original starfield. See PACK_IMPORT_NOTES.md for filenames and metadata only.

The final combined checkpoint uses `feat(m2-m3): kh-style ui, audio packs and wallpaper system`. It includes the importer add-on. M4 implementation begins after this checkpoint; no M5 work is included.

## M4 implementation and verification

M4 implements Installed / Available / Updates extension tabs, search, multi-language filtering, adult-content visibility, status badges, local recent-action sorting, install/update/uninstall progress, Update all, trust acknowledgement and repository management. New profiles still ship with no repositories. A bounded main-process inspector checks user-selected indexes and reports individual failures; cached entries from failed repositories stay visible with install/update blocked. Icons are lazy-loaded through the local server proxy. Windowed lists and explicit row paging keep long catalogs usable with keyboard and standard gamepad input.

Browse now contains Sources, grouped by language with pinned sources above the groups. Source availability and pins are saved through generated server metadata mutations. Selecting an enabled source opens an M5 placeholder; focus moves into it and returns to the source search on back. Disabling a source controls availability in Nihon while leaving its extension installed. The schema has no native enabled/pinned fields or upstream extension update timestamp; these documented adaptations are the M4 deviations.

Verification on Windows x64:

- `npm run check` passed formatting, lint, strict typechecking, 133 unit tests and six Electron E2E scenarios. M4 adds URL/index validation, filtering/sorting/status, metadata/cache and list-windowing tests, plus a closing-dialog navigation regression.
- The mocked GraphQL Electron flow exercises the empty state, a bad URL, adding a repository, language/adult filtering, first-install trust and its remembered choice, successful install, source browse/back focus, disable/pin writes, uninstall, a readable server install failure, 201 filtered virtual entries, keyboard row paging and tab switching.
- The retained five Electron scenarios cover real service boot, sandbox/preload security, appearance and audio-pack persistence, simulated controller navigation, and forced main-process cleanup. Physical controller hardware is unavailable; Windows x64 is the runtime target actually exercised.
- The real desktop acceptance check added the exact JSON URL provided by the user. Suwayomi migrated it to the canonical protobuf index and returned 1,488 catalog entries. xkcd 1.6.1 was installed; its xkcd (FR) source was disabled and pinned. A full application/server restart preserved both values, confirmed through the UI and generated GraphQL operations. No manga browsing was performed.
- Live code generation passed against the restarted pinned server; its schema snapshot remained unchanged. Generated operations/types are committed. Runtime repository records, downloaded APKs, private packs and test profiles remain outside Git.
- `npm run test:integration` passed both real pinned-server tests again: cold provisioning and generated operations, cached restart, normal shutdown, forced guardian exit and recorded Java/guardian cleanup. Tests use isolated profiles and do not stop a user's running Nihon instance.

The milestone commit is `feat(m4): extensions and sources screens`. M5 has not started.
