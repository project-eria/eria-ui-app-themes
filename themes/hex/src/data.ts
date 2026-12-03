// Data widgets of Hex (PLAN §2.2): one hexagon for one function of a device,
// whatever its type — a value, a setting, an action. Device widgets (light,
// shutter…) cover the known types; these cover the rest.
import { css, formatValue, html, nothing } from '/_sdk/eria-widgets.js';
import { HexDevice, type SignalState } from './base';
import { detailDialog, rangeControl } from './detail';
import { m, t } from './i18n';

/** Generic data cells: mood color and icon until the element's options say otherwise. */
class HexData extends HexDevice {
	constructor() {
		super();
		this.category = 'mood';
		this.icon = 'mood';
	}

	/** Above or below the element's `threshold` (« Signaler »), when both are numbers. */
	protected signal(): SignalState | undefined {
		const value = this.values[this.property ?? ''];
		const threshold = Number.parseFloat(String(this.options?.threshold ?? '').replace(',', '.'));
		if (!this.online || typeof value !== 'number' || Number.isNaN(threshold)) return undefined;
		return value > threshold ? 'above' : 'below';
	}

	/** The value of the property, in words with its unit. */
	protected text(): string {
		if (!this.online) return t('offline');
		const value = this.values[this.property ?? ''];
		return value === undefined ? m.no_value() : formatValue(value, this.schema);
	}
}

/**
 * Read-only value (temperature of a pool, days before a filter change…): the
 * name and the value, read as text (no control).
 */
export class HexValue extends HexData {
	/** The reason of an Attention; without one, the side of the threshold (« > −12 »). */
	#reason(): string | undefined {
		return this.reason(`${this.signal() === 'above' ? '>' : '≤'} ${this.options?.threshold ?? ''}`);
	}

	static styles = [
		...HexDevice.styles,
		css`
			.value {
				font-size: clamp(0.8rem, 12cqi, 1.3rem);
				font-weight: 600;
				font-variant-numeric: tabular-nums;
			}
		`
	];

	/** The value large, and its « Historique » when it is recorded. */
	protected renderDetail() {
		return detailDialog(this.label, { kicker: this.label, value: this.text(), sub: this.#reason() ?? '', level: 0 }, this.withHistory(nothing));
	}

	protected render() {
		return html`${this.renderCell(
			false,
			html`<button class="hit" aria-haspopup="dialog" ?disabled=${!this.online} @click=${() => this.dialog('detail')?.showModal()}>
				<hex-icon class="glyph" name=${this.icon || nothing}></hex-icon>
				<span class="label">${this.label}</span>
				<span class="value">${this.text()}</span>
				${this.#reason() ? html`<span class="state">${this.#reason()}</span>` : nothing}
			</button>`
		)}${this.details ? nothing : this.renderDetail()}`;
	}
}

/**
 * Setting of a writable number (speed, duration, setpoint): the cell shows the
 * value and opens the detail, where a slider (bounded schema) or a number field
 * sets it; the value is written on release.
 */
export class HexNumber extends HexData {
	#write(v: number) {
		if (Number.isNaN(v)) return;
		this.run(() => this.thing!.write(this.property!, this.schema.type === 'integer' ? Math.round(v) : v));
	}

	protected renderDetail() {
		const { minimum, maximum } = this.schema;
		const value = this.values[this.property ?? ''];
		const n = typeof value === 'number' ? value : undefined;
		const text = this.text();
		const bounded = minimum !== undefined && maximum !== undefined;
		const level = bounded && n !== undefined && maximum! > minimum! ? ((n - minimum!) / (maximum! - minimum!)) * 100 : 0;
		const control = bounded
			? rangeControl({
					id: 'set',
					label: t('setting'),
					value: n ?? minimum!,
					text,
					min: minimum,
					max: maximum,
					step: this.schema.type === 'integer' ? 1 : 0.1,
					disabled: this.locked,
					change: (v) => this.#write(v)
				})
			: html`<div class="ctl">
					<label class="cap" for="set">${t('setting')}</label>
					<input
						id="set"
						type="number"
						step=${this.schema.type === 'integer' ? 1 : 'any'}
						.value=${n === undefined ? '' : String(n)}
						?disabled=${this.locked}
						@change=${(e: Event) => this.#write(Number((e.target as HTMLInputElement).value))}
					/>
				</div>`;
		return detailDialog(this.label, { kicker: t('setting'), value: text, sub: '', level }, this.withHistory(control));
	}

	protected render() {
		return html`${this.renderCell(
			false,
			html`<button class="hit" aria-haspopup="dialog" ?disabled=${!this.online} @click=${() => this.dialog('detail')?.showModal()}>
				${this.renderFace(this.text())}
				<span class="vh">${t('setValue')} · ${this.text()}</span>
			</button>`
		)}${this.details ? nothing : this.renderDetail()}`;
	}
}

/** Action without input (start the watering, boost the ventilation): the cell runs it. */
export class HexButton extends HexData {
	static properties = { ...HexDevice.properties, action: {} };

	/** Action invoked on activation. */
	declare action: string;

	protected render() {
		return this.renderCell(
			false,
			html`<button class="hit" ?disabled=${this.locked || !this.action} @click=${() => this.act(this.action)}>
				${this.renderFace(this.online ? t('run') : t('offline'))}
			</button>`
		);
	}
}
