# Milestone status

## M9 release hardening

Windows online/offline NSIS and portable artifacts are implemented with minimal production staging, original branding, generated binary/dependency notices, actual-payload/Git-history audits and a local Windows CI workflow. Package verification uses isolated environment envelopes, real launcher processes, generated packs, failed-download recovery and guarded data deletion. All four candidate artifact flows, the real xkcd chapter/restart check, 206 unit tests, 13 source Electron scenarios and three real-server integration tests passed. Final acceptance results are recorded in RELEASE.md; the real clean-PC/VM check remains explicitly partial/pending. Earlier sections below are historical milestone checkpoints.

## M8 implementation and verification

M8 implements reviewed backup/restore, eleven Settings sections, scoped controls, English/Spanish catalogs, skippable/rerunnable onboarding, native data/port/cache/diagnostic actions, generated dependency notices, remembered window behavior, themed recovery, serialized dialogs/toasts and optional automatic Simple mode. Screens and the Spanish catalog load on demand; background frame loops pause while hidden/unfocused. See BACKUPS.md, SETTINGS.md and PERF.md.

- `npm run check` passed formatting, lint, strict typechecking, **196 unit tests** and **13 Electron E2E tests**. The new flows cover native export, missing-source validation, confirmation/safety restore, scoped shortcut conflicts, mapping and global reader defaults, live language switching, restart persistence, F11, rerunnable setup, cancellable exit, fresh Settings startup and error recovery/diagnostics.
- `npm run test:integration` passed all **3 real-server tests**: provision/cache/restart, forced guardian cleanup and isolated backup round trip. Generated nonempty metadata verified library/category/progress after restart. The supplied 300-byte empty bootstrap backup also restored without changing its SHA-256; no populated personal backup was available.
- `npm run codegen` passed again against the pinned live server; the existing schema snapshot remained unchanged.
- Backup confirmation, recovery, translated Settings and 150% minimum-window layout were visually reviewed. Gamepad tests use simulation; physical-controller and non-Windows checks remain outstanding.
- Both the separate 10-minute exploratory run and final uninterrupted 30-minute screen cycle recorded zero unhandled page errors and zero console errors. At 30 minutes 9.7 seconds, renderer heap was **10.52 MiB** and Electron working sets summed to **664.54 MiB**. The 20 reader reopen cycles retained **0.21 MiB** of additional JS heap. Cold/warm menus took **9.322 / 8.100 seconds**; the long strip measured **144.15 FPS** at a 7 ms p95 frame interval. All four owned cold/warm Java/guardian PIDs exited. PERF.md records before/after values, the supplemental backend sample and measurement limits.

The pinned server has no active restore cancellation or per-title restored/skipped/failed totals; the interface explains these limits. Automatic backups run through its native scheduler while the app/service runs. Network-type/charging restrictions are unavailable. Diagnostics, original personal backups and media remain private runtime material. M9 has not started.

The original acceptance criteria and full feature list are in [BRIEF.md](BRIEF.md). This file tracks delivery scope; it does not turn planned capabilities into implemented features.

| Milestone | Scope                                                                          | Status                                             |
| --------- | ------------------------------------------------------------------------------ | -------------------------------------------------- |
| M0        | Monorepo, tooling, Electron window, original shell, documentation, tests       | Complete; verified on Windows 2026-11-07           |
| M1        | Pinned Suwayomi sidecar lifecycle and introspected typed GraphQL client        | Complete; verified on Windows 2026-11-07           |
| M2        | Theme engine, reusable menu components, full keyboard/gamepad navigation, demo | Complete in combined M2+M3 checkpoint              |
| M3        | Audio engine, user packs, original procedural SFX, audio settings              | Complete in combined M2+M3 checkpoint              |
| M4        | Repository management, extensions, sources and filters                         | Complete; verified on Windows 2026-11-10           |
| M5        | Source browsing, manga detail, library and categories                          | Complete; verified on Windows 2026-11-10           |
| M6        | Reader modes, pages, preload, progress sync and controls                       | Complete; verified on Windows 2026-11-10           |
| M7        | Updates, history, downloads and offline reading                                | Complete; verified on Windows 2026-11-10           |
| M8        | Backup/restore, settings, polish, performance and Simple mode                  | Complete; verified on Windows 2026-11-11           |
| M9        | Installer/portable packaging, E2E acceptance flows and final docs              | Complete on Windows; clean-PC verification PARTIAL |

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

## M5 implementation and verification

M5 replaces the source placeholder with Popular / Latest / Search browsing, debounced queries, generated source-filter controls, paginated cover grids and readable retry states. Manga detail includes metadata, expandable descriptions, categories, chapter search/order/filters, bookmarks, bulk read/unread/previous-read actions and a progress gauge. Library adds All/category tabs, category creation/rename/reordering/deletion, per-category search/filter/sort/layout preferences and bulk membership/category/chapter actions.

Virtual grids and chapter lists bound the rendered rows. Lazy covers use a private main-process protocol with a 32 MiB memory cache, 256 MiB disk cache, 16 MiB image limit and four concurrent loads. A validated atomic library snapshot displays after service startup while the server revalidates. Typed reads cancel on navigation by unsubscribing from urql. Membership, category and chapter changes remain server-owned. The existing focus controller supplies X/Y shortcuts, bumper tabs and contextual action prompts; results use the private pack or procedural audio sounds. Simple mode and reduced motion remain supported.

Verified on Windows x64 on 2026-11-10:

- The pre-change baseline passed lint, strict typechecking and all 133 unit tests.
- `npm run check` passed formatting, lint, strict typechecking, 151 unit tests and seven Electron E2E scenarios. M5 tests cover sorting/filtering, chapter ordering, stale pagination, category preferences, nested filter serialization, snapshot validation, bounded cover caching, generated API pagination and actual transport cancellation.
- The new mocked GraphQL desktop scenario creates/renames/reorders/deletes categories, browses Popular/Latest and additional pages, searches and applies nested filters, handles a rate-limit error and retry, adds manga to a new category, changes chapter read flags and checks the updated unread badge. It restarts with a delayed network response to verify the disk snapshot and category layout preferences, then removes the manga. It also checks cover loading, default NSFW filtering and focused action prompts.
- The six retained Electron scenarios cover sidecar boot/security, appearance persistence, generated audio packs, simulated standard gamepad navigation, forced-process cleanup and the M4 repository/extension/source lifecycle.
- The real app browsed the already-installed xkcd (EN) source, fetched 3,321 chapters, added xkcd to **Nihon M5 verification**, and confirmed its category, membership and unread count after a full app/server restart. No real chapter was marked read and no pages were downloaded. Live `npm run codegen` passed against the restarted pinned server; the schema snapshot remained unchanged. Both recorded JVM processes exited after app closure.
- `npm run test:integration` passed both real pinned-server tests: cold provisioning, generated operations/settings, cached restart, graceful shutdown and forced guardian/Java cleanup. Real Library/detail screenshots were reviewed; date-unit normalization and unreadable-wallpaper fallback were verified in the latest build.

The milestone commit is `feat(m5): browse, manga detail and library`. Personal packs, downloaded extensions, source covers, library data, test profiles and screenshots remain outside Git.

## M5 boundaries and API adaptations

Reader entry points open a clearly labeled M6 placeholder; no reader or upscaling implementation is included. Download state is displayed, while download execution remains a later milestone. This server exposes NSFW warnings only at source level, so the default-on Browse filter hides mixed/adult sources. It exposes only a Latest capability flag; explicit unsupported responses disable Popular/Search. Source filter fragments support five nested group levels and label deeper groups as unavailable. Completed means publication completed/finished; Started means a server last-read chapter exists. These semantics and generated operations are recorded in DECISIONS.md.

Only Windows x64 and simulated standard controllers have been exercised. Physical gamepad hardware, other operating systems and source-specific challenge handling remain unverified. M6 has not started.

## M6 reader core checkpoint

Reader core adds real page fetching, four styles, both directions, all fit modes, zoom/pan, reserved auto-hiding chrome, chapter selection/transitions, global/per-manga preferences, bounded decoding/preloading and main-owned progress synchronization. Its generated contract and exact pairing/index semantics are recorded in DECISIONS.md; controls and resource limits are in READER.md. M6 upscaling is the next checkpoint, and M7 remains unstarted.

The core checkpoint passed `npm run check` with formatting, lint, typecheck, 163 unit tests and eight Electron scenarios, plus both real-server integration tests. The reader scenario covers all styles/directions/fits, generated mixed/tall pages, failure/retry, controller next/zoom, resize, category override persistence, chapter transition, empty/removed chapters and restart resume. It closes before the debounce deadline to assert main flushes the final page before Java stops. The real installed xkcd chapter was displayed in all four styles and both directions; its last page index 1/read flag survived a full app/server restart, and both recorded JVM PIDs exited. A real-source strip edge case involving a short final page sharing the viewport was fixed and unit tested. Runtime pages and screenshots remain private. Core commit: `feat(m6): reader core`.

## M6 upscaling checkpoint

Level 1 adds Off/Fast/Quality and sharpness behind an Upscaler interface. Visible slices are processed in a bounded worker queue; WebGPU uses the pinned Anime4K package, WebGL uses an original approximation and smoothing is the final fallback. Original pages stay visible while work runs. GPU resources/bitmaps are released, stale requests are replaced, sustained frame stalls pause enhancement with a notice and Retry, and a watchdog bounds worker failures. MIT notices are included in the renderer build.

The final `npm run check` passed formatting, lint, strict typechecking, all 166 unit tests and all eight Electron E2E scenarios. Both real-server integration tests also passed. The reader Electron scenario exercises both shader modes in every style/direction, checks actual opaque/nonblank output pixels and requires WebGPU when an adapter is available; this prevents a presentation-shader regression from being silently accepted as fallback. It also exercises mouse click zones, wheel turns, double-click zoom, drag panning, Ctrl+wheel and native fullscreen alongside keyboard and simulated controller input.

The current normal profile had Weeb Central installed with an empty library. Its real One Piece first chapter returned 57 pages. All 24 combinations of Off/Fast/Quality, four styles and both directions were exercised; both shader modes used WebGPU. Page 5 (zero-based progress 4) survived a full app/server restart, no renderer errors occurred and both recorded Java PIDs exited. The source-level mixed-content preference and reader preferences were restored after verification. No repository/extension was added and no manga was added to the library by this reader check. Earlier checks also exercised the WebGL path, and real screenshots of single/double/strip rendering were reviewed.

Live `npm run codegen` passed again against the restarted pinned release with unchanged schema artifacts. Optional Level 2 AI/Vulkan upscaling is not completed; its disabled control explains availability and no model/runtime is downloaded. The upstream browser package has not released new code since 2024, so its pinned/tested adapter is an explicit maintenance adaptation. WebGL Quality approximates the CNN path, very large images are downsampled to bound memory, and physical gamepads/non-Windows systems remain unverified. The second checkpoint commit is `feat(m6): upscaling`. M7 has not started.

## M7 activity and offline checkpoint

M7 replaces the Updates, History and Downloads placeholders with generated server operations. Updates has category-scoped library refresh, running/complete/failed status, cancel, individual retry, date groups, read/download/manga actions and a persisted unseen-ID badge. History provides grouped/searchable saved-page entries, reader resume and metadata-backed removal/confirmed clear. Downloads supports single/selected/next-N/all chapter actions, page/global queue progress, pause/resume/cancel/reorder/retry, saved chapters with archive size and confirmed single/bulk deletion. Download settings cover the native location/CBZ/source-concurrency controls, disk usage, main-owned delete-after-read and category-based automatic downloads with an only-on-update policy. Shared focus/gamepad, private audio and cover caches, windowed rows and bounded stale-while-revalidate metadata are retained.

Live codegen against v2.4.2366 passed with unchanged schema snapshots and new typed activity/history/download documents. Unit coverage includes local-calendar groups, history search/removal, same-second history reappearance, queue snapshots/cancellation/progress, default-category automatic downloads and per-manga limits, generated pagination/errors, atomic policy persistence and link-aware disk inspection.

The final `npm run check` passed formatting, lint, strict typechecking, all 180 unit tests and nine Electron E2E scenarios. Both real-server integration tests passed. The M7 Electron scenario covers updates and unseen badge, failed-title retry, download progress, pause/resume/reorder/cancel/error retry, actual local page rendering with remote access blocked, History search/resume and confirmed clear, saved-file deletion, main-process delete-after-read, and persisted policy after three app launches. The eight retained scenarios continue to verify catalog/library, audio/packs, appearance, controller navigation, extension/source lifecycle, real GPU reader output and graceful/forced process cleanup.

The real Windows check downloaded the installed Weeb Central source's One Piece Chapter 1 (57 pages). Its queue restored after a paused restart, saved page bytes remained readable with Java's internet access blocked by a closed loopback SOCKS proxy, and the actual reader resumed from History after another restart. A source refresh failed under the same blocked-network configuration, ruling out an online success. Original proxy settings, library membership, page/read flags and preferences were restored; test download files were deleted. The read timestamp reflects the verification because the pinned API cannot reset history. All four recorded Java PIDs exited; downloaded/reader screenshots were reviewed privately.

API adaptations: polling replaces subscriptions; history deletion hides only Nihon's entries while preserving progress; archive sizes come from verified local HEAD metadata; speed/ETA and detailed queue errors are unavailable rather than fabricated. Source concurrency is the supported server limit. Physical controllers and non-Windows platforms remain unverified. M8 has not started. The milestone commit is `feat(m7): updates, history and downloads`.
