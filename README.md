# Nihon

A Windows-first desktop manga reader with an original midnight-blue command-menu interface. Electron hosts the React frontend. Suwayomi-Server will supply Tachiyomi/Mihon-compatible extension support through its GraphQL API; Nihon will not implement an Android extension runtime.

## Current milestone: M0 complete

This foundation provides the npm workspace, Electron window, isolated preload bridge, original menu shell, strict TypeScript, linting, formatting, unit tests, and desktop smoke tests. It is not yet a working manga reader. Server startup, extension management, manga browsing, reading, audio, backup import, and installer production are scheduled for later milestones. No extension repositories are configured.

## Run locally

Use Node.js 24 LTS and npm 10 or newer. The project requires Node.js 22.13.0 or newer. Windows is the primary development target.

```powershell
npm ci
npm run dev
```

Run commands from the repository root. `dev` starts Vite and the Electron desktop window. The first launch downloads the pinned Electron binary if it is not already cached, so that launch needs network access. Renderer changes hot reload; restart `npm run dev` after changing main or preload code. Closing the desktop window also stops the development process. No Java installation, Suwayomi download, account, or extension repository is needed for M0.

The interface supports mouse navigation and basic keyboard selection. Full gamepad navigation and reader controls belong to M2 and M6.

## Validate

```powershell
npm run check
```

The aggregate check runs formatting validation, linting, typechecking, unit tests, and Playwright smoke tests against Electron. The E2E global setup builds the application once before launching it. The desktop tests require an interactive desktop session and use a temporary profile, including a real application restart to check preference persistence. Their generated reports are ignored by Git.

M0 was verified on Windows on 2026-11-07 using Node.js 24.14.0 and npm 11.9.0: the full check passed with 18 unit tests and 2 Electron E2E tests. Both built and development windows were launched, and screenshots were inspected at normal scale and 150% scale at the minimum window size. A clean `npm ci` also completed with zero reported audit vulnerabilities. See [MILESTONES.md](docs/MILESTONES.md) for scope and limitations.

Individual commands:

| Command                | Purpose                                         |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Start the development app                       |
| `npm start`            | Launch the previously built app                 |
| `npm run build`        | Build the Electron main/preload and renderer    |
| `npm run typecheck`    | Check strict TypeScript across the workspace    |
| `npm run lint`         | Run ESLint                                      |
| `npm run format`       | Format source and documentation                 |
| `npm run format:check` | Check Prettier formatting                       |
| `npm test`             | Run Vitest once                                 |
| `npm run test:e2e`     | Launch the built app for Playwright smoke tests |
| `npm run check`        | Run the full M0 verification sequence           |

`build` produces application build output, not a Windows installer. Installer and portable builds are the M9 deliverables; a `dist` command will be added with that milestone.

## Repository map

```text
apps/desktop/       Electron main, preload, and React renderer
packages/ui/        Original reusable visual components
packages/api-client/ API boundary; schema generation begins in M1
packages/audio/     Audio boundary; engine implementation begins in M3
audio-packs/        Documented pack template; no bundled music
docs/               Architecture, decisions, credits, and roadmap
```

Read [AGENTS.md](AGENTS.md) before changing the project. [DECISIONS.md](docs/DECISIONS.md) records implementation choices, [ARCHITECTURE.md](docs/ARCHITECTURE.md) separates current behavior from planned integration, and [MILESTONES.md](docs/MILESTONES.md) tracks remaining work. The original request is preserved in [BRIEF.md](docs/BRIEF.md).

## Next milestone

M1 will pin a verified Suwayomi release, detect or download its platform build with JRE, manage a dedicated local server process, and generate GraphQL types from the running server's introspected schema. Its completion will require a real launch, health check, shutdown test, and failure recovery test. No Suwayomi version or API field is assumed by the M0 scaffold.

The visual design uses original CSS/SVG assets and system fonts. No game artwork, game fonts, soundtrack, or sound effects are included. See [CREDITS.md](docs/CREDITS.md).
