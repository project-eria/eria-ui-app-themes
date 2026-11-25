# ERIA app themes

Themes of the ERIA app other than **Base**, which is built into
[eria-ui-app](../eria-ui-app). A theme is a coherent set of **page templates**,
**widgets** and **aspects** ([PLAN.md §5.00](../eria-ui-app/PLAN.md)); each page is
shown in the theme chosen when it was created. These themes are served by eria-ui-server
as signed archives and added without recompiling the app. Contract:
[eria-ui-app/THEMES.md](../eria-ui-app/THEMES.md).

| Theme | Folder | Status |
|---|---|---|
| Hex — nest of hexagons (PLAN §5.6) | [`themes/hex`](themes/hex) | page types `hex-nest` (logo in the center, account top left, cell chosen per element, edit mode for placing them) and `hex-room` (layout « piece »: bar with floor plan, isometric render by layers with the hexagons around it, demo images in `rooms/salon`); device widgets `hex-light`, `hex-shutter`, `hex-camera`; data widgets `hex-switch`, `hex-choice` (one or several values, as petals), `hex-number` (setting), `hex-value` (read only), `hex-button` (action); links `hex-nav`, `hex-nav-group` — all in the `hex` format, the format of every Hex slot; indicators beside the nest `hex-clock`, `hex-reading`, `hex-power` (column or chip); notifications bar and panel `hex-notices`; aspect Nuit (night blue, dark cockpit: colour only for an active state chosen per element and for anomalies — « Signaler », [DESIGN.md](themes/hex/DESIGN.md)); rounded corners. `hex-fan` waits for a fan capability |

## Layout

```
themes/<id>/
  theme.json          manifest (THEMES.md: sdk 3, pages with their format, widgets with accepts, name and formats, aspects, options)
  aspects/*.css       one stylesheet per aspect, set on the page element
  src/index.ts        entry: registers the elements
  src/*.stories.ts    Storybook stories
  icons/*.svg         one file per icon (inlined by the build)
  DESIGN.md           design principles of the theme (Hex: dark cockpit)
  A11Y-DECISIONS.md   pattern choices of the theme (Base's log applies too)
  REPORT.md           accessibility report of the theme
```

## SDK

Themes import everything (lit, `EriaWidget`, the app's messages, `getLocale`) from
**`/_sdk/eria-widgets.js`**, the SDK the app serves, so they share its behavior and its
single copy of lit. This repo expects the app next to it (`../eria-ui-app`):

- types: `tsconfig.json` maps the SDK to `../eria-ui-app/src/sdk/index.ts`;
- Storybook: aliases it to the built SDK, `../eria-ui-app/static/sdk/eria-widgets.js`
  (`pnpm sdk` builds it);
- build: left external.

Looks come from the theme's own aspects (`aspects/*.css`), which set the `--eria-*`
variables on the page element, over the app's aspect. Storybook loads them on `<html>`.

## Commands

```
pnpm install
pnpm storybook        # builds the app's SDK, then http://localhost:6007
pnpm test             # unit tests
pnpm check            # TypeScript
pnpm build            # dist/<id>/: index.js, theme.json, aspects/, REPORT.md
```

Then pack and sign it (test key by default, accepted by development builds only) into
the server's themes folder:

```
../eria-ui-app/scripts/pack-theme.sh dist/hex ../eria-ui-server/themes
```

The script runs from any folder (it signs with the app's `pnpm tauri signer`) and fails if
no `.sig` was written.

## Try it in the app (eria-dummy)

Storybook shows the widgets alone; the app's browser mode (`pnpm dev`) runs on the mock house
of `mock.ts` and loads no theme. To see a theme in the real app:

1. Build and pack it (above), then rebuild the test house's server, whose image copies
   `../eria-ui-server/themes`:
   `cd ../golang/apps/eria-dummy && docker compose up -d --build eria-ui-server`.
2. Run the development app: `cd ../eria-ui-app && pnpm tauri dev`. Only development builds
   accept the test key; the installed app refuses the theme and shows Base.
3. First start: type the server address `https://localhost:8091`, then sign in with a test
   parent of eria-dummy (the development app keeps its servers and session in
   `~/Library/Application Support/com.eria.app/dev`).
4. Pages made in Hex (or a profile whose theme is Hex) are drawn by the new version. After
   repacking and rebuilding the server, the app reconnects and fetches the archive again,
   since its hash changed; no cache to clear. Reload the window (⌘R) if a page is still on the
   old version.
