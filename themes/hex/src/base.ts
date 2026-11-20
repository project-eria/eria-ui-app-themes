import { css, html, nothing, svg, unsafeCSS, type PropertyValues, type TemplateResult, motion } from '/_sdk/eria-widgets.js';
import { EriaWidget } from '/_sdk/eria-widgets.js';
import { HEX_CLIP, HEX_POINTS, HEX_VIEWBOX } from './geometry';
import { m, t } from './i18n';
import { detailStyles } from './detail';
import './icon';

/** Device categories; each one has its color token `--eria-cat-<category>`. */
/** Thing handle given to the widgets (from the SDK's EriaWidget). */
export type ThingHandle = NonNullable<EriaWidget['thing']>;

export const CATEGORIES = ['light', 'heat', 'air', 'open', 'secu', 'energy', 'mood'] as const;
export type HexCategory = (typeof CATEGORIES)[number];

/** Outline of a cell, drawn behind the control (the control is clipped to the same shape). */
export const hexFrame = () =>
	html`<svg class="frame" viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">
		${svg`<polygon points=${HEX_POINTS} />`}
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
	.frame polygon {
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
		cursor: pointer;
		/* Replaced by the outline of the frame, below; transparent, so forced-colors mode shows it. */
		outline: 2px solid transparent;
		-webkit-tap-highlight-color: transparent;
	}
	.hit:disabled {
		cursor: default;
	}
	.cell:has(.hit:enabled:hover):not(.lit) .frame polygon,
	.cell:has(a.hit:hover) .frame polygon {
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

	/* Lit: category color on the outline, the icon and a light tint of the fill; text keeps the ink color. */
	.lit .frame {
		filter: var(--eria-hex-glow, none);
	}
	.lit .frame polygon {
		fill: color-mix(in oklab, var(--cat) 16%, var(--eria-hex-surface, Canvas));
		stroke: var(--cat);
		stroke-width: 3px;
	}
	.lit .glyph {
		color: var(--cat);
	}

	/* Read-only (guest): disabled without dimming, marked by a padlock and a darker cell. */
	.ro .frame polygon {
		fill: var(--eria-hex-surface-ro, Canvas);
		stroke: var(--eria-hex-edge-ro, GrayText);
	}
	.ro.lit .frame polygon {
		fill: color-mix(in oklab, var(--cat) 12%, var(--eria-hex-surface-ro, Canvas));
		stroke: var(--cat);
	}

	/* Failed command (until its message is closed): red outline with a red halo, a « ! » badge, the state says it. */
	:host([failed]) :is([part~='cell'], .center .cell) > .frame {
		filter: var(--eria-hex-fail-glow, none);
	}
	:host([failed]) :is([part~='cell'], .center .cell) > .frame polygon {
		fill: color-mix(in oklab, var(--eria-danger, Mark) 8%, var(--eria-hex-surface, Canvas));
		stroke: var(--eria-danger, Mark);
		stroke-width: 3px;
	}
	:host([failed]) [part~='cell'] .state {
		color: var(--eria-danger, Mark);
	}
	/*
	 * Signs in a notch of the outline (board « Badges Hex », A): the outline
	 * breaks in the middle of a top flank and the sign sits in the break, so
	 * nothing reaches the next cell. Padlock top left (read only), « ! » top
	 * right (failed). The outline (HEX_POINTS) starts at the top vertex,
	 * clockwise; its stroke doesn't scale, so the dashes are in the cell's
	 * width (1 viewBox unit = 1cqi): flanks 56.36, sides 56.7, perimeter
	 * 338.84; the break is a flank's middle 40 % (22.54).
	 */
	.ro > .frame polygon {
		stroke-dasharray: 299.39cqi 22.54cqi 16.91cqi;
	}
	:host([failed]) [part~='cell'] > .frame polygon {
		stroke-dasharray: 16.91cqi 22.54cqi 299.39cqi;
	}
	:host([failed]) .ro > .frame polygon {
		stroke-dasharray: 16.91cqi 22.54cqi 259.94cqi 22.54cqi 16.91cqi;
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

	/* "Details" handle: a 44 px target astride the bottom vertex, above the hit area. */
	.handle {
		appearance: none;
		position: absolute;
		inset-block-end: -1.375rem;
		inset-inline-start: 50%;
		translate: -50% 0;
		box-sizing: border-box;
		inline-size: 2.75rem;
		block-size: 2.75rem;
		margin: 0;
		padding: 0;
		border: 1.5px solid var(--eria-hex-edge, GrayText);
		border-radius: 50%;
		background: var(--eria-hex-surface, Canvas);
		color: var(--eria-ink, CanvasText);
		font: inherit;
		font-weight: 700;
		line-height: 1;
		cursor: pointer;
	}
	.lit .handle {
		border-color: var(--cat);
	}
	.handle:hover {
		background: var(--eria-hex-surface-hover, Canvas);
	}
	.handle:focus-visible {
		outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
		outline-offset: 2px;
	}
	.vh {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.cell:has(.hit:focus-visible) .frame polygon {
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
		.frame polygon {
			transition:
				fill calc(0.3s * var(--eria-motion-time, 1)) ease,
				stroke calc(0.3s * var(--eria-motion-time, 1)) ease,
				stroke-width calc(0.3s * var(--eria-motion-time, 1)) ease;
		}
		/* One breath (3.8 s) after switching on: under the 5 s of SC 2.2.2, which would
		   otherwise require a pause control. Every looping animation of the family plays
		   --eria-hex-loops times (1 by default, each one ≤ 5 s); "infinite" keeps them going. */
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
		.frame polygon,
		.ro .frame polygon {
			fill: Canvas;
			stroke: CanvasText;
		}
		.lit .frame polygon {
			fill: Highlight;
			stroke: CanvasText;
		}
		.lit .hit,
		.lit .state,
		.lit .glyph {
			color: HighlightText;
		}
		.cell:has(.hit:focus-visible) .frame polygon {
			stroke: Highlight;
		}
	}
`;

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
		failed: { reflect: true }
	};

	static styles = [hexStyles, detailStyles];

	declare category: HexCategory;
	/** Icon name (`icons/<icon>.svg`). */
	declare icon: string;
	/** Shows the "Details" button, which opens the device's full-screen detail. */
	declare details: boolean;
	/** Element options given by the app (theme.json): a chosen category or icon wins over the device's. */
	declare options: { category?: string; icon?: string } | undefined;
	/** Last command failed: « refused » (the Thing said no to this profile) or « failed »;
	 * set on `eria-error`, cleared by hex-toasts when its message is closed. */
	declare failed: 'refused' | 'failed' | undefined;

	constructor() {
		super();
		this.category = 'light';
		this.icon = '';
		this.details = false;
		this.variant = 'tile';
		// A refused or failed command shakes and marks the cell (hex-toasts shows the message).
		this.addEventListener('eria-error', (e) => {
			this.failed = (e as CustomEvent<{ type?: string }>).detail?.type === 'refused' ? 'refused' : 'failed';
			this.deny();
		});
	}

	/** The state to show: the failure while it is marked. */
	protected shownState(state: string): string {
		return this.failed ? t(this.failed) : state;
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

	#lit: boolean | undefined;

	/**
	 * Tells the page whether the cell is lit (on, open…): `data-lit` on the host
	 * and a bubbling `hex-lit {lit}` event when it changes. The room page shows
	 * the image layers of its elements from it.
	 */
	protected updated(changed: PropertyValues<this>) {
		super.updated(changed);
		const lit = this.renderRoot.querySelector('.cell')?.classList.contains('lit') ?? false;
		if (lit === this.#lit) return;
		this.#lit = lit;
		this.toggleAttribute('data-lit', lit);
		this.dispatchEvent(new CustomEvent('hex-lit', { detail: { lit }, bubbles: true }));
	}

	/** The cell: outline + the control (whose class must be `hit`). */
	protected renderCell(lit: boolean, control: TemplateResult): TemplateResult {
		return html`<div class="cell breathe ${lit ? 'lit' : ''} ${this.viewonly ? 'ro' : ''}" part="cell">
				${hexFrame()}${control}${this.details ? this.renderHandle() : nothing}
				${this.viewonly ? html`<span class="badge lock" aria-hidden="true"><hex-icon name="lock"></hex-icon></span>` : nothing}
				${this.failed ? html`<span class="badge" aria-hidden="true">!</span>` : nothing}
			</div>
			${this.details ? this.renderDetail() : nothing}`;
	}

	/**
	 * "Details" button on the bottom vertex (no long-press: A11Y-DECISIONS).
	 * Visible verb + hidden name; opens the full-screen detail (renderDetail).
	 */
	protected renderHandle(): TemplateResult {
		return html`<button class="handle" @click=${() => this.dialog('detail')?.showModal()}>
			<span aria-hidden="true">···</span><span class="vh">${m.details()} ${this.label}</span>
		</button>`;
	}

	/** Full-screen detail of the device (see detail.ts); each device type writes its own. */
	protected renderDetail(): TemplateResult | typeof nothing {
		return nothing;
	}

	/** Icon, name, visible state (hidden from AT: the control's role and value already say it). */
	protected renderFace(state: string): TemplateResult {
		return html`<hex-icon class="glyph" name=${this.icon || nothing}></hex-icon>
			<span class="label">${this.label}</span>
			<span class="state" aria-hidden="true">${this.shownState(state)}</span>`;
	}
}
