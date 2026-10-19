# A11Y Decisions — Hex theme

Pattern choices specific to the Hex theme. The app's log
([eria-ui-app/A11Y-DECISIONS.md](../../../eria-ui-app/A11Y-DECISIONS.md)) applies too, with
its rules (one line per decision, never fork silently: ask Cédric).

## Decisions

- **Motion** → animations allowed, all gated by `prefers-reduced-motion: no-preference` (the nest's decorative rings settle once in 4.5 s at the entrance, 2026-10-18): lit glow (transition + one 3.8 s breath after switching on), signed-out center (dashed outline marching 4.2 s, 2.8 s pulse), hexagon entrance (850 ms, 60 ms stagger), mode change (750 ms), deny shake (450 ms), press; every loop plays `--eria-hex-loops` times (1, each ≤ 5 s: SC 2.2.2; `infinite` only with a pause control); text color never transitions. Navigation hexagons get no animation of their own. (2026-10-10, widened by Cédric)
- **State color of a hexagon** → its category color (`--eria-cat-*`, ≥ 3:1 against surface and background in each scheme, darker tints by day); `--eria-lit` amber only as fallback; the state is also given by `aria-checked` and the visible text. Navigation hexagons keep one fixed color. (2026-10-10)
- **Opening a device's detail page from a hexagon** → separate visible "Details" button astride the bottom vertex (44 px, verb + hidden name), which opens the device's full-screen detail; no long-press (hidden gesture, SC 2.5.1). (2026-10-10, detail 2026-10-11)
- **Detail of a device** → full-screen native modal `<dialog>` (as the mockup), named by its heading, first focus on the heading, Esc or "Retour" closes, focus back on "Details"; level shown by the outline **and** by the value text; sliders and on/off rows follow the app's patterns; choices (speeds, open/half/close) are buttons, `aria-pressed` for the current one. (2026-10-11)
- **Center of the nest (account)** → a native button whose visible text is its name ("Se connecter · Accès complet", or the user's name + "Se déconnecter"); fires `eria-signin` or `eria-signout`; the app opens its sign-in screen, or confirms in its own AlertDialog then signs out. (2026-10-18)
- **Reading order of the nest** → DOM order = center, then each ring clockwise from the top; cells are positioned absolutely, so the visual layout never reorders the DOM. (2026-10-18)
- **Placing elements (edit mode)** → no drag and drop (SC 2.5.7): each element becomes a « Déplacer {nom} » toggle button (`aria-pressed`), free cells are buttons « Case libre, anneau n » (`aria-disabled` until an element is chosen); choosing an element then another swaps them; Esc cancels; a polite status says what happened and the focus goes back to the moved element. (2026-10-18)
- **Elements Hex can't draw** → shown in their cell as a dashed, non-interactive hexagon with the name and « Non affiché » or « Introuvable ». (2026-10-18)
