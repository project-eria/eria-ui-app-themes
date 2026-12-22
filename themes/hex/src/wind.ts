import { css, html, svg } from '/_sdk/eria-widgets.js';
import { sector } from './compass';
import { detailStyles } from './detail';
import { scaled } from './history';
import { t } from './i18n';
import { HexSide, formatNumber, sideStyles } from './side';

/**
 * The wind of a weather station (WindgaugeSensor): a small compass whose arrow
 * goes where the wind goes, its force, and where it comes from in words.
 */
export class HexWind extends HexSide {
	static caption = () => t('wind');

	static styles = [
		detailStyles,
		sideStyles,
		css`
			.row {
				display: flex;
				align-items: center;
				gap: 0.875rem;
			}
			:host([align='end']) .row {
				flex-direction: row-reverse;
			}
			.row .big {
				display: block;
				font-size: 1.9rem;
			}
			.row small {
				font-size: 1rem;
			}
			.rose {
				inline-size: 3.875rem;
				block-size: 3.875rem;
				flex: none;
			}
			.chip .rose {
				inline-size: 1.5rem;
				block-size: 1.5rem;
			}
			.rose circle {
				fill: none;
				stroke: var(--eria-hex-edge, GrayText);
				stroke-width: 1.5;
			}
			.rose .marks {
				fill: none;
				stroke: var(--eria-muted, GrayText);
				stroke-width: 2.5;
			}
			.rose .arrow {
				fill: currentColor;
			}
		`
	];

	protected watched() {
		return ['windAngle', 'windStrength'];
	}

	#rose(from: number | undefined) {
		return html`<svg class="rose" viewBox="0 0 64 64" aria-hidden="true">
			<circle cx="32" cy="32" r="27" />
			<path class="marks" d="M32 1V9M63 32H57M32 63V57M1 32H7" />
			${from === undefined ? '' : svg`<path class="arrow" transform="rotate(${from + 180} 32 32)" d="M32 12L41 33H34.5V52H29.5V33H23Z" />`}
		</svg>`;
	}

	protected render() {
		const { windAngle, windStrength } = this.values;
		const from = typeof windAngle === 'number' ? windAngle : undefined;
		const { unit, factor } = scaled(this.schemas.windStrength?.unit ?? 'm/s');
		const force = typeof windStrength === 'number' ? formatNumber(windStrength / factor, 0) : '–';
		const name = (key: 'winds' | 'histWinds', separator: string) => (from === undefined ? '' : t(key).split(separator)[sector(from)]);
		return this.renderSide(
			() => html`<span class="lbl">${this.label}</span> ${this.#rose(from)} ${name('histWinds', ' ')} ${force} ${unit}`,
			() => html`${this.caption()}
				<span class="row">${this.#rose(from)}<span><span class="big">${force} <small>${unit}</small></span><span class="muted">${name('winds', ', ')}</span></span></span>`,
			this.detail.dialog({ kicker: this.label, value: `${force} ${unit}`, sub: name('winds', ', '), level: 0 }, ['windStrength', 'windAngle'], this.schemas)
		);
	}
}
