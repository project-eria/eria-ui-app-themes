import { html, nothing } from '/_sdk/eria-widgets.js';
import { HexDevice, type Gauge, type RadialItem } from './base';
import { detailDialog, rangeControl } from './detail';
import { m, t } from './i18n';
import type { ThingHandle } from './base';

export interface Member {
	label: string;
	thing: ThingHandle;
}

/**
 * Light (LightBasic, LightDimmer): the tile switches it (`toggle`); the detail
 * sets the brightness (`fade`, when the light is dimmable) and lists the
 * lights of the group, room by room (`members`).
 */
export class HexLight extends HexDevice {
	static properties = {
		...HexDevice.properties,
		dimmable: { type: Boolean },
		members: { attribute: false }
	};

	/** Dimmable even without schemas (stories); otherwise read from `brightness` in schemas. */
	declare dimmable: boolean;
	/** Lights of the group, shown as on/off rows in the detail. */
	declare members: Member[];

	constructor() {
		super();
		this.category = 'light';
		this.icon = 'light';
		this.dimmable = false;
		this.members = [];
	}

	get #isDimmable() {
		return this.dimmable || 'brightness' in this.schemas;
	}

	protected watched() {
		return this.#isDimmable ? ['on', 'brightness'] : ['on'];
	}

	#level(): number | undefined {
		const b = this.values.brightness;
		return typeof b === 'number' ? Math.round(b) : undefined;
	}

	protected signal() {
		return this.online && typeof this.values.on === 'boolean' ? (this.values.on ? 'on' : 'off') : undefined;
	}

	/** Dragged or stepped level: a fade (at least 1 %), or off at 0. */
	protected setLevel(value: number) {
		if (!this.#isDimmable) return;
		if (value > 0) this.act('fade', value);
		else if (this.values.on === true) this.act('toggle');
	}

	/** Radial menu: off (l), full (ur), and 30 % (lr) for a dimmable light. */
	protected radial(): RadialItem[] {
		const on = this.values.on === true;
		const off = this.locked || typeof this.values.on !== 'boolean';
		const items: RadialItem[] = [
			{ at: 'l', label: t('turnOff'), icon: 'power', run: () => this.act('toggle'), disabled: off || !on },
			this.#isDimmable
				? { at: 'ur', label: '100 %', icon: 'brightness-7', run: () => this.act('fade', 100), disabled: off }
				: { at: 'ur', label: t('turnOn'), icon: 'lightbulb-on', run: () => this.act('toggle'), disabled: off || on }
		];
		if (this.#isDimmable) items.push({ at: 'lr', label: '30 %', icon: 'brightness-5', run: () => this.act('fade', 30), disabled: off });
		return items;
	}

	/** Real: the brightness when on (full for a plain light), 0 when off; set point: a fade's
	 * brightness, else on (its last level, full) or off. */
	protected gauge(): Gauge | undefined {
		const on = this.values.on;
		if (typeof on !== 'boolean') return undefined;
		const dimmable = this.#isDimmable;
		const level = this.#level();
		const full = dimmable && level ? level : 100;
		const { brightness, on: asked } = this.setpoints ?? {}; // absent before app 0.5.0
		const target = typeof brightness === 'number' ? brightness : typeof asked === 'boolean' ? (asked ? full : 0) : undefined;
		return { real: on ? full : 0, target, percent: dimmable };
	}

	#state(): string {
		if (!this.online) return t('offline');
		const on = this.values.on;
		if (typeof on !== 'boolean') return m.no_value();
		if (!on) return m.light_off();
		const level = this.#level();
		return this.#isDimmable && level !== undefined ? m.light_on_at({ level: `${level} %` }) : m.light_on();
	}

	protected renderDetail() {
		const on = this.values.on === true;
		const level = this.#level() ?? 0;
		const dimmable = this.#isDimmable;
		const controls = html`${dimmable
			? rangeControl({
					id: 'level',
					label: m.brightness(),
					value: level,
					text: `${level} %`,
					min: 1,
					disabled: this.locked,
					change: (v) => this.act('fade', v)
				})
			: nothing}
		${this.members.length
			? html`<div class="ctl">
					<div class="cap">${t('rooms')}</div>
					${this.members.map((r) => html`<hex-row .thing=${r.thing} label=${r.label} ?viewonly=${this.viewonly}></hex-row>`)}
				</div>`
			: nothing}`;
		return detailDialog(
			this.label,
			{
				kicker: dimmable ? m.brightness() : t('state'),
				value: on ? (dimmable ? `${level} %` : t('on')) : t('off'),
				sub: on ? m.light_on() : m.light_off(),
				level: on ? (dimmable ? level : 100) : 0
			},
			this.withHistory(dimmable || this.members.length ? controls : nothing),
			{ label: on ? t('turnOff') : t('turnOn'), run: () => this.act('toggle') },
			this.locked || typeof this.values.on !== 'boolean'
		);
	}

	protected render() {
		const value = this.values.on;
		const on = value === true;
		return this.renderCell(
			on,
			html`<button
				class="hit"
				role="switch"
				aria-checked=${on ? 'true' : 'false'}
				?disabled=${this.locked || (typeof value !== 'boolean' && !this.unreadable)}
				@click=${() => this.act('toggle')}
			>
				${this.renderFace(this.#state())}
			</button>`
		);
	}
}

