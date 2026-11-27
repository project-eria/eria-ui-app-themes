# A11y Verification Report — Hex theme

> Marking legend: `[x]` verified with evidence · `[!]` failed · `[~]` partial, missing part written · `[ ]` not verified, reason written.

## 📌 Validation Context
- **Feature:** Hex theme — page type `hex-nest` (lot 22: cell per element, edit mode for placing them, center sign-in / sign-out, since 2026-10-28 a logo in the center and `hex-account` top left), widgets `hex-light`, `hex-shutter`, `hex-switch`, `hex-nav`, `hex-icon`, full-screen details, aspect Nuit. Checked in Storybook; inside the app (Tauri window) not yet.
- **Test date:** 2026-10-10, nest 2026-10-18
- **Standard version:** 2.2.0
- **Profile:** Standard (AA), 44 × 44 px targets (PLAN.md §4).
- **Compliance status:** ⚠️ CONDITIONAL — automated checks pass; browser and assistive-technology checkpoints open.
- **Verification independence:** generating session only (Claude), no fresh-context verifier yet.
- **Static gate (`verify-a11y.py`):** PASS (0 error(s), 5 warning(s)) — *run on: 2026-10-18 (Python 3.13 via nix). Warnings: the human scenarios of guide-buttons, guide-forms, guide-form-controls, guide-modals and guide-toasts-notifications are still to do (Cédric, with VoiceOver), and the lit-cell fills are computed by `color-mix()`, so their hex values are not in the source.*

## 1. Technical Verification
- [x] **Axe-Core:** axe-core 4.14 on the stories (switch: categories, read-only, details; center: three modes; nest preview; navigation), dark and light: **0 violations** (2026-10-10).
- [x] **Semantics:** switch = `button role="switch"` + `aria-checked`; navigation = `<a href>` with `aria-current="page"`; center and Details = native `button`; icons `aria-hidden` (code-read).

## 2. Focus
- [x] **Focus indicator:** drawn on the hexagon outline (`--eria-focus`, 1.5 × `--eria-focus-width`), solid even on the dashed signed-out center; Details button: outline 2 px offset (screenshots, 2026-10-10).
- [ ] **Tab order in a real nest:** the nest layout does not exist yet.

## 3. Behavior
- [x] **Toggle:** a click toggles `aria-checked` through the `toggle` action (Storybook play test "Basculer").
- [x] **Failure:** the command error becomes an `eria-error` event shown by the page in `role="alert"`, plus a 450 ms shake (play test "Echec commande").
- [ ] **Screen reader:** not verified — VoiceOver on the stories, by Cédric.

## 4. Visual Perception
- [x] **Colors:** since lot 22 Hex ships one aspect, Nuit, measured below (« Nest and aspect Nuit »). The day colors of 2026-10-10 are no longer shipped (aspect Jour later).
- [x] **Redundancy:** state = category color **and** visible text **and** `aria-checked`; read-only = padlock + disabled, never dimmed.
- [x] **Names never truncated:** they wrap (story "Nom long").

## 5. Motion
Entrance (850 ms, staggered 60 ms), state transition (0.3 s), one 3.8 s glow breath after switching on, signed-out center (4.2 s dashed march, 2.8 s pulse), mode change (750 ms), deny shake (450 ms), press. All inside `@media (prefers-reduced-motion: no-preference)` or skipped by a `matchMedia('(prefers-reduced-motion: reduce)')` check; with reduce, 0 running animations measured in Chromium (2026-10-10). Nothing moves for more than 5 s unless a page sets `--eria-hex-loops: infinite` (then SC 2.2.2 needs a pause control); nothing flashes.
- [ ] **Reduced motion with the OS setting:** not verified on a real device — Cédric.

## Nest and aspect Nuit (lot 22, 2026-10-18)
- [x] **Axe-Core:** axe-core 4.11.0 (`wcag2a/aa`, `wcag21a/aa`, `wcag22aa`) on the nest stories « Connecté » and « Modification » (an element chosen): **0 violations**.
- [x] **Reading order:** center, then ring 1 clockwise from the top, then ring 2 (DOM order read in Storybook).
- [x] **Placing:** choosing « Salon » then a free cell moves it, announces « « Salon » placé dans l'anneau 2. » and puts the focus back on its button (scripted in Storybook).
- [x] **Contrast, aspect Nuit** (WCAG formula; night blue since 2026-10-25: surface #161e30, background measured at the lightest point of its gradient #27314a, the grid of hexagons at 7 % adds no measurable change; a lit cell mixes 16 % of its category into the surface; high contrast keeps the black of 2026-10-18):
  | Pair | Foreground | Background | Ratio | Floor | Result |
  | :--- | :--- | :--- | ---: | ---: | :--- |
  | Text on surface | #e8eef2 | #161e30 | 14.21:1 | 4.5:1 | ✅ |
  | Text on background | #e8eef2 | #27314a | 11.05:1 | 4.5:1 | ✅ |
  | Secondary text on surface | #a8b3bb | #161e30 | 7.79:1 | 4.5:1 | ✅ |
  | Secondary text on background | #a8b3bb | #27314a | 6.05:1 | 4.5:1 | ✅ |
  | Cell outline on surface | #7d8bab | #161e30 | 4.87:1 | 3:1 | ✅ |
  | Cell outline on background | #7d8bab | #27314a | 3.79:1 | 3:1 | ✅ |
  | Focus ring on surface | #7fb0ff | #161e30 | 7.57:1 | 3:1 | ✅ |
  | Focus ring on background | #7fb0ff | #27314a | 5.88:1 | 3:1 | ✅ |
  | Navigation / accent on surface | #3fd9d0 | #161e30 | 9.54:1 | 3:1 | ✅ |
  | Navigation / accent on background | #3fd9d0 | #27314a | 7.42:1 | 3:1 | ✅ |
  | Light on surface | #f5d04c | #161e30 | 11.10:1 | 3:1 | ✅ |
  | Light on background | #f5d04c | #27314a | 8.62:1 | 3:1 | ✅ |
  | Heating on surface | #ff6b5b | #161e30 | 5.95:1 | 3:1 | ✅ |
  | Heating on background | #ff6b5b | #27314a | 4.62:1 | 3:1 | ✅ |
  | Air on surface | #5aa9ff | #161e30 | 6.78:1 | 3:1 | ✅ |
  | Air on background | #5aa9ff | #27314a | 5.27:1 | 3:1 | ✅ |
  | Openings on surface | #c49bff | #161e30 | 7.51:1 | 3:1 | ✅ |
  | Openings on background | #c49bff | #27314a | 5.84:1 | 3:1 | ✅ |
  | Security on surface | #ff6fa8 | #161e30 | 6.41:1 | 3:1 | ✅ |
  | Security on background | #ff6fa8 | #27314a | 4.98:1 | 3:1 | ✅ |
  | Energy on surface | #a3e05a | #161e30 | 10.59:1 | 3:1 | ✅ |
  | Energy on background | #a3e05a | #27314a | 8.23:1 | 3:1 | ✅ |
  | Mood on surface | #d9dee5 | #161e30 | 12.30:1 | 3:1 | ✅ |
  | Mood on background | #d9dee5 | #27314a | 9.56:1 | 3:1 | ✅ |
  | Text on a lit light cell | #e8eef2 | #34383b | 10.11:1 | 4.5:1 | ✅ |
  | Secondary text on a lit light cell | #a8b3bb | #34383b | 5.54:1 | 4.5:1 | ✅ |
  | Text on a lit heating cell | #e8eef2 | #382c39 | 11.30:1 | 4.5:1 | ✅ |
  | Secondary text on a lit heating cell | #a8b3bb | #382c39 | 6.19:1 | 4.5:1 | ✅ |
  | Text on a lit security cell | #e8eef2 | #382c42 | 11.16:1 | 4.5:1 | ✅ |
  | Secondary text on a lit security cell | #a8b3bb | #382c42 | 6.12:1 | 4.5:1 | ✅ |
  | Text on a lit navigation cell | #e8eef2 | #1f3847 | 10.46:1 | 4.5:1 | ✅ |
  | Secondary text on a lit navigation cell | #a8b3bb | #1f3847 | 5.73:1 | 4.5:1 | ✅ |
  | Text on a lit openings cell | #e8eef2 | #2e304d | 10.90:1 | 4.5:1 | ✅ |
  | Secondary text on a lit openings cell | #a8b3bb | #2e304d | 5.97:1 | 4.5:1 | ✅ |
- [x] **Motion:** the decorative rings turn continuously (90 s and 46 s per turn, Cédric 2026-10-19); the pause of SC 2.2.2 is the terminal's display option « Sans mouvement continu » (measured in Chromium 2026-10-20: rings `paused` with it, no animation with « Aucune » or the system's reduce setting).
- [ ] **In the app:** keyboard, screen reader and reduced motion inside the Tauri window — Cédric.


## App panels dressed by Hex (0.7.0, 2026-11-21)
Since 0.7.0 the « Ajouter » window, the settings of an element, a new page and the map of the
pages are the app's own panels (covered by the app's REPORT.md); Hex only dresses them
(`panels.css`, the Nuit palette on the app's variables) and draws the preview (`hex-preview`, inert).
The former Hex panels (`hex-add`, `hex-settings`, `hex-pages`) and their checks are gone.
- [x] **Contrast** (WCAG formula, on the panel surface #161e30 and on the hover/selected fill ≈ #2f3747):
  | Pair | Foreground | Background | Ratio | Floor | Result |
  | :--- | :--- | :--- | ---: | ---: | :--- |
  | Text | #e8eef2 | #161e30 | 14.21:1 | 4.5:1 | ✅ |
  | Secondary text | #a8b3bb | #161e30 | 7.79:1 | 4.5:1 | ✅ |
  | Field outline | #7d8bab | #161e30 | 4.87:1 | 3:1 | ✅ |
  | Focus ring | #7fb0ff | #161e30 | 7.57:1 | 3:1 | ✅ |
  | Danger text | #ff9b9b | #161e30 | 8.25:1 | 4.5:1 | ✅ |
  | Primary button text | #0b0f1a | #3fd9d0 | 10.98:1 | 4.5:1 | ✅ |
  | Secondary text on hover fill | #a8b3bb | #2f3747 | 5.59:1 | 4.5:1 | ✅ |
  | Field outline on hover fill | #7d8bab | #2f3747 | 3.50:1 | 3:1 | ✅ |
- [ ] **Not checked:** axe and screen reader on the dressed panels in the Tauri window (eria-dummy) — to do with Cédric.

## Cameras (0.8.0, 2026-11-21)
`hex-camera` (nest double cell, room single cell, detail image form) and `hex-cameras` (mosaic page).
- [x] **Behaviour in Storybook** (« Hex/Hexagones/Caméra », Chromium, 2026-11-21): the double cell sits on two cells of a row beside the logo; a detection shows the tag 2 s; the detail opens on the 4K image renewed every second, « Pause » freezes it (« En pause · image de … »); in the mosaic a detection brings « Portail » large, activating « Entrée » puts it large and only it is `aria-pressed`; phone width: large view first.
- [x] **Contrast** (WCAG formula; worst case: a white image under the shade):
  | Pair | Foreground | Background | Ratio | Floor | Result |
  | :--- | :--- | :--- | ---: | ---: | :--- |
  | Name over the shaded image | #e8eef2 | ≈ #39404d | 9.71:1 | 4.5:1 | ✅ |
  | Time over the shaded image | #c9d3da | ≈ #39404d | 7.47:1 | 4.5:1 | ✅ |
  | Detection tag | #11171c | #ff6fa8 | 6.96:1 | 4.5:1 | ✅ |
  | « 4K · heure » pill over a white image | #e8eef2 | ≈ #504f5a | 6.18:1 | 4.5:1 | ✅ |
  | Camera outline (secu) | #ff6fa8 | #27314a | 4.98:1 | 3:1 | ✅ |
  | Camera shown large (accent) | #3fd9d0 | #27314a | 7.42:1 | 3:1 | ✅ |
  | « Pause » pressed | #11171c | #ff6fa8 | 6.96:1 | 4.5:1 | ✅ |
- [ ] **Not checked:** axe on the stories, VoiceOver, the Tauri window with a real camera (eria-dummy cannot show its devices at the moment: its server gets 401 from the nodes).


## Dark cockpit, « Signaler », rounded corners (0.10.0, 2026-11-25)
The category colours are gone ([DESIGN.md](DESIGN.md)): the aspect of each state is set per
element (Neutre, Actif in a swatch, Attention in orange); navigation in the cells' neutral;
corners rounded by 8 %. A lit cell mixes 16 % of its colour into the surface, as before.
- [x] **Behaviour in Storybook** (« Hex/Hexagones/Signaler », Chromium, 2026-11-25): a light on is yellow by default, « Neutre » keeps it plain while the room page still gets `data-lit`; « Attention » draws the orange outline, the « ! » in its notch and the reason, which is in the control's name (« Alarme Alarme coupée »); toggling gives the other state's aspect; a value above its threshold keeps its value and adds the reason; read-only + attention shows both notches. Nest « Connecté »: only the light on is coloured. Camera: neutral at rest, orange on a detection.
- [x] **Contrast** (WCAG formula, surface #161e30, backdrop's lightest point #27314a):
  | Pair | Foreground | Background | Ratio | Floor | Result |
  | :--- | :--- | :--- | ---: | ---: | :--- |
  | Attention (orange) on surface | #ff9440 | #161e30 | 7.57:1 | 3:1 | ✅ |
  | Attention (orange) on background | #ff9440 | #27314a | 5.89:1 | 3:1 | ✅ |
  | Notice « Attention » word on the panel | #ff9440 | #161e30 | 7.57:1 | 4.5:1 | ✅ |
  | Actif white on surface / background | #e8eef2 | #161e30 / #27314a | 14.21 / 11.05:1 | 3:1 | ✅ |
  | Actif yellow on surface / background | #f5d04c | #161e30 / #27314a | 11.10 / 8.62:1 | 3:1 | ✅ |
  | Actif blue on surface / background | #5aa9ff | #161e30 / #27314a | 6.78 / 5.27:1 | 3:1 | ✅ |
  | Actif violet on surface / background | #c49bff | #161e30 / #27314a | 7.51 / 5.84:1 | 3:1 | ✅ |
  | Actif green on surface / background | #a3e05a | #161e30 / #27314a | 10.59 / 8.23:1 | 3:1 | ✅ |
  | Actif cyan on surface / background | #3fd9d0 | #161e30 / #27314a | 9.54 / 7.42:1 | 3:1 | ✅ |
  | Text / secondary on a white lit cell | #e8eef2 / #a8b3bb | #323b4c | 9.67 / 5.30:1 | 4.5:1 | ✅ |
  | Text / secondary on a yellow lit cell | #e8eef2 / #a8b3bb | #34383b | 10.13 / 5.55:1 | 4.5:1 | ✅ |
  | Text / secondary on a blue lit cell | #e8eef2 / #a8b3bb | #21324d | 11.09 / 6.08:1 | 4.5:1 | ✅ |
  | Text / secondary on a violet lit cell | #e8eef2 / #a8b3bb | #2e304d | 10.91 / 5.97:1 | 4.5:1 | ✅ |
  | Text / secondary on a green lit cell | #e8eef2 / #a8b3bb | #283a3b | 10.23 / 5.60:1 | 4.5:1 | ✅ |
  | Text / secondary on a cyan lit cell | #e8eef2 / #a8b3bb | #1f3847 | 10.46 / 5.73:1 | 4.5:1 | ✅ |
  | Text / reason on an attention cell | #e8eef2 / #e8eef2 | #373138 | 10.85:1 | 4.5:1 | ✅ |
  | Detection tag | #11171c | #ff9440 | 8.22:1 | 4.5:1 | ✅ |
  | Navigation outline on surface / background | #7d8bab | #161e30 / #27314a | 4.87 / 3.79:1 | 3:1 | ✅ |
  | Text on the current page's navigation cell | #e8eef2 | #232c40 | 11.98:1 | 4.5:1 | ✅ |
  | Primary button text in the panels (accent = muted grey) | #0b0f1a | #a8b3bb | 8.96:1 | 4.5:1 | ✅ |
- [x] **Axe-Core** on « Hex/Hexagones/Signaler » (wcag2a/aa, wcag21a/aa, wcag22aa, 2026-11-25): **0 violations**.
- [ ] **Not checked:** the « Signaler » fields in the app's settings panel and their preview, VoiceOver, the Tauri window (eria-dummy); `shape()` in the WebKitGTK of the Linux terminals (the sharp polygon is the fallback).

## Control hexagon (0.11.0, 2026-11-25)
Light, switch and shutter: the fill rises to the real level, the set point (pushed by
eria-ui-server) is a coloured outline and a dashed line with « 30 → 70 % », a sending command a
marching dashed outline; « Sans réponse » / « Refusé » with their hint; offline dimmed and
dotted; the « ⋮ » button opens a radial menu; drag after a hold; guarded action
([A11Y-DECISIONS.md](A11Y-DECISIONS.md), 2026-11-25).
- [x] **Behaviour in Storybook** (« Volets › En mouvement », « Volets › Action gardée », Chromium, 2026-11-25): sending → set point and « 25 → 100 % » → reached; radial menu at its six fixed places, first focus on the first enabled option, Esc / outside / centre fold it and the focus goes back; long press, right click, Shift+F10 open it, the release after a long press toggles nothing; a drag after 250 ms sets the level, a sooner move sends nothing, ↓ steps by 10 %; a hold released early sends nothing, a full hold sends once after « Envoi dans 5 s », Enter opens the confirmation (focus on « Annuler »), « Annuler » cancels and gives the focus back. Also tried in the Tauri app on eria-dummy by Cédric.
- [x] **Contrast:** the gauge's fill mixes 16 % of the colour, as a lit cell (the text pairs above hold); a Neutre gauge mixes 16 % of the ink, as the white swatch. The set point outline and line use the Actif swatches (≥ 3:1 above), the hold ring the attention orange (7.57 / 5.89:1), the failures the danger red as before.
- [x] **« ⋮ » in the right flank's notch** (Storybook « Pages › Nid › Connecté », 2026-11-25): hidden at rest, shown with its break of the outline on hovering a cell, alone or with the padlock's break; always shown in the phone emulation (`hover: none`); target 24 × 44 px, its dots in ink on the backdrop (≥ 11:1).
- [ ] **Not checked:** axe on the new stories, VoiceOver, a real touch screen (the drag's scroll lock once grabbed).

## Pages by context (0.12.0, 2026-11-26)
The nest places the page for every rule at once (CONTEXT-PAGES-DESIGN): an element keeps its cell
in every context, elements never shown together share one, the grid keeps its size; « +n » opens a
nest of the elements beyond three rings; under the incident rule, a banner and the cause at the
centre; « Non autorisé » cells in edit mode, « État non visible » for a command without its state
([A11Y-DECISIONS.md](A11Y-DECISIONS.md), 2026-11-26).
- [x] **Behaviour in Storybook** (« Pages › Nid › Par contexte », « · « +n » », « · Incident », Chromium, 2026-11-26): the same cells under every rule and the same 176 px cells; 35 elements and « +5 », its nest (no account), « Retour » closing it and giving the focus back; the banner « Alerte · Intrusion · 22:14 » and the cause at the centre with « ! », only the incident actions around. Also tried in the Tauri app on eria-dummy by Cédric.
- [x] **Contrast:** the incident's fill and the banner mix 20–22 % of the danger red into the surface (#443745 about): text 9.4:1, secondary 5.2:1 (≥ 4.5:1); the red outline and « ! » as the failed cells (≥ 3:1).
- [ ] **Not checked:** axe on the new stories, VoiceOver.

## Aspect Nuit sobre (0.13.0, 2026-11-27)

A second aspect for slow terminals (Raspberry Pi 3), chosen per terminal by the admin
(`aspects/nuit-sobre.css`, imports Nuit). Same tokens; flat ground (`--eria-bg` #121829,
no gradient, no hexagon grid) and no backdrop blur (room panels, toasts and the petals'
veil become opaque surfaces).

- [x] **Contrast** (WCAG formula, against the flat ground #121829 instead of Nuit's lightest
  point #27314a): text #e8eef2 15.1:1 (Nuit 11.1), muted #a8b3bb 8.3:1 (6.1), outlines
  #7d8bab 5.2:1 (3.8), focus #7fb0ff 8.0:1 (5.9), danger #ff9b9b 8.8:1 (6.4). Every value is
  at least Nuit's; surfaces (#161e30) unchanged. High contrast still overrides it (nuit.css).
- [ ] **In the app** on the Pi terminal: to check by a human (panels, toasts, petals' veil).
