import { css, html, nothing, svg } from '/_sdk/eria-widgets.js';
import { detailStyles } from './detail';
import { t } from './i18n';
import { HexSide, SidePast, reading, sideStyles } from './side';

const DAY = 86400;

/**
 * Small chart: the value now, its curve over the last 24 h and how far it
 * went. The line under the curve says the same in words. A property that is
 * not recorded shows its value alone.
 */
export class HexSpark extends HexSide {
	static styles = [
		detailStyles,
		sideStyles,
		css`
			.col,
			.curve {
				inline-size: 100%;
				box-sizing: border-box;
			}
			.curve {
				block-size: 3rem;
				overflow: visible;
			}
			.curve polyline {
				fill: none;
				stroke: currentColor;
				stroke-width: 2.5;
				stroke-linejoin: round;
			}
			.curve polygon {
				fill: color-mix(in oklab, currentColor 13%, transparent);
			}
			.span {
				font-size: 0.9rem;
			}
		`
	];

	#from = 0;
	#past = new SidePast(
		this,
		() => [{ thing: this.thing, property: this.property }],
		() => ({ from: (this.#from = Math.floor(Date.now() / 1000) - DAY), maxPoints: 96 })
	);

	#curve() {
		const s = this.#past.series[0];
		if (s?.kind !== 'gauge' || !s.points?.length) return nothing;
		const min = Math.min(...s.points.map((p) => p[1]));
		const max = Math.max(...s.points.map((p) => p[2]));
		const at = (p: number[]) => [((p[0] - this.#from) / DAY) * 200, 46 - ((p[3] - min) / (max - min || 1)) * 44].map((n) => n.toFixed(1)).join();
		const line = s.points.map(at);
		const x = (point: string) => point.split(',')[0];
		return html`<svg class="curve" viewBox="0 0 200 48" preserveAspectRatio="none" aria-hidden="true">
				${svg`<polygon points="${x(line[0])},48 ${line.join(' ')} ${x(line.at(-1)!)},48" /><polyline points=${line.join(' ')} vector-effect="non-scaling-stroke" />`}
			</svg>
			<span class="muted span">${t('sparkSpan', { min: reading(min, this.schema), max: reading(max, this.schema) })}</span>`;
	}

	protected render() {
		const property = this.property ?? '';
		const value = reading(this.values[property], this.schema);
		return this.renderSide(
			() => html`<span class="lbl">${this.label}</span> ${value}`,
			() => html`${this.caption()}<span class="big">${value}</span>${this.#curve()}`,
			this.detail.dialog({ kicker: this.label, value, sub: '', level: 0 }, [property], { [property]: this.schema })
		);
	}
}
