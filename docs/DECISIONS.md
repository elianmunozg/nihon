# Implementation decisions

## 2026-11-07 — M0 foundation

### Delivery scope

The first milestone is the launchable desktop scaffold requested in the brief. It establishes real tooling and an honest menu shell. Manga operations, a running backend, gamepad parity, the audio engine, and installers remain incomplete. A placeholder package or menu destination does not count as the later milestone's implementation.

### Native desktop application

Electron hosts the frontend. Development uses Vite and React with strict TypeScript. This is a local desktop project, not a hosted website. Standard native window chrome is retained initially to preserve familiar window controls and avoid an unnecessary custom chrome accessibility surface.

### Package boundaries

The npm workspace contains `apps/desktop`, `packages/ui`, `packages/api-client`, and `packages/audio`. Shared packages are private source workspaces at this stage. The desktop application is the only executable product. The lockfile records exact resolved dependencies; version choices will be maintained with tested updates.

### Toolchain version choices

Direct dependencies are pinned, rather than floating across major releases. Package versions and compatibility metadata were checked against the npm registry during scaffold creation.

| Tool          | M0 version                              | Reason                                                                                                  |
| ------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Node.js       | Recommended 24 LTS; minimum 22.13.0     | Modern supported desktop development runtime; scaffold environment is 24.14.0                           |
| npm           | Minimum 10; scaffold environment 11.9.0 | Native workspaces and reproducible lockfile installation                                                |
| Electron      | 45.2.3                                  | Native desktop shell, isolated preload, and sandboxed renderer                                          |
| Vite          | 8.3.6                                   | Renderer development server and production build                                                        |
| React         | 19.3.1                                  | Typed component frontend                                                                                |
| Zustand       | 5.1.0                                   | Small persisted local UI state boundary                                                                 |
| Framer Motion | 14.10.1                                 | Component transitions with reduced-motion support                                                       |
| TypeScript    | 6.0.3                                   | Strict types; `typescript-eslint` 8.72.1 requires TypeScript below 6.1, so TypeScript 7 is not selected |
| ESLint        | 10.14.0                                 | Current pinned lint toolchain compatible with selected tooling                                          |
| Prettier      | 3.9.10                                  | Consistent source and documentation formatting                                                          |
| Vitest        | 5.1.0                                   | Unit tests using the Vite ecosystem                                                                     |
| Playwright    | 1.65.0                                  | E2E automation against the actual Electron application                                                  |
| esbuild       | 0.28.2                                  | Bundles main and sandbox-compatible preload as CommonJS                                                 |
| jsdom         | 27.4.0                                  | Test DOM compatible with the installed Node.js 24.14.0; jsdom 31 requires Node.js 24.15 or newer        |

Implementation references: [Electron security](https://electronjs.org/docs/latest/tutorial/security), [Vite JavaScript API](https://vite.dev/guide/api-javascript), [Playwright Electron API](https://playwright.dev/docs/api/class-electron), and [esbuild API](https://esbuild.github.io/api/). Registry metadata and the checked-in lockfile are the source for exact dependency versions; these links describe the APIs and security model rather than certifying every installed package version.

The lint toolchain currently pulls in `minimatch` 10.2.6 through ESLint and typescript-eslint. A temporary root override pins `minimatch` to 11.0.1, the patched version identified by [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249). This addresses the advisory's glob-pattern amplification issue in development tooling. Remove the override once upstream tooling selects a patched compatible dependency range, then rerun lint and the full checks. The updated installation reported zero npm audit vulnerabilities; this is the audit result at scaffold time, not a guarantee against future advisories.

### Electron security

The renderer runs with context isolation and without Node.js integration. A narrow preload bridge exposes only declared app/window operations. External navigation is not an alternate route to privileged renderer content. New IPC handlers must validate inputs and keep process/filesystem privileges in main.

### Backend contract

Suwayomi-Server is the required backend. M0 does not download or launch it and does not guess its GraphQL schema. M1 will choose and document an exact tested release and platform artifact, use a dedicated data directory and free loopback port, introspect the live schema, and generate the client types. A fixed default port from the brief is not assumed to be available on a user's computer.

The app will start without repository URLs. Repository settings and extension lifecycle will be delegated to the pinned server version after its API has been verified.

### Visual assets and fonts

The first interface uses original CSS/SVG geometry, a navy/cyan/gold palette, and installed system fonts. No font files or remote font request are needed for M0. A self-hosted open-license display font can be selected in M2 after its license is recorded. No game art, logos, fonts, UI textures, or audio are copied.

### Audio

M0 ships no audio files and does not play sound. M3 will provide original procedural SFX and a file-based user pack loader. Background music stays silent unless a verified licensed track is supplied. The example manifest describes the planned pack shape; it is not evidence of a working loader.

### Verification and packaging

Vitest tests logic; Playwright smoke tests launch the built Electron application with a temporary user-data profile, including a real restart for preference persistence. M0's full check includes both, plus lint, formatting and strict typechecking; the E2E global setup performs the build. Windows installer and portable outputs are reserved for M9. The `dist` command will be added when packaging has been implemented and tested.

### Supported environments

Windows is the primary target for M0. The source avoids unnecessary platform assumptions where practical, but Linux and macOS support is not claimed before being run and tested on those systems. Node.js 24 LTS is recommended; the workspace minimum is Node.js 22.13.0.
