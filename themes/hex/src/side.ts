// Indicators beside the nest (clock, readings, consumption). Two shapes:
// a column block (tablet, desktop) and a compact chip (phone, under the nest),
// chosen by `shape` — "auto" follows the screen width.
import { css, getLocale, html, type EriaWidget, type ReactiveController, type ReactiveControllerHost, type TemplateResult } from '/_sdk/eria-widgets.js';
import { detailDialog, type Readout } from './detail';

export type SideShape = 'auto' | 'column' | 'chip';
export type SideAlign = 'start' | 'end';

/**
 * Below this width the columns would squeeze the nest (two columns of ~15rem
 * plus a nest of at least ~22rem): "auto" indicators become chips.
 */
export const NARROW = '(max-width: 52rem)';

/** Re-renders its host when the screen crosses the phone width. */
export class NarrowController implements ReactiveController {
	#mq = matchMedia(NARROW);
	#host: ReactiveControllerHost;
	#change = () => this.#host.requestUpdate();

	constructor(host: ReactiveControllerHost) {
		this.#host = host;
		host.addController(this);
	}
	hostConnected() {
		this.#mq.addEventListener('change', this.#change);
	}
	hostDisconnected() {
		this.#mq.removeEventListener('change', this.#change);
	}
	/** Chip or column for this shape, now. */
	isChip(shape: SideShape) {
		return shape === 'chip' || (shape === 'auto' && this.#mq.matches);
	}
}

/**
 * The detail of a side reading (mockup « Bord de page »): once one of its
 * properties is recorded, the reading becomes a button, with a chevron after
 * its caption, that opens its value large and its « Historique » on « 24 h ».
 */
export class SideDetail implements ReactiveController {
	/** One of the properties is recorded: there is something to open. */
	shown = false;
	#host: EriaWidget;

	constructor(host: EriaWidget) {
		this.#host = host;
		host.addController(this);
	}
	hostConnected() {}

	/** The reading, as a button when it has a history. */
	wrap(content: TemplateResult): TemplateResult {
		if (!this.shown) return content;
		return html`<button class="open" aria-haspopup="dialog" @click=${() => this.#host.renderRoot.querySelector('dialog')?.showModal()}>
			${content}
		</button>`;
	}

	/** After the caption: says there is a detail behind. */
	chevron() {
		return this.shown ? html`<svg class="more" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>` : '';
	}

	/** The dialog, always rendered: its « Historique » finds out what is recorded. */
	dialog(readout: Readout, properties: string[], schemas: EriaWidget['schemas']): TemplateResult {
		const h = this.#host;
		const shown = (e: Event) => {
			this.shown = (e.target as Element).hasAttribute('shown');
			h.requestUpdate();
		};
		return detailDialog(
			h.label,
			readout,
			html`<hex-history .thing=${h.thing} .properties=${properties} .schemas=${schemas} .period=${'day'} @shown=${shown}></hex-history>`
		);
	}
}

/** Number in the app's language: "21,5" in French. */
export function formatNumber(value: number, digits = 1): string {
	return new Intl.NumberFormat(getLocale(), { maximumFractionDigits: digits }).format(value);
}

/** Value + unit: no space before a bare "°" (21,5°); "°C", "%" and the others get one, as the app's values. */
export function withUnit(text: string, unit: string): string {
	if (!unit) return text;
	if (unit === '°') return `${text}${unit}`;
	return `${text} ${unit}`;
}

export const sideStyles = css`
	:host {
		display: block;
		color: var(--eria-ink, CanvasText);
		font-family: var(--eria-font, inherit);
	}
	:host([hidden]) {
		display: none;
	}
	.col {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		text-align: start;
	}
	:host([align='end']) .col {
		align-items: flex-end;
		text-align: end;
	}
	.cap {
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--eria-muted, GrayText);
	}
	.big {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: clamp(2rem, 4vw, 2.6rem);
		font-weight: 500;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.big hex-icon {
		font-size: 1.4rem;
		color: var(--eria-muted, GrayText);
	}
	.muted {
		color: var(--eria-muted, GrayText);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-block-size: 2.25rem;
		padding: 0.25rem 0.85rem;
		border: 1px solid var(--eria-hex-edge, GrayText);
		border-radius: 999px;
		background: var(--eria-hex-surface, Canvas);
		font-size: 0.9rem;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.chip .lbl {
		color: var(--eria-muted, GrayText);
	}
	/* A reading with a history: the whole block opens its detail. */
	.open {
		all: unset;
		display: block;
		cursor: pointer;
		border-radius: 0.75rem;
	}
	.open:focus-visible {
		outline: 3px solid var(--eria-ink, Highlight);
		outline-offset: 4px;
	}
	.more {
		inline-size: 1em;
		block-size: 1em;
		margin-inline-start: 0.2em;
		vertical-align: -0.15em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.vh {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Entrance: fades up after the nest, staggered by --eria-hex-index (set by the page). */
	@media (prefers-reduced-motion: no-preference) {
		.col,
		.chip {
			animation: eria-side-in calc(0.7s * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc((0.35s + var(--eria-hex-index, 0) * 0.15s) * var(--eria-motion-time, 1));
		}
	}
	@keyframes eria-side-in {
		from {
			opacity: 0;
			translate: 0 0.9rem;
		}
	}
`;
