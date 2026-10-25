# A11y Verification Report — Hex theme

> Marking legend: `[x]` verified with evidence · `[!]` failed · `[~]` partial, missing part written · `[ ]` not verified, reason written.

## 📌 Validation Context
- **Feature:** Hex theme — page type `hex-nest` (lot 22: cell per element, edit mode for placing them, center sign-in / sign-out), widgets `hex-light`, `hex-shutter`, `hex-switch`, `hex-nav`, `hex-core`, `hex-icon`, full-screen details, aspect Nuit. Checked in Storybook; inside the app (Tauri window) not yet.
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
- [x] **Contrast, aspect Nuit** (WCAG formula; surface #0d1216, background #000000; a lit cell mixes 16 % of its category into the surface):
  | Pair | Foreground | Background | Ratio | Floor | Result |
  | :--- | :--- | :--- | ---: | ---: | :--- |
  | Text on surface | #e8eef2 | #0d1216 | 16.09:1 | 4.5:1 | ✅ |
  | Text on background | #e8eef2 | #000000 | 17.94:1 | 4.5:1 | ✅ |
  | Secondary text on surface | #a8b3bb | #0d1216 | 8.81:1 | 4.5:1 | ✅ |
  | Secondary text on background | #a8b3bb | #000000 | 9.83:1 | 4.5:1 | ✅ |
  | Cell outline on surface | #6f7e88 | #0d1216 | 4.50:1 | 3:1 | ✅ |
  | Cell outline on background | #6f7e88 | #000000 | 5.02:1 | 3:1 | ✅ |
  | Focus ring on surface | #7fb0ff | #0d1216 | 8.57:1 | 3:1 | ✅ |
  | Focus ring on background | #7fb0ff | #000000 | 9.56:1 | 3:1 | ✅ |
  | Navigation / accent on surface | #3fd9d0 | #0d1216 | 10.80:1 | 3:1 | ✅ |
  | Navigation / accent on background | #3fd9d0 | #000000 | 12.05:1 | 3:1 | ✅ |
  | Light on surface | #f5d04c | #0d1216 | 12.56:1 | 3:1 | ✅ |
  | Light on background | #f5d04c | #000000 | 14.01:1 | 3:1 | ✅ |
  | Heating on surface | #ff6b5b | #0d1216 | 6.73:1 | 3:1 | ✅ |
  | Heating on background | #ff6b5b | #000000 | 7.51:1 | 3:1 | ✅ |
  | Air on surface | #5aa9ff | #0d1216 | 7.67:1 | 3:1 | ✅ |
  | Air on background | #5aa9ff | #000000 | 8.55:1 | 3:1 | ✅ |
  | Openings on surface | #c49bff | #0d1216 | 8.50:1 | 3:1 | ✅ |
  | Openings on background | #c49bff | #000000 | 9.48:1 | 3:1 | ✅ |
  | Security on surface | #ff6fa8 | #0d1216 | 7.26:1 | 3:1 | ✅ |
  | Security on background | #ff6fa8 | #000000 | 8.09:1 | 3:1 | ✅ |
  | Energy on surface | #a3e05a | #0d1216 | 11.99:1 | 3:1 | ✅ |
  | Energy on background | #a3e05a | #000000 | 13.37:1 | 3:1 | ✅ |
  | Mood on surface | #d9dee5 | #0d1216 | 13.93:1 | 3:1 | ✅ |
  | Mood on background | #d9dee5 | #000000 | 15.53:1 | 3:1 | ✅ |
  | Text on a lit light cell | #e8eef2 | #32301f | 11.37:1 | 4.5:1 | ✅ |
  | Secondary text on a lit light cell | #a8b3bb | #32301f | 6.23:1 | 4.5:1 | ✅ |
  | Text on a lit heating cell | #e8eef2 | #342021 | 13.05:1 | 4.5:1 | ✅ |
  | Secondary text on a lit heating cell | #a8b3bb | #342021 | 7.15:1 | 4.5:1 | ✅ |
  | Text on a lit security cell | #e8eef2 | #34212d | 12.80:1 | 4.5:1 | ✅ |
  | Secondary text on a lit security cell | #a8b3bb | #34212d | 7.01:1 | 4.5:1 | ✅ |
  | Text on a lit navigation cell | #e8eef2 | #153234 | 11.67:1 | 4.5:1 | ✅ |
  | Secondary text on a lit navigation cell | #a8b3bb | #153234 | 6.39:1 | 4.5:1 | ✅ |
- [x] **Motion:** the decorative rings turn continuously (90 s and 46 s per turn, Cédric 2026-10-19); the pause of SC 2.2.2 is the terminal's display option « Sans mouvement continu » (measured in Chromium 2026-10-20: rings `paused` with it, no animation with « Aucune » or the system's reduce setting).
- [ ] **In the app:** keyboard, screen reader and reduced motion inside the Tauri window — Cédric.

