# Theming

The M0 interface establishes an original navy/cyan/gold command-menu direction using CSS modules and CSS custom properties. It uses no remote textures or game assets. The reusable UI package owns shared visual primitives; the renderer composes the application shell.

## Design direction

- Deep navy backgrounds with cyan panel edges and readable pale text.
- A gold selection accent and clear keyboard focus.
- Original SVG/CSS ornament, restrained glow, and motion that respects reduced-motion preferences.
- Installed system fonts in M0; no external font request or bundled font file.
- Honest empty states until the server integration can provide real content.

## Editing the current theme

Start with the renderer's CSS modules and the shared component styles in `packages/ui`. Keep recurring colors, spacing, borders, and motion values in custom properties. Do not hard-code individual source or manga behavior into visual primitives.

M0 is a starter theme, not the complete M2 theme engine. M2 will establish swappable theme definitions under a `src/themes/` boundary, reusable command lists, gauges, an animated cursor, shared transitions, and a component demonstration surface. It will also complete full keyboard/gamepad focus behavior and scalable UI requirements. A visible focus style is required even when animation or glow is disabled.

## Asset rules

Create decoration with original SVG, CSS, or canvas. Do not include the original game fonts, keyblade/heart emblem artwork, characters, logos, textures, or sprites. Any future self-hosted typeface must have an open redistribution license recorded in `CREDITS.md` before its files are added.

## Verification

Inspect the app at its supported minimum size and normal desktop sizes. Verify focus order and readable contrast, test the operating system's reduced-motion preference, and check any local simple-mode preference if present. Later M2 completion also requires UI scale from 80% to 150% and gamepad-only navigation.
