import { LitElement, css, getLocale, html } from '/_sdk/eria-widgets.js';
import { NarrowController, sideStyles, type SideAlign, type SideShape } from './side';

/**
 * Time and date beside the nest. Refreshed every 15 s and never announced
 * (A11Y-DECISIONS, value changes pushed by the house). The colon blinks,
 * a few times only (SC 2.2.2, --eria-hex-loops).
 */
export class HexClock extends LitElement {
	static properties = {
		shape: { reflect: true },
		align: { reflect: true },
		now: { attribute: false },
		tick: { state: true }
	};

	static styles = [
		sideStyles,
		css`
			.time {
				font-size: clamp(2.5rem, 5.5vw, 5rem);
				font-weight: 600;
				line-height: 1;
				letter-spacing: 0.02em;
				font-variant-numeric: tabular-nums;
			}
			.date {
				font-size: 1rem;
				color: var(--eria-muted, GrayText);
			}
			.date::first-letter {
				text-transform: uppercase;
			}
			.rule {
				inline-size: 2.25rem;
				block-size: 2px;
				margin-block-start: 0.75rem;
				background: var(--eria-accent, var(--eria-nav, CanvasText));
			}
			@media (prefers-reduced-motion: no-preference) {
				.colon {
					animation: eria-blink calc(2s * var(--eria-motion-time, 1)) steps(1) calc(2 * var(--eria-hex-loops, 1));
					animation-play-state: var(--eria-motion-ambient, running);
				}
			}
			@keyframes eria-blink {
				50% {
					opacity: 0.2;
				}
			}
		`
	];

	declare shape: SideShape;
	declare align: SideAlign;
	/** Fixed time (stories, tests); the clock runs when unset. */
	declare now?: Date;
	declare tick: number;

	#narrow = new NarrowController(this);
	#timer?: ReturnType<typeof setInterval>;

	constructor() {
		super();
		this.shape = 'auto';
		this.align = 'start';
		this.tick = 0;
	}

	connectedCallback() {
		super.connectedCallback();
		this.#timer = setInterval(() => this.tick++, 15_000);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		clearInterval(this.#timer);
	}

	protected render() {
		const now = this.now ?? new Date();
		const lang = getLocale();
		const [hh, mm] = now.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit', hour12: false }).split(':');
		const date = now.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long' });
		const time = html`<time class="time" datetime=${now.toISOString()}
			>${hh}<span class="colon" aria-hidden="true">:</span><span class="vh">:</span>${mm}</time
		>`;
		if (this.#narrow.isChip(this.shape)) {
			return html`<span class="chip">${hh}:${mm} <span class="lbl">${date}</span></span>`;
		}
		return html`<div class="col">${time}<span class="date">${date}</span><span class="rule" aria-hidden="true"></span></div>`;
	}
}
