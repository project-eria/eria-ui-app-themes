// Indicators beside the nest (clock, readings, consumption). Two shapes:
// a column block (tablet, desktop) and a compact chip (phone, under the nest),
// chosen by `shape` — "auto" follows the screen width.
import { css, getLocale, type ReactiveController, type ReactiveControllerHost } from '/_sdk/eria-widgets.js';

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
