import { css, html } from '/_sdk/eria-widgets.js';
import { detailStyles } from './detail';
import { t } from './i18n';
import { HexSide, SidePast, reading, sideStyles } from './side';

/** Local midnight, in unix seconds. */
const midnight = () => Math.floor(new Date().setHours(0, 0, 0, 0) / 1000);

/**
 * Water used since midnight, from the recorded index of a meter; with a
 * second meter chosen in the settings (`linked.hot`), cold and hot side by
 * side. « – » while the index is not recorded: the meter only gives a total.
 */
export class HexWater extends HexSide {
	static caption = () => t('waterToday');

	static styles = [
		detailStyles,
		sideStyles,
		css`
			.duo {
				display: flex;
				gap: 1.375rem;
			}
			.duo .big {
				font-size: 1.9rem;
			}
			.duo small {
				display: block;
				margin-block-start: 0.2rem;
				font-size: 0.9rem;
				color: var(--eria-muted, GrayText);
			}
		`
	];

	#day = new SidePast(
		this,
		() => [{ thing: this.thing, property: this.property }, ...(this.linked?.hot ? [this.linked.hot] : [])],
		() => ({ from: midnight(), maxPoints: 48 })
	);

	/** What a meter counted today. */
	#used(i: number, schema: HexSide['schema'] | undefined): string {
		const s = this.#day.series[i];
		return reading(s?.kind === 'counter' ? (s.points ?? []).reduce((n, p) => n + p[2], 0) : undefined, schema, schema?.unit === 'm³' ? 2 : 0);
	}

	protected render() {
		const cold = this.#used(0, this.schema);
		const second = this.linked?.hot;
		const hot = second && this.#used(1, second.schema);
		return this.renderSide(
			() => html`<span class="lbl">${this.label}</span> ${cold}${hot ? html` <span class="lbl">· ${t('waterHot')}</span> ${hot}` : ''}`,
			() => html`${this.caption()}
				${hot
					? html`<span class="duo">
							<span><span class="big">${cold}</span><small>${t('waterCold')}</small></span>
							<span><span class="big">${hot}</span><small>${t('waterHot')}</small></span>
						</span>`
					: html`<span class="big">${cold}</span>`}`,
			this.detail.dialog({ kicker: this.label, value: cold, sub: hot ? `${t('waterHot')} ${hot}` : '', level: 0 }, [this.property ?? ''], {
				[this.property ?? '']: this.schema
			})
		);
	}
}
