import { css, html, svg, type PropertyValues } from '/_sdk/eria-widgets.js';
import { detailStyles } from './detail';
import { t } from './i18n';
import { HexSide, SidePast, formatNumber, sideStyles, withUnit } from './side';

/**
 * Power drawn by the house: the last readings as bars and the current value
 * in kW. Follows `property` (watts, `power` by default) and keeps the last
 * `count` readings itself; `history` seeds them (stories, a server buffer).
 * The bars have a text alternative that sums up the trend. Opens its detail,
 * with the history of the power and of `energy` (the meter's index in Wh),
 * when one is recorded.
 */
export class HexPower extends HexSide {
	static caption = () => t('consumption');

	static properties = {
		...HexSide.properties,
		count: { type: Number },
		history: { attribute: false },
		energy: {}
	};

	static styles = [
		detailStyles,
		sideStyles,
		css`
			:host {
				--cat: var(--eria-cat-energy, currentColor);
			}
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
	/** The meter's index (Wh) of the same Thing, offered as « Énergie » in the history; '' for none. */
	declare energy: string;

	/** The last hour, so that the bars are there from the start; else the readings as they come. */
	#past = new SidePast(this, () => [{ thing: this.thing, property: this.property }], () => ({ from: Math.floor(Date.now() / 1000) - 3600, maxPoints: this.count }));
	#last?: unknown;

	constructor() {
		super();
		this.property = 'power';
		this.label = t('consumption');
		this.count = 12;
		this.history = [];
		this.energy = '';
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

	/** Watts or volt-amperes (Linky's PAPP), in thousands. */
	#kw(w: number) {
		return withUnit(formatNumber(w / 1000, 1), `k${this.schema?.unit || 'W'}`);
	}

	protected render() {
		const live = this.history.slice(-this.count);
		const now = live.at(-1);
		const past = (this.#past.series[0]?.points ?? []).map((p) => p[3]);
		const data = past.length && now !== undefined ? [...past.slice(1 - this.count), now] : live;
		const value = now === undefined ? '–' : this.#kw(now);
		const power = this.property ?? 'power';
		const detail = this.detail.dialog({ kicker: t('histPower'), value, sub: '', level: 0 }, [power, this.energy].filter(Boolean), {
			[power]: { unit: 'W', ...this.schema, ...this.schemas[power], title: t('histPower') },
			[this.energy]: { unit: 'Wh', ...this.schemas[this.energy], title: t('histEnergy') }
		});
		const max = Math.max(...data, 1);
		const alt =
			now === undefined ? '' : t('powerTrend', { min: this.#kw(Math.min(...data)), max: this.#kw(Math.max(...data)), now: value });
		const h = 36;
		return this.renderSide(
			() => html`<span class="lbl">${this.label}</span> ${value}`,
			() => html`${this.caption()}
				<svg class="bars" style="--n:${this.count}" viewBox="0 0 ${this.count * 8 - 3} ${h}" role="img" aria-label=${alt}>
					${data.map((w, i) => {
						const bh = Math.max(2, Math.round((w / max) * h));
						const x = (this.count - data.length + i) * 8;
						return svg`<rect class=${i === data.length - 1 ? 'now' : ''} x=${x} y=${h - bh} width="5" height=${bh} rx="1" />`;
					})}
				</svg>
				<span class="kw">${value}</span>`,
			detail
		);
	}
}
