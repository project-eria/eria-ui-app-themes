import { EriaWidget, css, html, svg, type PropertyValues } from '/_sdk/eria-widgets.js';
import { t } from './i18n';
import { NarrowController, formatNumber, sideStyles, withUnit, type SideAlign, type SideShape } from './side';

/**
 * Power drawn by the house: the last readings as bars and the current value
 * in kW. Follows `property` (watts, `power` by default) and keeps the last
 * `count` readings itself; `history` seeds them (stories, a server buffer).
 * The bars have a text alternative that sums up the trend.
 */
export class HexPower extends EriaWidget {
	static properties = {
		...EriaWidget.properties,
		count: { type: Number },
		history: { attribute: false },
		shape: { reflect: true },
		align: { reflect: true }
	};

	static styles = [
		sideStyles,
		css`
			.bars {
				display: block;
				inline-size: calc(var(--n) * 8px - 3px);
				block-size: 2.25rem;
				overflow: visible;
			}
			.bars rect {
				fill: color-mix(in oklab, var(--eria-cat-energy, currentColor) 45%, transparent);
			}
			.bars rect.now {
				fill: var(--eria-cat-energy, currentColor);
			}
			.kw {
				font-size: 1.4rem;
				font-weight: 500;
				font-variant-numeric: tabular-nums;
			}
			@media (prefers-reduced-motion: no-preference) {
				.bars rect {
					transition:
						y calc(0.9s * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1),
						height calc(0.9s * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1);
				}
			}
		`
	];

	/** Number of bars (12 by default). */
	declare count: number;
	/** Readings in watts, oldest first. */
	declare history: number[];
	declare shape: SideShape;
	declare align: SideAlign;

	#narrow = new NarrowController(this);
	#last?: unknown;

	constructor() {
		super();
		this.property = 'power';
		this.label = t('consumption');
		this.count = 12;
		this.history = [];
		this.shape = 'auto';
		this.align = 'end';
	}

	/** Each new reading of `property` is appended to the history. */
	protected willUpdate(changed: PropertyValues<this>) {
		super.willUpdate(changed);
		const v = this.values[this.property ?? 'power'];
		if (changed.has('values') && typeof v === 'number' && v !== this.#last) {
			this.#last = v;
			this.history = [...this.history, v].slice(-this.count);
		}
	}

	#kw(w: number) {
		return withUnit(formatNumber(w / 1000, 1), 'kW');
	}

	protected render() {
		const data = this.history.slice(-this.count);
		const now = data.at(-1);
		const value = now === undefined ? '–' : this.#kw(now);
		if (this.#narrow.isChip(this.shape)) {
			return html`<span class="chip"><span class="lbl">${this.label}</span> ${value}</span>`;
		}
		const max = Math.max(...data, 1);
		const alt =
			now === undefined ? '' : t('powerTrend', { min: this.#kw(Math.min(...data)), max: this.#kw(Math.max(...data)), now: value });
		const h = 36;
		return html`<div class="col">
			<span class="cap">${this.label}</span>
			<svg class="bars" style="--n:${this.count}" viewBox="0 0 ${this.count * 8 - 3} ${h}" role="img" aria-label=${alt}>
				${data.map((w, i) => {
					const bh = Math.max(2, Math.round((w / max) * h));
					const x = (this.count - data.length + i) * 8;
					return svg`<rect class=${i === data.length - 1 ? 'now' : ''} x=${x} y=${h - bh} width="5" height=${bh} rx="1" />`;
				})}
			</svg>
			<span class="kw">${value}</span>
		</div>`;
	}
}
