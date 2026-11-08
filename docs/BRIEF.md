# ROLE & GOAL
You are a senior full-stack engineer. Build "Nihon", a desktop manga reader for Windows (Linux/macOS as a bonus) that is functionally equivalent to Tachiyomi/Mihon/Tachimanga, is compatible with the SAME extension repositories (keiyoushi-style `index.min.json` repo URLs), and whose entire UI looks and feels like the Kingdom Hearts menu system: stylized command menus, a glowing cursor, music, and sound effects.

Work autonomously, milestone by milestone. Do not ask me questions unless truly blocked; make reasonable decisions, document them in /docs/DECISIONS.md, and keep going.

# CRITICAL ARCHITECTURE DECISION (do not deviate)
Tachiyomi extensions are Android APKs. Do NOT try to reimplement the extension runtime. Use **Suwayomi-Server** (https://github.com/Suwayomi/Suwayomi-Server) as a bundled sidecar backend:
- It already loads Tachiyomi/Mihon-compatible extensions, accepts extension repository URLs, manages library/categories/chapters/downloads/updates, and can restore Tachiyomi/Mihon backups.
- Our app is a NEW frontend client over its GraphQL API (default http://127.0.0.1:4567/api/graphql). Use GraphQL introspection to discover the real schema; never guess field names. Pin the Suwayomi version and document it.
- The desktop app must: detect or download the correct Suwayomi build (with bundled JRE), launch it as a child process on a free local port with a dedicated data dir, wait for health, show a themed loading screen, and shut it down cleanly on exit. Handle crashes with a retry/diagnostics screen.
- Extension repositories: provide a UI to add/remove repo URLs (stored through Suwayomi settings), list available extensions, install/update/uninstall, and show language/NSFW filters. Ship with NO repositories preconfigured; the user adds their own.

# TECH STACK
- Electron + Vite + React + TypeScript (strict) + Zustand for state + urql or Apollo for GraphQL (generate types with graphql-codegen from the introspected schema).
- Styling: CSS modules or vanilla-extract + CSS variables for theming; Framer Motion for transitions. No heavy UI kit; the UI is fully custom.
- Audio: Howler.js or the Web Audio API.
- Tests: Vitest for logic, Playwright for E2E smoke tests of the main flows.
- Packaging: electron-builder producing a Windows installer + portable build.
- Repo hygiene: ESLint, Prettier, conventional commits, one commit per milestone, README with setup.

# FEATURES (parity with Tachiyomi/Mihon)
1. Library: grid of covers, categories as tabs, unread badges, sorting/filtering, search, and long-press/right-click multi-select actions (mark read/unread, download, move category, remove).
2. Browse: list of installed sources, with Popular / Latest / Search per source, filters supported by the source, infinite scroll, "in library" markers.
3. Manga detail: cover, description, genres, status, chapter list (sort/filter), add/remove from library, bulk mark read, download chapters.
4. Reader: modes = paged LTR, paged RTL, vertical, webtoon/continuous; double-page spread option; fit width/height/screen; zoom + pan; keyboard, mouse wheel and gamepad controls; preloading of next pages/chapters; remember progress and sync it to the server; chapter transition screens.
5. Updates: new-chapter feed, "update library" action with progress.
6. History: recently read, resume button.
7. Downloads: queue with progress, pause/resume, offline reading.
8. Extensions screen (see above) + Sources screen with enable/disable and language filters.
9. Backup/Restore: import Tachiyomi/Mihon backups (.tachibk/.proto.gz) via Suwayomi, plus export.
10. Settings: general, reader, library, downloads, audio, controls, theme, about. Persist locally and sync relevant ones to the server.
11. Full keyboard AND gamepad navigation across the whole app (D-pad/arrow keys move the cursor, A/Enter confirm, B/Esc back, shoulder buttons switch tabs, triggers change pages in the reader). Use the Gamepad API.

# UI/UX DIRECTION: "KINGDOM HEARTS-STYLE MENU" (ORIGINAL ASSETS ONLY)
Capture the *feel* of the KH menus without copying protected assets:
- Layout language: main "camp menu" with a vertical command list on one side and a large info/preview panel on the other; command-menu-style stacked boxes; bottom-corner contextual help bar with button prompts; character-card-style panels for manga entries (cover + "HP-bar-like" curved progress gauge showing read progress).
- Palette: deep navy and midnight blue backgrounds, cyan/electric-blue panel gradients, white glowing borders, golden-yellow highlight for the selected item, soft bloom/glow, subtle starfield or floating light-particle background, slanted/rounded panel corners.
- Selected item: animated highlight bar + glowing pointer/cursor that slides smoothly between entries; panels slide/scale in with easing; the whole menu "unfolds" on open and collapses on close.
- Typography: a clean, slightly elegant sans or serif display font from Google Fonts or another open-license font (self-host it), used for titles, with a highly readable font for chapter text and descriptions.
- Screens map: Main Menu = Library / Browse / Updates / History / Downloads / Extensions / Settings. Sub-menus slide in from the side. Reader UI is minimal and fades out; its overlay appears in the same menu style.
- Loading screens with a themed animation and rotating tips; empty states styled as in-world messages.
- Accessibility: respect prefers-reduced-motion, keep contrast ratios readable, scalable UI (80–150%), and a "Simple mode" toggle that disables glow/particles for low-end PCs.
- IMPORTANT: Do NOT use any Square Enix/Disney logos, the keyblade or heart emblem artwork, the original game fonts, character art, or any copyrighted sprite or UI texture. Create all graphics originally with CSS/SVG/canvas (e.g., an original abstract "key-shaped" cursor or crown-like motif is fine). Make a theme system (`/src/themes/`) so the visual style is fully swappable.

# AUDIO: MUSIC & SOUND EFFECTS
- Do NOT bundle or download any copyrighted soundtrack or sound effects from games. Instead build a flexible audio engine:
  - `audio-packs/`: folder-based packs with a `manifest.json` mapping events to files (supports mp3/ogg/wav/flac). The user drops in their own music/SFX. Provide a documented example manifest.
  - Ship a default pack made of original assets: generate placeholder SFX procedurally with Web Audio (synth blips) and use royalty-free/CC0 ambient tracks only if the license is verified and recorded in /docs/CREDITS.md. If unsure about a license, ship silence plus the synth SFX.
- Music: per-context BGM (main menu, library, browse, reader, settings, downloads) with smooth crossfades, loop points, shuffle/playlist per context, auto-duck when SFX play, option to lower/mute music in the reader, pause on window blur (toggle).
- SFX events: cursor move, confirm, cancel/back, menu open/close, tab switch, error, success/download complete, page turn, chapter complete, add-to-library, new-updates found, extension installed. Rate-limit rapid cursor moves so it never sounds like machine-gun spam.
- Settings: master/music/SFX sliders, per-category mute, pack selector, "reload packs" button, volume persisted.
- Handle the browser autoplay policy (start audio after the first user interaction).

# PROJECT STRUCTURE (suggested)
/apps/desktop (Electron main + preload + renderer)
/packages/api-client (generated GraphQL types + typed hooks)
/packages/ui (theme, menu components, cursor, panels, gauges)
/packages/audio (audio engine, pack loader)
/docs (DECISIONS.md, ARCHITECTURE.md, CREDITS.md, AUDIO_PACKS.md, THEMING.md)
/AGENTS.md (conventions, commands, how to run tests, definition of done)

# MILESTONES (complete in order; each ends with a working app, tests passing, and a commit)
M0: Monorepo scaffold, lint/format/test, AGENTS.md, Electron window, README.
M1: Suwayomi sidecar manager (download/detect, launch, health check, shutdown, crash UI) + typed GraphQL client from introspection.
M2: Theme engine + core KH-style menu components (command list, panels, animated cursor, help bar, gauges, transitions) + full keyboard/gamepad navigation + storybook-like demo page.
M3: Audio engine + pack loader + procedural default SFX + settings for audio.
M4: Extensions & Sources screens (repo management, install/update/uninstall).
M5: Browse + Manga detail + Library with categories.
M6: Reader with all modes, preloading, progress sync, and controls.
M7: Updates, History, Downloads/offline.
M8: Backup/restore, settings completion, polish, performance pass, Simple mode.
M9: Packaging (installer + portable), E2E smoke tests, final docs.

# ACCEPTANCE CRITERIA
- Fresh install -> app launches the bundled server -> I can add an extension repo URL, install an extension, browse a source, add a manga to the library, download and read a chapter, and progress persists after restart.
- A real Tachiyomi/Mihon backup can be imported.
- The whole app is navigable with only keyboard or only gamepad.
- Music and SFX play, crossfade correctly, and can be replaced by dropping a custom pack folder.
- No copyrighted game assets are included anywhere in the repo or bundle.
- Typecheck, lint, unit and E2E tests pass; `npm run dist` produces a Windows installer.

# WORKING RULES
- Verify every claim by running the code; never mark a milestone done without launching the app and testing it.
- Prefer boring, well-maintained dependencies; record version choices.
- Keep functions small and typed; no `any` unless justified in a comment.
- At the end of each milestone, output a short summary: what was built, how to run it, known limitations, next steps.
- If something about Suwayomi's API or extension compatibility differs from these assumptions, adapt and document it instead of stopping.

Start with M0 now.