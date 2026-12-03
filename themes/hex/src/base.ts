import { css, html, nothing, svg, unsafeCSS, type PropertyValues, type TemplateResult, motion } from '/_sdk/eria-widgets.js';
import { EriaWidget } from '/_sdk/eria-widgets.js';
import { HEX_CLIP, HEX_PATH, HEX_SHAPE, HEX_VIEWBOX, axialToPixel, type Cell } from './geometry';
import { GAP, flowerPlace, petalStyles, type FlowerPlace } from './petals';
import { m, t } from './i18n';
import { detailStyles } from './detail';
import './icon';

/** Device categories; each one has its color token `--eria-cat-<category>`. */
/** Thing handle given to the widgets (from the SDK's EriaWidget). */
export type ThingHandle = NonNullable<EriaWidget['thing']>;

export const CATEGORIES = ['light', 'heat', 'air', 'open', 'secu', 'energy', 'mood'] as const;
export type HexCategory = (typeof CATEGORIES)[number];

const HEX_H = 115.47; // height of HEX_VIEWBOX

/*
 * The break of the outline in the middle of the right flank, where « ⋮ » sits, alone or with the
 * other notches (padlock top left, « ! » top right). Same units as below (1 viewBox unit = 1cqi,
 * perimeter 330.4): the right flank's middle is at 75.25, the break 63.98 to 86.52.
 * `when`: the state that shows it (hover, focus); never while a command dashes the outline.
 */
function menuNotch(when: string): string {
	const cell = `.menuable${when}:not(.sending, .moving, .offline)`;
	return `
	${cell} > .frame path { stroke-dasharray: 63.98cqi 22.54cqi 243.88cqi; }
	:host([failed]) ${cell} > .frame path, ${cell}.warn > .frame path { stroke-dasharray: 8.91cqi 22.54cqi 32.53cqi 22.54cqi 243.88cqi; }
	${cell}.ro > .frame path { stroke-dasharray: 63.98cqi 22.54cqi 197.83cqi 22.54cqi 23.51cqi; }
	:host([failed]) ${cell}.ro > .frame path, ${cell}.ro.warn > .frame path {
		stroke-dasharray: 8.91cqi 22.54cqi 32.53cqi 22.54cqi 197.83cqi 22.54cqi 23.51cqi;
	}`;
}

/** The six neighbours of the radial menu; an option is always at the same one (DESIGN.md, point 4):
 * ur = all the way (on, open, 100 %), l = off / closed, lr = a step (30 %, half way),
 * r = stop, ll = Détails, ul = free. */
export type RadialPlace = 'ul' | 'ur' | 'r' | 'lr' | 'll' | 'l';
const RADIAL_CELLS: Record<RadialPlace, Cell> = { ul: [0, -1], ur: [1, -1], r: [1, 0], lr: [0, 1], ll: [-1, 1], l: [-1, 0] };
/** DOM (and focus) order: clockwise from the top left, as the nest's rings. */
const RADIAL_ORDER: RadialPlace[] = ['ul', 'ur', 'r', 'lr', 'll', 'l'];
const LONG_PRESS = 500; // ms
const GRAB = 250; // ms held before a vertical drag sets the level; moving sooner scrolls (point 5)
const DRAG = 8; // px of movement that make a press a drag (or, before the grab, a scroll)
const KEY_STEP = 10; // % per arrow key
const ARM = 1200; // ms to hold a guarded action (point 7)
const UNDO = 5; // s to cancel a guarded action once armed or confirmed

export interface RadialItem {
	at: RadialPlace;
	label: string;
	icon: string;
	run: () => void;
	disabled?: boolean;
}

/** The level a device shows (control hexagon, DESIGN.md): its real state and, while a command is
 * on its way, its set point, both 0–100; `percent`: say them as « 30 → 70 % ». */
export interface Gauge {
	real: number;
	target?: number;
	percent: boolean;
}

/**
 * Outline of a cell, drawn behind the control (the control is clipped to the same shape).
 * With a gauge: the fill rises to the real level, a dashed line marks the set point until the
 * real state reaches it, and the outline is drawn again on top (`edge`).
 */
export const hexFrame = (gauge?: Gauge) =>
	html`<svg class="frame" viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">
		${svg`<path d=${HEX_PATH} />`}
		${gauge
			? svg`<defs><clipPath id="hex-in"><path d=${HEX_PATH} /></clipPath></defs>
				<g clip-path="url(#hex-in)">
					<rect class="gauge" x="0" width="100" y=${HEX_H * (1 - gauge.real / 100)} height=${(HEX_H * gauge.real) / 100} />
					${gauge.target !== undefined ? svg`<line class="setpoint" x1="0" x2="100" y1=${HEX_H * (1 - gauge.target / 100)} y2=${HEX_H * (1 - gauge.target / 100)} />` : nothing}
				</g>
				<path class="edge" d=${HEX_PATH} />`
			: nothing}
	</svg>`;

/**
 * Shared look of every hexagon. Structure: `.cell` > `svg.frame` + `.hit`.
 * The glow is on the frame, outside the clipped control, so it is not cut off;
 * the focus ring is drawn on the outline itself.
 */
export const hexStyles = css`
	:host {
		--cat: var(--eria-lit, currentColor);
		display: inline-block;
		vertical-align: top;
		inline-size: var(--eria-hex-size, 8.5rem);
		aspect-ratio: 100 / 115.47;
		container-type: inline-size;
		color: var(--eria-ink, CanvasText);
		font-family: var(--eria-font, inherit);
	}
	.cell {
		position: relative;
		inline-size: 100%;
		block-size: 100%;
	}
	.frame {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		overflow: visible;
		pointer-events: none;
	}
	.frame path {
		fill: var(--eria-hex-surface, Canvas);
		stroke: var(--eria-hex-edge, GrayText);
		stroke-width: 1.5px;
		stroke-linejoin: round;
		vector-effect: non-scaling-stroke;
	}
	.hit {
		appearance: none;
		position: absolute;
		inset: 0;
		box-sizing: border-box;
		margin: 0;
		padding: 0 15%;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: center;
		text-decoration: none;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.15rem;
		clip-path: ${unsafeCSS(HEX_CLIP)};
		clip-path: ${unsafeCSS(HEX_SHAPE)};
		cursor: pointer;
		/* Replaced by the outline of the frame, below; transparent, so forced-colors mode shows it. */
		outline: 2px solid transparent;
		-webkit-tap-highlight-color: transparent;
	}
	.hit:disabled {
		cursor: default;
	}
	.cell:has(.hit:enabled:hover):not(.lit) .frame path,
	.cell:has(a.hit:hover) .frame path {
		fill: var(--eria-hex-surface-hover, Canvas);
	}
	.glyph {
		font-size: clamp(0.9rem, 13cqi, 1.6rem);
		color: var(--eria-muted, GrayText);
	}
	/* Names are never truncated (SC 1.4.10, 1.4.12): they wrap. */
	.label {
		font-size: clamp(0.8rem, 11cqi, 1.1rem);
		font-weight: 600;
		line-height: 1.15;
		overflow-wrap: anywhere;
		hyphens: auto;
	}
	.state {
		font-size: clamp(0.7rem, 9cqi, 0.95rem);
		color: var(--eria-muted, GrayText);
	}

	/*
	 * Lit = the state's aspect is Actif or Attention (« Signaler », DESIGN.md): its colour (--cat,
	 * set on the cell) on the icon and a light tint of the fill; text keeps the ink color. At rest
	 * the outline stays neutral (control hexagon, point 1); Attention keeps its orange outline.
	 */
	.lit .frame {
		filter: var(--eria-hex-glow, none);
	}
	.lit .frame path {
		fill: color-mix(in oklab, var(--cat) 16%, var(--eria-hex-surface, Canvas));
	}
	.warn .frame path {
		stroke: var(--cat);
		stroke-width: 3px;
	}
	.lit .glyph {
		color: var(--cat);
	}
	/*
	 * Gauge (control hexagon, DESIGN.md): the cell stays plain and the fill rises to the real
	 * level, tinted by the aspect (Actif: its colour; Neutre: a light grey, point 2).
	 */
	.gauged .frame path,
	.gauged.lit .frame path {
		fill: var(--eria-hex-surface, Canvas);
	}
	.frame .gauge {
		fill: color-mix(in oklab, var(--eria-ink, CanvasText) 16%, var(--eria-hex-surface, Canvas));
	}
	/* 16 %, as a lit cell: the secondary text keeps ≥ 4.5:1 on it (REPORT.md, 0.10.0). */
	.lit .frame .gauge {
		fill: color-mix(in oklab, var(--cat) 16%, var(--eria-hex-surface, Canvas));
	}
	.frame .setpoint {
		stroke: var(--cat);
		stroke-width: 1.5px;
		stroke-dasharray: 4 3;
		vector-effect: non-scaling-stroke;
	}
	.frame path.edge.edge {
		fill: none;
	}
	/* A command on its way: sent = a coloured dash that marches (still without motion, point 3);
	   received, until the real state reaches the set point = a plain coloured outline (point 1). */
	.sending .frame path {
		stroke: var(--cat);
		stroke-width: 3px;
		stroke-dasharray: 6 5;
	}
	.moving .frame path {
		stroke: var(--cat);
		stroke-width: 3px;
	}
	/* Offline: still visible, dimmed, a still light dotted outline (as an offline camera). */
	.offline {
		opacity: 0.55;
	}
	.offline .frame path {
		stroke: var(--eria-hex-edge-ro, GrayText);
		stroke-dasharray: 3 4;
	}
	/* Guarded action (point 7): the hold fills an orange ring along the outline. */
	.ring path {
		fill: none;
		stroke: var(--eria-warn, Mark);
		stroke-width: 5px;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}
	/* Its delay: « Envoi dans 5 s · Annuler », under the cell. */
	.undo {
		position: fixed;
		inset: auto;
		margin: 0;
		border: 0;
		color: var(--eria-ink, CanvasText);
		translate: -50% 0;
		display: none;
		align-items: center;
		gap: 0.5rem;
		padding: 0.3rem 0.35rem 0.3rem 0.9rem;
		border-radius: 999px;
		background: var(--eria-hex-toast, Canvas);
		-webkit-backdrop-filter: var(--eria-hex-glass, none);
		backdrop-filter: var(--eria-hex-glass, none);
		white-space: nowrap;
		font-size: 0.95rem;
	}
	.undo:popover-open {
		display: flex;
	}
	.undo button,
	.guard button {
		min-block-size: 2.75rem;
		padding: 0 1rem;
		border: 1.5px solid var(--eria-ink, CanvasText);
		border-radius: 999px;
		background: none;
		color: var(--eria-ink, CanvasText);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.guard {
		border: 1px solid var(--eria-hex-edge, GrayText);
		border-radius: 1rem;
		padding: 1.25rem;
		background: var(--eria-hex-surface, Canvas);
		color: var(--eria-ink, CanvasText);
		font-family: var(--eria-font, inherit);
	}
	.guard::backdrop {
		background: color-mix(in oklab, var(--eria-bg, Canvas) 55%, transparent);
	}
	.guard h2 {
		margin: 0 0 1rem;
		font-size: 1.15rem;
	}
	.guard .actions {
		display: flex;
		gap: 0.5rem;
		justify-content: end;
	}
	.guard .primary {
		background: var(--eria-ink, CanvasText);
		color: var(--eria-hex-surface, Canvas);
	}
	.undo button:focus-visible,
	.guard button:focus-visible {
		outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
		outline-offset: 2px;
	}
	/* Grabbed for a drag (control hexagon, point 5): the cell grows a little. */
	:host([grabbed]) .cell,
	:host([grabbed]) .cell:has(.hit:enabled:active) {
		scale: 1.06;
	}
	.hint {
		font-size: clamp(0.65rem, 8cqi, 0.85rem);
		color: var(--eria-muted, GrayText);
	}

	/* Read-only (guest): disabled without dimming, marked by a padlock and a darker cell. */
	.ro .frame path {
		fill: var(--eria-hex-surface-ro, Canvas);
		stroke: var(--eria-hex-edge-ro, GrayText);
	}
	.ro.lit .frame path {
		fill: color-mix(in oklab, var(--cat) 12%, var(--eria-hex-surface-ro, Canvas));
		stroke: var(--cat);
	}

	/* Failed command (until its message is closed): red outline with a red halo, a « ! » badge, the state says it. */
	:host([failed]) :is([part~='cell'], .center .cell) > .frame {
		filter: var(--eria-hex-fail-glow, none);
	}
	:host([failed]) :is([part~='cell'], .center .cell) > .frame path {
		fill: color-mix(in oklab, var(--eria-danger, Mark) 8%, var(--eria-hex-surface, Canvas));
		stroke: var(--eria-danger, Mark);
		stroke-width: 3px;
	}
	:host([failed]) [part~='cell'] .state {
		color: var(--eria-danger, Mark);
	}
	/* Attention (« Signaler »): orange (--cat), a « ! » in the top-right notch, the reason as its state. */
	.warn .state {
		color: var(--eria-ink, CanvasText);
	}
	.badge.warn {
		color: var(--eria-warn, Mark);
	}
	/*
	 * Signs in a notch of the outline (board « Badges Hex », A): the outline
	 * breaks in the middle of a top flank and the sign sits in the break, so
	 * nothing reaches the next cell. Padlock top left (read only), « ! » top
	 * right (failed). The outline (HEX_PATH, corners rounded by HEX_RADIUS 8)
	 * starts just after the top vertex's curve, clockwise; its stroke doesn't
	 * scale, so the dashes are in the cell's width (1 viewBox unit = 1cqi):
	 * straight part of a flank 40.36, corner curve 14.6, perimeter 330.4; the
	 * break is a flank's middle 40 % (22.54): 8.91 to 31.45 on the first flank,
	 * 284.35 to 306.89 on the last one.
	 */
	.ro > .frame path {
		stroke-dasharray: 284.35cqi 22.54cqi 23.51cqi;
	}
	:host([failed]) [part~='cell'] > .frame path,
	.warn > .frame path {
		stroke-dasharray: 8.91cqi 22.54cqi 298.95cqi;
	}
	:host([failed]) .ro > .frame path,
	.ro.warn > .frame path {
		stroke-dasharray: 8.91cqi 22.54cqi 252.9cqi 22.54cqi 23.51cqi;
	}
	.badge {
		position: absolute;
		inset-block-start: 13.25%;
		inset-inline-start: 74.4%;
		translate: -50% -50%;
		inline-size: 15%;
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		color: var(--eria-danger, Mark);
		font-weight: 700;
		font-size: 15cqi;
		line-height: 1;
		pointer-events: none;
	}
	.badge.lock {
		inset-inline-start: 25.6%;
		color: var(--eria-hex-edge-ro, GrayText);
	}
	.badge.lock hex-icon {
		inline-size: 100%;
		block-size: 100%;
	}

	/*
	 * « ⋮ » (Options, the radial menu) in a notch of the right flank, as the padlock and the « ! »
	 * in the top flanks: the outline breaks in the flank's middle and the dots sit in the break,
	 * away from the text (Cédric, 2026-11-25). Shown on hover and while the cell has the focus;
	 * always where there is no hover (touch screens), where it is the visible way to the menu
	 * beside the long press. The button is a transparent 24 × 44 px target centred on the flank.
	 */
	.handle {
		appearance: none;
		position: absolute;
		inset-block-start: 50%;
		inset-inline-start: 98.8%;
		translate: -50% -50%;
		box-sizing: border-box;
		inline-size: 1.5rem;
		block-size: 2.75rem;
		margin: 0;
		padding: 0;
		border: 1.5px solid transparent;
		border-radius: 999px;
		background: none;
		color: var(--eria-ink, CanvasText);
		font: inherit;
		font-size: 1.1rem;
		font-weight: 700;
		line-height: 1;
		cursor: pointer;
		opacity: 0;
	}
	.cell:hover .handle,
	.cell:focus-within .handle {
		opacity: 1;
	}
	@media (hover: none) {
		.handle {
			opacity: 1;
		}
	}
	/* Hovered itself: its border and a surface, so the dots read as a button. */
	.handle:hover {
		border-color: var(--eria-hex-edge, GrayText);
		background: var(--eria-hex-surface-hover, Canvas);
	}
	.handle:focus-visible {
		outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
		outline-offset: 0;
	}
	${unsafeCSS(menuNotch(':is(:hover, :focus-within)'))}
	@media (hover: none) {
		${unsafeCSS(menuNotch(''))}
	}
	.vh {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.cell:has(.hit:focus-visible) .frame path {
		stroke: var(--eria-focus, Highlight);
		stroke-width: calc(var(--eria-focus-width, 3px) * 1.5);
	}

	/*
	 * Motion (A11Y-DECISIONS, Motion): all of it only when motion is welcome.
	 * Entrance: 850 ms, staggered by 60 ms × --eria-hex-index (set by the nest).
	 * Lit: the glow breathes once (3.8 s). Press: the cell sinks. Deny shake: see HexDevice.
	 */
	@media (prefers-reduced-motion: no-preference) {
		.cell {
			animation: eria-hex-in calc(850ms * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc(var(--eria-hex-index, 0) * 60ms * var(--eria-motion-time, 1));
			transition: scale calc(120ms * var(--eria-motion-time, 1)) ease;
		}
		.cell:has(.hit:enabled:active) {
			scale: 0.95;
		}
		.frame {
			transition: filter calc(0.3s * var(--eria-motion-time, 1)) ease;
		}
		.frame path {
			transition:
				fill calc(0.3s * var(--eria-motion-time, 1)) ease,
				stroke calc(0.3s * var(--eria-motion-time, 1)) ease,
				stroke-width calc(0.3s * var(--eria-motion-time, 1)) ease;
		}
		/* One breath (3.8 s) after switching on: under the 5 s of SC 2.2.2, which would
		   otherwise require a pause control. Every looping animation of the family plays
		   --eria-hex-loops times (1 by default, each one ≤ 5 s); "infinite" keeps them going. */
		.sending .frame path {
			animation: eria-hex-march calc(0.8s * var(--eria-motion-time, 1)) linear infinite;
			animation-play-state: var(--eria-motion-ambient, running);
		}
		.frame .gauge,
		.frame .setpoint {
			transition:
				y calc(0.6s * var(--eria-motion-time, 1)) ease-out,
				height calc(0.6s * var(--eria-motion-time, 1)) ease-out,
				y1 calc(0.6s * var(--eria-motion-time, 1)) ease-out,
				y2 calc(0.6s * var(--eria-motion-time, 1)) ease-out;
		}
		.breathe.lit .frame {
			animation: eria-hex-breathe calc(3.8s * var(--eria-motion-time, 1)) ease-in-out var(--eria-hex-loops, 1);
			animation-play-state: var(--eria-motion-ambient, running);
		}
	}
	@keyframes eria-hex-in {
		from {
			opacity: 0;
			scale: 0.6;
			rotate: -30deg;
		}
		to {
			opacity: 1;
			scale: 1;
			rotate: 0deg;
		}
	}
	@keyframes eria-hex-march {
		to {
			stroke-dashoffset: -11;
		}
	}
	@keyframes eria-hex-breathe {
		0%,
		100% {
			filter: var(--eria-hex-glow, none);
		}
		50% {
			filter: var(--eria-hex-glow-strong, none);
		}
	}
	@media (forced-colors: active) {
		.frame path,
		.ro .frame path {
			fill: Canvas;
			stroke: CanvasText;
		}
		.lit .frame path {
			fill: Highlight;
			stroke: CanvasText;
		}
		.lit .hit,
		.lit .state,
		.lit .glyph {
			color: HighlightText;
		}
		.cell:has(.hit:focus-visible) .frame path {
			stroke: Highlight;
		}
	}
`;

/**
 * « Signaler » (DESIGN.md, dark cockpit): the states a widget knows. Each one has an element
 * option `signal<State>` (signalOn, signalOpen…) that sets its aspect.
 */
export type SignalState = 'on' | 'off' | 'open' | 'mid' | 'closed' | 'above' | 'below';
/** States that are Actif when their option is left to its default; the others are Neutre. */
const ACTIVE_BY_DEFAULT: ReadonlySet<SignalState> = new Set(['on', 'open', 'mid']);
/** Aspect of a cell: its kind and, when lit, its colour (empty: the device's default, --cat on the host). */
export interface Aspect {
	kind: 'neutral' | 'active' | 'attention';
	colour: string;
}

/**
 * Base of the hexagons that drive a device: one subclass per device type
 * (switch, dimmer, shutter…). It adds a category (color) and an icon to
 * EriaWidget, which follows the Thing and sends the actions.
 */
export class HexDevice extends EriaWidget {
	static properties = {
		...EriaWidget.properties,
		category: { reflect: true },
		icon: {},
		details: { type: Boolean },
		options: { attribute: false },
		failed: { reflect: true },
		can: { attribute: false },
		menu: { state: true },
		grabbed: { type: Boolean, reflect: true },
		dragValue: { state: true },
		armed: { state: true },
		undo: { state: true }
	};

	static styles = [hexStyles, detailStyles, petalStyles];

	declare category: HexCategory;
	/** Icon name (`icons/<icon>.svg`). */
	declare icon: string;
	/** Shows the "Details" button, which opens the device's full-screen detail. */
	declare details: boolean;
	/**
	 * Element options given by the app (theme.json): a chosen icon wins over the device's;
	 * `signal<State>` ('' default, 'neutral', an Actif swatch, 'attention'), `reason` and
	 * `threshold` are « Signaler ».
	 */
	declare options: ({ category?: string; icon?: string; reason?: string; threshold?: string } & Record<string, unknown>) | undefined;
	/** Last command failed: « refused » (the Thing said no to this profile), « noAnswer » (timed
	 * out, unreachable: a touch sends it again) or « failed »; set on `eria-error`, cleared by
	 * hex-toasts when its message is closed, or by a retry. */
	declare failed: 'refused' | 'noAnswer' | 'failed' | undefined;
	/** The person's rights on the Thing (from the app); absent: unknown, everything shown. */
	declare can: { read?: string[]; write?: string[]; invoke?: string[] } | undefined;
	/** The radial menu is open. */
	declare menu: boolean;
	/** Held long enough: a vertical drag now sets the level (the cell grows a little). */
	declare grabbed: boolean;
	/** The level being dragged to, shown as the set point until released. */
	declare dragValue: number | undefined;
	#grab?: number; // grab timer
	#startY = 0;
	/** Guarded action (`confirm`): how far the hold is (0–1), and the seconds left to cancel it. */
	declare armed: number;
	declare undo: number;
	#arming?: number; // animation frame that draws the ring
	#armTimer?: number; // the end of the hold
	#armedFire = false; // the hold is complete: the next act() is the command to queue
	#viaPointer = false; // the click comes from a press on the cell (the hold decides), not a key
	#queued?: () => Promise<unknown>;
	#undoTimer?: number;
	#asked?: () => Promise<unknown>; // waiting in the confirmation dialog
	#place?: FlowerPlace;
	#press?: number; // long-press timer
	#pressed = false; // a long press opened the menu: the click that follows is not a toggle

	constructor() {
		super();
		this.category = 'light';
		this.icon = '';
		this.details = false;
		this.variant = 'tile';
		this.menu = false;
		this.grabbed = false;
		this.armed = 0;
		this.undo = 0;
		// Once grabbed, the finger drags the level, not the page (a passive pan would scroll it).
		this.addEventListener('touchmove', (e) => this.grabbed && e.preventDefault(), { passive: false });
		// A refused or failed command shakes and marks the cell (hex-toasts shows the message).
		this.addEventListener('eria-error', (e) => {
			const type = (e as CustomEvent<{ type?: string }>).detail?.type;
			this.failed = type === 'refused' ? 'refused' : type === 'timeout' || type === 'offline' ? 'noAnswer' : 'failed';
			this.deny();
		});
	}

	/** Last action sent, to send it again after « Sans réponse ». */
	#last?: { action: string; input?: unknown };

	/**
	 * After « Sans réponse », a touch sends the same command again (point 6); after « Refusé »,
	 * retrying would not help: nothing is sent, the cell says « Droits requis ».
	 */
	protected act(action: string, input?: unknown) {
		if (this.failed === 'refused') {
			this.deny();
			return undefined;
		}
		if (this.failed === 'noAnswer' && this.#last) ({ action, input } = this.#last);
		this.failed = undefined;
		this.#last = { action, input };
		if (!this.confirm) return super.act(action, input);
		this.guard(() => this.thing!.invoke(action, input));
		return undefined;
	}

	/**
	 * Runs a command, guarded when the element asks for a confirmation (DESIGN.md, point 7): held
	 * to the end → the delay; a press released early sends nothing; a key or the radial menu →
	 * the confirmation dialog, then the same delay. Widgets send their writes through it too.
	 */
	protected guard(command: () => Promise<unknown>) {
		if (!this.confirm) return void this.run(command);
		if (this.#armedFire) {
			this.#armedFire = false;
			this.#queue(command);
		} else if (!this.#viaPointer) {
			this.#asked = command;
			this.dialog('guard')?.showModal();
		}
	}

	/** « Envoi dans 5 s · Annuler », then the command. */
	#queue(command: () => Promise<unknown>) {
		this.#cancelQueued();
		this.#queued = command;
		this.undo = UNDO;
		this.#undoTimer = window.setInterval(() => {
			this.undo -= 1;
			if (this.undo > 0) return;
			const queued = this.#queued!;
			this.#cancelQueued();
			this.run(queued);
		}, 1000);
	}

	#cancelQueued() {
		clearInterval(this.#undoTimer);
		this.#queued = undefined;
		this.undo = 0;
	}

	/** The hold of a guarded action: a timer ends it after ARM ms (the frames only draw the
	 * ring, they may be slowed down), then the widget's own command. */
	#startArming() {
		const start = performance.now();
		const draw = () => {
			this.armed = Math.max(0.02, Math.min(1, (performance.now() - start) / ARM));
			this.#arming = requestAnimationFrame(draw);
		};
		draw();
		this.#armTimer = window.setTimeout(() => {
			this.#stopArming();
			this.#armedFire = true;
			this.renderRoot.querySelector<HTMLElement>('.cell > .hit')?.click();
			this.#armedFire = false;
			this.#pressed = true; // the click of the release that follows is not a second command
		}, ARM);
	}

	#stopArming() {
		if (this.#arming !== undefined) cancelAnimationFrame(this.#arming);
		clearTimeout(this.#armTimer);
		this.#arming = this.#armTimer = undefined;
		this.armed = 0;
	}

	/** Sets the level (0–100) dragged to or stepped with the arrows; widgets with a level send it. */
	protected setLevel(_value: number): void {}

	/** A percent level the person may set by dragging or with the arrows. */
	#draggable(): boolean {
		return !!this.gauge()?.percent && !this.locked && !this.failed;
	}

	#levelAt(y: number): number {
		const box = this.renderRoot.querySelector('.cell')!.getBoundingClientRect();
		return Math.max(0, Math.min(100, Math.round((100 * (box.bottom - y)) / box.height)));
	}

	#release() {
		clearTimeout(this.#press);
		clearTimeout(this.#grab);
		this.#press = this.#grab = undefined;
		this.grabbed = false;
	}

	/** Options of the radial menu, each at its fixed place; « Détails » is added at ll. */
	protected radial(): RadialItem[] {
		return [];
	}

	/** A read-only property element (the app gives its `schema`) is a pure state: no command. */
	protected get locked() {
		return super.locked || this.schema?.readOnly === true;
	}

	#items(): RadialItem[] {
		const items = this.schema?.readOnly === true ? [] : this.radial();
		if (this.details) items.push({ at: 'll', label: m.details(), icon: 'information-outline', run: () => this.dialog('detail')?.showModal() });
		return items;
	}

	#openMenu = () => {
		if (!this.#items().length) return;
		this.#place = flowerPlace(this.renderRoot.querySelector('.cell')!.getBoundingClientRect(), 6);
		this.menu = true;
	};

	#foldMenu = () => this.dialog('radial')?.close();

	/* Long press (touch), right click, the Menu key or Shift+F10 open the menu: shortcuts of the
	   visible « ⋮ » button (DESIGN.md, point 4). */
	#gestures = {
		down: (e: PointerEvent) => {
			if (e.button !== 0 || !(e.target as Element).closest('.hit')) return;
			this.#release();
			this.#startY = e.clientY;
			if (this.confirm && !this.locked) {
				// Guarded: the hold arms it; no grab, no long press (« ⋮ » opens the menu).
				this.#viaPointer = true;
				this.#startArming();
				return;
			}
			if (this.#draggable()) this.#grab = window.setTimeout(() => (this.grabbed = true), GRAB);
			this.#press = window.setTimeout(() => {
				if (this.dragValue !== undefined) return;
				this.#release();
				this.#pressed = true;
				this.#openMenu();
			}, LONG_PRESS);
		},
		move: (e: PointerEvent) => {
			if (this.#press === undefined && this.dragValue === undefined) return;
			const moved = Math.abs(e.clientY - this.#startY) >= DRAG;
			if (!this.grabbed) {
				if (moved) this.#release(); // moved before the hold: a scroll, not a command
				return;
			}
			if (!moved && this.dragValue === undefined) return;
			clearTimeout(this.#press);
			(e.currentTarget as Element).setPointerCapture?.(e.pointerId);
			this.dragValue = this.#levelAt(e.clientY);
		},
		up: () => {
			this.#stopArming();
			setTimeout(() => (this.#viaPointer = false)); // after the click this release fires
			const value = this.dragValue;
			this.#release();
			if (value === undefined) return;
			this.dragValue = undefined;
			this.#pressed = true; // the click that follows the drag is not a toggle
			this.setLevel(value);
		},
		cancel: () => {
			this.#stopArming();
			this.#viaPointer = false;
			this.#release();
			this.dragValue = undefined;
		},
		click: {
			capture: true,
			handleEvent: (e: Event) => {
				if (!this.#pressed) return;
				this.#pressed = false;
				e.stopPropagation();
				e.preventDefault();
			}
		},
		context: (e: MouseEvent) => {
			if (!this.#items().length) return;
			e.preventDefault();
			this.#openMenu();
		},
		key: (e: KeyboardEvent) => {
			if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
				e.preventDefault();
				this.#openMenu();
			}
			// Arrows: the keyboard's way to the level (the drag's single-key equivalent).
			if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && (e.target as Element).closest('.hit') && this.#draggable()) {
				e.preventDefault();
				const g = this.gauge()!;
				const from = g.target ?? g.real;
				this.setLevel(Math.max(0, Math.min(100, Math.round(from / KEY_STEP) * KEY_STEP + (e.key === 'ArrowUp' ? KEY_STEP : -KEY_STEP))));
			}
		}
	};

	/** The radial menu: a modal dialog over the blurred page, the device in the centre (« Fermer »). */
	#renderMenu(): TemplateResult | typeof nothing {
		const p = this.#place;
		if (!this.menu || !p) return nothing;
		const items = this.#items();
		return html`<dialog
			id="radial"
			aria-label=${`${t('options')} ${this.label}`}
			@close=${() => {
				this.menu = false;
				this.renderRoot.querySelector<HTMLElement>('.cell > .hit')?.focus();
			}}
			@click=${(e: MouseEvent) => e.target === e.currentTarget && this.#foldMenu()}
		>
			${RADIAL_ORDER.map((at, i) => {
				const item = items.find((x) => x.at === at);
				if (!item) return nothing;
				const { x, y } = axialToPixel(...RADIAL_CELLS[at], p.size, p.size * GAP);
				return html`<div class="petal" style="left:${p.x + x}px;top:${p.y + y}px;--s:${p.size}px;--fx:${-x}px;--fy:${-y}px;--i:${i}">
					<div class="cell">
						${hexFrame()}
						<button
							class="hit"
							?disabled=${item.disabled}
							@click=${() => {
								this.#foldMenu();
								item.run();
							}}
						>
							<hex-icon class="glyph" name=${item.icon}></hex-icon>
							<span class="label">${item.label}</span>
						</button>
					</div>
				</div>`;
			})}
			<div class="petal center" style="left:${p.x}px;top:${p.y}px;--s:${p.size}px">
				<div class="cell">
					${hexFrame()}
					<button class="hit" @click=${this.#foldMenu}>
						<hex-icon class="glyph" name=${this.icon || nothing}></hex-icon>
						<span class="label">${this.label}</span>
						<span class="state">${t('close')}</span>
					</button>
				</div>
			</div>
		</dialog>`;
	}

	/**
	 * May command but not read the state (a guest who opens the gate without seeing it): the
	 * commands stay, the cell says « État non visible », no gauge nor set point.
	 */
	protected get unreadable(): boolean {
		const watched = this.watched(); // none: an action without state, nothing to hide
		return !!this.can?.read && watched.length > 0 && !watched.some((p) => this.can!.read!.includes(p));
	}

	/** The level to draw (real state and set point, 0–100); undefined: a plain cell. */
	protected gauge(): Gauge | undefined {
		return undefined;
	}

	/** « 30 → 70 % » while a set point is on its way, else the device's own state. */
	protected towards(state: string): string {
		const g = this.gauge();
		const target = this.dragValue ?? g?.target;
		if (!g?.percent || target === undefined || !this.online) return state;
		return `${Math.round(g.real)} → ${Math.round(target)} %`;
	}

	/** The current state for « Signaler »; undefined (offline, no value, nothing to signal): no aspect of its own. */
	protected signal(): SignalState | undefined {
		return undefined;
	}

	/** The aspect of the current state, from its `signal<State>` option. */
	protected aspect(): Aspect {
		const state = this.signal();
		if (!state) return { kind: 'neutral', colour: '' };
		const choice = String(this.options?.[`signal${state[0].toUpperCase()}${state.slice(1)}`] ?? '');
		if (choice === 'attention') return { kind: 'attention', colour: 'var(--eria-warn)' };
		if (choice === 'neutral' || (choice === '' && !ACTIVE_BY_DEFAULT.has(state))) return { kind: 'neutral', colour: '' };
		return { kind: 'active', colour: choice ? `var(--eria-active-${choice})` : '' };
	}

	/** The reason of an Attention (its option, else the state in words); undefined otherwise. */
	protected reason(state: string): string | undefined {
		return this.aspect().kind === 'attention' ? this.options?.reason || state : undefined;
	}

	/** The state to show: the failure while it is marked, else the reason of an Attention. */
	protected shownState(state: string): string {
		if (this.failed) return t(this.failed);
		if (this.unreadable && this.online) return t('unreadable');
		return this.reason(state) ?? this.towards(state);
	}

	/** Deny shake, 450 ms; skipped when reduced motion is asked. */
	protected deny() {
		if (motion() === 'none') return;
		this.renderRoot.querySelector('.cell')?.animate(
			[
				{ translate: '0' },
				{ translate: '-6%' },
				{ translate: '5%' },
				{ translate: '-3%' },
				{ translate: '2%' },
				{ translate: '0' }
			],
			{ duration: 450, easing: 'ease-in-out' }
		);
	}

	protected willUpdate(changed: PropertyValues<this>) {
		super.willUpdate(changed);
		if (changed.has('options')) {
			if (this.options?.category) this.category = this.options.category as HexCategory;
			if (this.options?.icon) this.icon = this.options.icon;
		}
		if (changed.has('category')) {
			this.style.setProperty('--cat', `var(--eria-cat-${this.category}, var(--eria-lit, currentColor))`);
		}
	}

	/** Whether the device is on (on, open…), whatever its aspect: given by renderCell. */
	#on = false;
	#lit: boolean | undefined;

	/**
	 * Tells the page whether the device is on (on, open…), even when its aspect is Neutre:
	 * `data-lit` on the host and a bubbling `hex-lit {lit}` event when it changes. The room
	 * page shows the image layers of its elements from it.
	 */
	protected updated(changed: PropertyValues<this>) {
		super.updated(changed);
		const undo = this.renderRoot.querySelector<HTMLElement>('#undo');
		if (undo && changed.has('undo')) {
			const open = undo.matches(':popover-open');
			if (this.undo && !open) {
				const box = this.renderRoot.querySelector('.cell')!.getBoundingClientRect();
				undo.style.left = `${box.left + box.width / 2}px`;
				undo.style.top = `${box.bottom + 28}px`;
				undo.showPopover();
			} else if (!this.undo && open) undo.hidePopover();
		}
		const radial = this.dialog('radial');
		if (changed.has('menu') && this.menu && radial && !radial.open) {
			radial.showModal();
			radial.querySelector<HTMLElement>('.petal:not(.center) .hit:enabled, .petal.center .hit')?.focus();
		}
		const lit = this.#on;
		if (lit === this.#lit) return;
		this.#lit = lit;
		this.toggleAttribute('data-lit', lit);
		this.dispatchEvent(new CustomEvent('hex-lit', { detail: { lit }, bubbles: true }));
	}

	/**
	 * The cell: outline + the control (whose class must be `hit`). `on`: the device is on;
	 * its look follows the state's aspect (« Signaler »), or `on` for a widget without states.
	 */
	protected renderCell(on: boolean, control: TemplateResult): TemplateResult {
		this.#on = on;
		const aspect = this.signal() ? this.aspect() : { kind: on ? 'active' : 'neutral', colour: '' };
		const warn = aspect.kind === 'attention';
		const measured = this.online && !this.unreadable ? this.gauge() : undefined;
		const gauge = measured && this.dragValue !== undefined ? { ...measured, target: this.dragValue } : measured;
		const phase = this.failed ? '' : this.sending ? 'sending' : gauge?.target !== undefined ? 'moving' : '';
		return html`<div
				class="cell breathe ${aspect.kind === 'neutral' ? '' : 'lit'} ${warn ? 'warn' : ''} ${this.viewonly ? 'ro' : ''} ${gauge ? 'gauged' : ''} ${phase} ${this.online ? '' : 'offline'} ${this.#items().length ? 'menuable' : ''}"
				style=${aspect.colour ? `--cat: ${aspect.colour}` : nothing}
				part="cell"
				aria-busy=${this.sending ? 'true' : nothing}
				@pointerdown=${this.#gestures.down}
				@pointermove=${this.#gestures.move}
				@pointerup=${this.#gestures.up}
				@pointercancel=${this.#gestures.cancel}
				@pointerleave=${(e: PointerEvent) => this.dragValue === undefined && this.#gestures.cancel()}
				@click=${this.#gestures.click}
				@contextmenu=${this.#gestures.context}
				@keydown=${this.#gestures.key}
			>
				${hexFrame(gauge)}${this.armed > 0
					? html`<svg class="frame ring" viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">
							${svg`<path d=${HEX_PATH} pathLength="100" stroke-dasharray="${this.armed * 100} 100" />`}
						</svg>`
					: nothing}${control}${this.#items().length ? this.renderHandle() : nothing}
				${this.viewonly ? html`<span class="badge lock" aria-hidden="true"><hex-icon name="lock"></hex-icon></span>` : nothing}
				${this.failed || warn ? html`<span class="badge ${this.failed ? '' : 'warn'}" aria-hidden="true">!</span>` : nothing}
			</div>
			${this.details ? this.renderDetail() : nothing}${this.#renderMenu()}${this.confirm ? this.#renderGuard() : nothing}`;
	}

	/** The confirmation of a guarded action from a key or the menu, and the « Annuler » of its delay. */
	#renderGuard(): TemplateResult {
		return html`<dialog
				id="guard"
				class="guard"
				aria-labelledby="guard-title"
				@close=${(e: Event) => {
					const dialog = e.currentTarget as HTMLDialogElement;
					if (dialog.returnValue === 'ok' && this.#asked) this.#queue(this.#asked);
					this.#asked = undefined;
					dialog.returnValue = '';
				}}
			>
				<form method="dialog">
					<h2 id="guard-title">${t('confirmAsk', { label: this.label })}</h2>
					<div class="actions">
						<button value="cancel" autofocus>${t('cancel')}</button>
						<button value="ok" class="primary">${t('confirm')}</button>
					</div>
				</form>
			</dialog>
			<!-- A popover: above the nest's other cells, whatever their stacking. -->
			<div id="undo" class="undo" popover="manual" role="status">
				${this.undo
					? html`${t('sendingIn', { n: this.undo })}
							<button
								@click=${() => {
									this.#cancelQueued();
									this.renderRoot.querySelector<HTMLElement>('.cell > .hit')?.focus();
								}}
							>
								${t('cancel')}<span class="vh"> ${this.label}</span>
							</button>`
					: nothing}
			</div>`;
	}

	/**
	 * « Options » button on the bottom vertex (DESIGN.md, control hexagon, point 4): the visible
	 * way to the radial menu, whose « Détails » opens the full-screen detail (renderDetail).
	 */
	protected renderHandle(): TemplateResult {
		return html`<button class="handle" aria-haspopup="dialog" aria-expanded=${this.menu ? 'true' : 'false'} @click=${this.#openMenu}>
			<span aria-hidden="true">⋮</span><span class="vh">${t('options')} ${this.label}</span>
		</button>`;
	}

	/** A detail's controls followed by the « Historique » of the properties this widget shows. */
	protected withHistory(controls: TemplateResult | typeof nothing): TemplateResult {
		const properties = this.property ? [this.property] : this.watched();
		const schemas = this.property ? { [this.property]: this.schema } : this.schemas;
		return html`${controls}<hex-history .thing=${this.thing} .properties=${properties} .schemas=${schemas}></hex-history>`;
	}

	/** Full-screen detail of the device (see detail.ts); each device type writes its own. */
	protected renderDetail(): TemplateResult | typeof nothing {
		return nothing;
	}

	/**
	 * Icon, name, visible state (hidden from AT: the control's role and value already say it),
	 * except the reason of an Attention, which is part of the control's name (DESIGN.md, rule 3).
	 */
	protected renderFace(state: string): TemplateResult {
		const told = !this.failed && this.reason(state) !== undefined;
		return html`<hex-icon class="glyph" name=${this.icon || nothing}></hex-icon>
			<span class="label">${this.label}</span>
			<span class="state" aria-hidden=${told ? nothing : 'true'}>${this.shownState(state)}</span>
			${this.failed === 'noAnswer' || this.failed === 'refused'
				? html`<span class="hint">${t(this.failed === 'refused' ? 'rightsNeeded' : 'retry')}</span>`
				: this.confirm && !this.locked
					? html`<span class="hint" aria-hidden="true">${this.undo ? t('sendingIn', { n: this.undo }) : t('holdToRun')}</span>`
					: nothing}`;
	}
}
