# Design principles — Hex theme

Principles every Hex page and widget follows. A new widget, page or aspect is checked
against them before it is drawn. Pattern choices that follow from them go to
[A11Y-DECISIONS.md](A11Y-DECISIONS.md); a change to a principle is Cédric's call.

## Dark cockpit (adopted 2026-11-25)

From Airbus cockpits: in normal flight no light is on, so any light that is on means
something. In Hex, a calm house gives a calm, near-monochrome nest; colour on screen always
means « something is not normal ».

### Rules

1. **Colour is reserved for the abnormal.** Orange `#ff9440` = « look when you can », red = « now ».
   No decorative colour per category: a category is told by its icon and its name, never by
   a hue. One exception, chosen per element: the colour of its active state (« Signaler »
   below), never orange, red or pink, so it can never pass for an anomaly.
2. **Three levels, three behaviours** (the SDK's notice `severity`):
   | Level | `severity` | Behaviour |
   | :--- | :--- | :--- |
   | Information | `info` | Visible only when looked for (notices panel, detail). No colour, no badge, not in the notices bar. |
   | Attention | `warning` | The hexagon lights orange, with its reason. No sound, no notification. |
   | Alert | `alert` | Red: banner, notification on the phones, and switch to the Incident page. |
3. **Every signal carries its reason.** « Fenêtre ouverte », never a bare orange dot. The
   reason is visible text on the hexagon (and in its accessible name), not only a tooltip.
4. **« Normal » is defined per device.** A ceiling light on in the evening is normal; the same
   light on at 3 a.m. in an empty house is not. This is the real design work, and it is not
   the theme's: the server decides the level (notices with their `severity`, contexts such
   as « Absents »); Hex only shows it. Hex never guesses an anomaly from a raw value.
5. **Values stay reachable.** Dark does not mean hidden: one touch shows the temperature,
   the consumption, the position (detail, readings beside the nest).

### « Signaler »: the aspect of each state, set per element (decided 2026-11-25)

Normal is defined per element in its Hex settings (under Icône): each state the widget knows
gets one of four aspects. Built in 0.10.0: one list per state, « Signaler · <state> »
(`signal<State>` options), with « Par défaut », « Neutre », « Actif · <colour> » and
« Attention (orange) », then one « Raison » field; the app's panel shows every field at once.

| Aspect | Look | Set where |
| :--- | :--- | :--- |
| Neutre | plain cell | element settings |
| Actif | light fill + brighter outline, white by default or a colour chosen from a palette; no glow | element settings |
| Attention | orange, with a reason label (pre-filled, editable: « Fenêtre ouverte ») | element settings |
| Alerte | red, banner, phones, Incident page | **server only** (a notice with `severity: alert`), since only the server can notify the phones |

- States per widget: on / off (light, switch); open / between / closed (shutter); above /
  at or below a `threshold` (number, value). Not yet: each value of a choice (its values are
  dynamic, the panel's fields are declared statically) and the camera (a detection is always
  an Attention).
- Defaults (« Par défaut »): the « on » state of a device (on, open, between) is Actif, in
  yellow for a light and white otherwise; every other state Neutre; no Attention until
  someone chooses it, so an unset house stays calm.
- The look follows the aspect, the room page's image layers follow the device: a light on
  but set Neutre still shows its layer.
- Actif colours: a short palette, not a free picker, every swatch ≥ 3:1 against surface and
  backdrop, none in the orange–red–pink range; the fill is the same light mix as today's lit
  cell, so text contrasts hold. Swatches (Cédric, 2026-11-25): Blanc `#e8eef2` (default),
  Jaune `#f5d04c` (lights), Bleu `#5aa9ff`, Violet `#c49bff`, Vert `#a3e05a`, Cyan `#3fd9d0`.
- Orange (attention, hue 26°) sits about 20° from both the yellow swatch (47°) and the red
  of alerts (6°), and is always doubled by the « ! » badge and the reason in words; the former
  amber `--eria-lit` (#f5be4f, 40°) is too close to the yellow and is no longer a signal.
- Context (time, presence, duration: « on at 3 a.m. », « alarm off while everyone is away »,
  « open for 2 h ») stays on the server. When the element's setting and a server notice
  disagree, the stronger level wins.

### ERIA's two reservations

- **A wanted, active state is marked, discreetly and neutrally.** A light that is on, a
  shutter that is open, a chosen value: a light neutral fill (and the state in words),
  clearly apart from the alert colours. Otherwise nobody knows what is on.
- **A fully dark screen can look broken.** One sign of life is enough: « Tout va bien » at
  the centre, or the time of the last update.

### Consequences (applied in 0.10.0)

- The category colours are gone: the « Couleur (catégorie) » option is replaced by
  « Signaler » (A11Y-DECISIONS, 2026-11-25).
- Navigation (links, groups, account, the nest's rings) uses the same neutral as the cells,
  no colour of its own (Cédric, 2026-11-25).
- Every hue on screen gets a role: neutral (structure, navigation), the active state
  (white or the element's chosen colour), focus (blue, functional, kept), orange (attention),
  red (alert, failed command). Nothing else.
- Contrast floors are unchanged: orange and red marks ≥ 3:1, their texts ≥ 4.5:1 on surface
  and on the lightest point of the backdrop (REPORT.md); colour is always doubled by words
  and an icon (WCAG 1.4.1).
- Motion follows the same rule: no ambient glow for a normal state; a slow breath (≤ 5 s
  loops, `--eria-hex-loops`) only for an alert.
- Still to do: the Alert level (banner, phones, Incident page) and the sign of life at the
  centre (« Tout va bien »), with the notices of the server; the notices bar still shows
  informations.

## Shape

- **Rounded corners** (Cédric, 2026-11-25): every hexagon's corners are rounded by 8 % of a
  cell's width (`HEX_RADIUS` in geometry.ts): the SVG outline is `HEX_PATH`, the hit areas and
  images are clipped by `HEX_SHAPE` (CSS `shape()`), with the sharp `HEX_CLIP` as fallback
  where `shape()` is unknown; the sign-in page does the same in `login.css`.

## Columns beside the nest (mockup 2026-12-22)

Rectangular widgets (format `rect`), left and right of the nest, for what is read rather than commanded: clock, reading, small chart, consumption, water of the day, wind, camera. Neutral like the rest at rest. Without a frame by default, set per widget (« Cadre »: surface and thin outline). Touching one opens its detail, or a page (« Au toucher »). A column is limited by its height, not by a number of widgets.

## Control hexagon (board 2026-11-25; built)

Built in steps: 1. display (HexDevice `gauge()`: light, switch, shutter — fill, set point line
and outline, « 30 → 70 % », sending, « Sans réponse » / « Refusé », offline dotted) — done;
2. « Options » and the radial menu (HexDevice `radial()`, « Détails » at ll) — done; 3. drag after a hold
(HexDevice `setLevel()`, arrows by 10 %) — done; 4. guarded action (HexDevice `guard()`, the element's
`confirm`, now offered on theme pages too) — done. Not yet: the terminal option that always asks
in a dialog, a Hex widget for garage doors, the mode label (no source yet). The set point comes
from eria-ui-server (`setpoints` in the SDK), the sending state from the widget (`sending`).

Mockup: Storybook « Hex › Maquettes › Hexagone de contrôle » (`src/control-mockup.ts`, not
shipped). Three pieces of information on a variable hexagon: the **outline** is the set point
(what was asked), the **fill** is the real state (what the device does), a **dashed level line**
shows the set point until the real state reaches it; text « 70 % » at rest, « 30 → 70 % » on
the way. Variants: toggle, bounded number (fill), guarded action.

Decided with Cédric, point by point, against the rules above:

1. **Colour only while a command is on its way.** Sent, received, transition: coloured outline
   (the element's Actif colour). At rest (effective) the outline is neutral again; the fill
   alone tells the level, so a calm house stays near monochrome.
2. **The fill always tells the real level.** « Signaler » only picks its tint: Actif = the
   element's colour, Neutre = a light grey; off = no fill.
3. **Dashes.** Sent = a coloured dash that marches along the outline (still without motion);
   unavailable = still, light dots, as an offline camera. The dashes keep meaning « not there
   (yet) ».
4. **Radial menu (six neighbours, fixed places).** Opened by a visible « Options » button
   astride the bottom vertex (where « Détails » is); long press, right click and the Menu key
   (Shift+F10) are shortcuts. « Détails » (the full-screen detail) becomes one of the six
   options, always at the same place. Replaces the 2026-10-10 « no long press » decision
   (A11Y-DECISIONS, to update when built).
5. **Drag after a short hold.** A finger that moves at once scrolls the nest; holding ~250 ms
   (the hexagon grows a little) then dragging sets the value. Single-pointer equivalents: the
   radial menu's steps and the detail's slider; keyboard: arrows.
6. **Failure by cause.** « Sans réponse » (no answer): a touch sends the same set point again;
   « Refusé » (rights): a touch does nothing, the hexagon says « Droits requis ». The toast
   stays for the full message.
7. **Guarded action.** Finger and mouse: hold 1.2 s (a progress ring on the outline), releasing
   early sends nothing, then « Envoi dans 5 s · Annuler ». Keyboard and screen readers: the
   usual confirmation dialog, then the same 5 s. A terminal option will force the dialog
   (motor needs). Replaces « Confirmer avant d'agir » for these actions.
8. **Data.**
   - Set point: kept by **eria-ui-server**, which relays every command of the apps: the last
     set point of a property is pushed to every terminal until the real state reaches it (or a
     delay). A command from an automation or a wall switch has none: the real state only.
   - Mode label (Manuel / Auto / IA, « IA jusqu'à 22 h »): drawn by the hexagon but hidden
     until a service says who controls the device and until when (automations, the future IA).

## Pages chosen by the context (board 2026-11-26, not built yet)

Mockup: Storybook « Hex › Maquettes › Pages par contexte » (`src/context-mockup.ts`, not shipped).
The home page of a terminal profile reconfigures itself with the situation and the person there,
on one grid (the nest); the context changes what the cells hold, never the grid. Most of it is the
app's and the server's (rules, zones, placement), Hex draws it.

Decided with Cédric, point by point:

1. **Priority.** Incident (the server's alert, immediate, never overridden) > the house's explicit
   contexts (Absence, Nuit, Invités…, from manager-contexts), **ordered by an adjustable priority**,
   and **combinations** of contexts active together (« Absence + Nuit ») which win over each one
   alone > time (Matin, Soirée) > the default page. A person's role is not a page: a guest gets
   the padlocks of their rights on any page. Presence chooses the personal layer, not the page.
2. **Zones and automatic placement.** The page defines zones of cells: *fixed* (always shown),
   *context* (their content changes), *personal* (the layer). Each context (or combination) lists
   the elements to show. The first time an element is shown it takes the first free cell of its
   zone from the centre; that cell is **remembered in the page** (the same on every terminal of
   the profile) and taken again in every context where the element comes back. The editor's
   « Déplacer » pins an element to a cell. A zone with more elements than cells **grows** onto
   neighbouring cells up to a limit, then a « +n » hexagon **opens a new nest** with the rest
   (no petals).
3. **No sorting by usage.** Lists and pins decide everything; the personal zone shows the
   person's favourites in their own order.
4. **Identification and visibility.** Each way of knowing who is there declares a **trust level**,
   so others can be added later (phone nearby, voice) without changing the rest. Built: the
   session on one's phone (sure), **avatar + PIN** on a shared terminal (sure), **avatar touched**
   (likely). Three trust levels, three visibilities: sure → public + foyer + privé; likely →
   public + foyer; weak → public. A shared screen closes the layer by itself (20 s), even when
   sure. Each kind of personal element has a default level and a minimum the person may raise
   but never lower: shortcut, scene: public (min public); one's room: foyer (min public); message
   counter: foyer (min foyer); message contents: privé (min privé); agenda detail: privé (min foyer).
5. **Switching.** A new context must hold 2 min before it is shown (an incident at once); the
   switch then waits for the screen at rest (no touch for a few seconds) and is visible. One
   button, « Ignorer le contexte pendant x minutes », sets aside every house context and goes back
   to the base page (an incident still takes over).
6. **Absence and the fixed terminals inside:** by the rights — the « Absents » state in eria-auth
   withdraws their commands (not only the display) and the screen sleeps « Maison en absence ».
   **Nuit** is a context like the others (few elements); the centre follows the same rule in every
   context (the logo today; the « Tout va bien » sign of life, when it comes, everywhere).
