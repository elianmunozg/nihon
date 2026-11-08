# Architecture

## Current M0 runtime

```text
Electron main
  ├─ creates the desktop window
  ├─ loads Vite in development or built local UI in production
  └─ handles the explicitly permitted preload requests
        ↑ typed contextBridge
Electron preload
        ↑ window.nihon
React renderer
  ├─ application shell and local navigation
  └─ reusable UI components from packages/ui
```

The Electron main process has operating-system privileges. The renderer receives only the narrow API exposed by preload and has no Node.js integration. Type declarations keep the bridge contract consistent; main remains responsible for checking runtime inputs and sender origins.

`packages/api-client` and `packages/audio` reserve separate boundaries for later milestones. There is no server child process, generated schema, extension installer, reader, download queue, backup pipeline, or audio engine in the M0 runtime.

## Planned M1 integration

```text
Electron main
  └─ SidecarManager
       ├─ detect or download verified pinned Suwayomi artifact + JRE
       ├─ reserve a free loopback port and dedicated app data directory
       ├─ launch child process and retain diagnostics
       ├─ wait for readiness before exposing the endpoint
       ├─ report failure and support retry
       └─ terminate cleanly on app exit

React renderer
  └─ typed GraphQL client
       └─ live local Suwayomi GraphQL endpoint
```

This is a planned design, not an implemented lifecycle. The exact launch options, readiness operation, API transport behavior, and settings mutations must be discovered from the pinned release. Introspection of that running release will become the checked-in schema source for GraphQL Code Generator. Generated files must never substitute for verifying the runtime endpoint.

No extension repository will be configured automatically. User-supplied repository URLs, extension installation, sources, library data, chapter state, downloads, categories, updates, and backup restore will be managed through Suwayomi's verified capabilities.

## Later boundaries

- UI components and theme tokens remain independent of source APIs and process management.
- Renderer state uses Zustand for local UI preferences and selection. Server-owned manga data remains in the typed API layer once implemented.
- The audio package will own context playlists, event SFX, crossfades, ducking, volume, and autoplay unlocking. Main will provide constrained discovery/access to user pack files as needed.
- Reader progress will be synchronized to the server; local UI state must not become a competing manga database.
- Runtime data belongs in platform app data, not the source tree or installation folder.
- Packaging will include the verified sidecar strategy, app assets, and user-facing diagnostics once M9 is reached.

## Build and test

Vite builds the renderer; the desktop build also produces main and preload code. Playwright launches the real Electron executable with those built files. Unit tests cover application logic without requiring a window. Neither a successful build nor a blank-window launch alone establishes later feature acceptance.
