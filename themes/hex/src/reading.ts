import { EriaWidget, html, nothing } from '/_sdk/eria-widgets.js';
import { NarrowController, formatNumber, sideStyles, withUnit, type SideAlign, type SideShape } from './side';

/**
 * A reading beside the nest: caption, large value and a second line
 * ("Intérieur · 21,5° · Humidité 48 %", "Extérieur · 14° · Éclaircies").
 * Follows `property` of its Thing and, when set, `subProperty`, written into
 * `sub` where "{value}" stands ("Humidité {value} %"). Without `subProperty`,
 * `sub` is shown as is.
 */
export class HexReading extends EriaWidget {
	static properties = {
		...EriaWidget.properties,
		unit: {},
		digits: { type: Number },
		sub: {},
		subProperty: { attribute: 'sub-property' },
		icon: {},
		shape: { reflect: true },
		align: { reflect: true }
	};

	static styles = sideStyles;

	/** Unit shown after the value ("°" by default). */
	declare unit: string;
	/** Fraction digits (1 by default). */
	declare digits: number;
	declare sub: string;
	declare subProperty: string;
	/** Icon before the value (`weather`…). */
	declare icon: string;
	declare shape: SideShape;
	declare align: SideAlign;

	#narrow = new NarrowController(this);

	constructor() {
		super();
		this.unit = '°';
		this.digits = 1;
		this.sub = '';
		this.subProperty = '';
		this.icon = '';
		this.shape = 'auto';
		this.align = 'start';
	}

	protected watched() {
		return [this.property, this.subProperty].filter((p): p is string => !!p);
	}

	#value(): string {
		const v = this.values[this.property ?? ''];
		return typeof v === 'number' ? withUnit(formatNumber(v, this.digits), this.unit) : '–';
	}

	#sub(): string {
		if (!this.subProperty) return this.sub;
		const v = this.values[this.subProperty];
		if (typeof v !== 'number' && typeof v !== 'string') return '';
		const text = typeof v === 'number' ? formatNumber(v, 0) : v;
		return this.sub ? this.sub.replace('{value}', text) : text;
	}

	protected render() {
		const value = this.#value();
		if (this.#narrow.isChip(this.shape)) {
			return html`<span class="chip"><span class="lbl">${this.label}</span> ${value}</span>`;
		}
		const sub = this.#sub();
		return html`<div class="col">
			<span class="cap">${this.label}</span>
			<span class="big">${this.icon ? html`<hex-icon name=${this.icon}></hex-icon>` : nothing}${value}</span>
			${sub ? html`<span class="muted">${sub}</span>` : nothing}
		</div>`;
	}
}
