import { css, html, nothing } from '/_sdk/eria-widgets.js';
import { detailStyles } from './detail';
import { HexSide, SideLinked, formatNumber, reading, sideStyles } from './side';

/**
 * A reading beside the nest: caption, large value and a second line
 * ("Intérieur · 21,5° · Humidité 48 %", "Extérieur · 14° · Éclaircies").
 * Follows `property` of its Thing. The second line is the value chosen in the
 * settings (`linked.second`), or `subProperty` of the same Thing written into
 * `sub` where "{value}" stands, or `sub` as is. Opens its detail, with the
 * history, when it is recorded.
 */
export class HexReading extends HexSide {
	static properties = {
		...HexSide.properties,
		unit: {},
		digits: { type: Number },
		sub: {},
		subProperty: { attribute: 'sub-property' },
		icon: {}
	};

	static styles = [
		detailStyles,
		sideStyles,
		css`
			:host {
				--cat: var(--eria-cat-air, currentColor);
			}
		`
	];

	/** Unit shown after the value; the property's own by default. */
	declare unit: string;
	/** Fraction digits (1 by default). */
	declare digits: number;
	declare sub: string;
	declare subProperty: string;
	/** Icon before the value (`weather`…). */
	declare icon: string;

	#second = new SideLinked(this, 'second');

	constructor() {
		super();
		this.unit = '';
		this.digits = 1;
		this.sub = '';
		this.subProperty = '';
		this.icon = '';
	}

	protected watched() {
		return [this.property, this.subProperty].filter((p): p is string => !!p);
	}

	#value(): string {
		return reading(this.values[this.property ?? ''], this.unit ? { unit: this.unit } : this.schema, this.digits);
	}

	#sub(): string {
		const second = this.linked?.second;
		if (second) return `${second.label} ${reading(this.#second.value, second.schema)}`;
		if (!this.subProperty) return this.sub;
		const v = this.values[this.subProperty];
		if (typeof v !== 'number' && typeof v !== 'string') return '';
		const text = typeof v === 'number' ? formatNumber(v, 0) : v;
		return this.sub ? this.sub.replace('{value}', text) : text;
	}

	protected render() {
		const value = this.#value();
		const sub = this.#sub();
		return this.renderSide(
			() => html`<span class="lbl">${this.label}</span> ${value}`,
			() => html`${this.caption()}
				<span class="big">${this.icon ? html`<hex-icon name=${this.icon}></hex-icon>` : nothing}${value}</span>
				${sub ? html`<span class="muted">${sub}</span>` : nothing}`,
			this.detail.dialog({ kicker: this.label, value, sub, level: 0 }, this.watched(), { [this.property ?? '']: this.schema, ...this.schemas })
		);
	}
}
