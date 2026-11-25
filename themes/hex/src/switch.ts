import { html, nothing } from '/_sdk/eria-widgets.js';
import { HexDevice, type Gauge, type RadialItem } from './base';
import { detailDialog } from './detail';
import { m, t } from './i18n';

/**
 * On/off hexagon (boiler, socket, any writable boolean property): follows a
 * boolean property (`on` by default); activation invokes `action` when one is
 * set (`toggle` by default for a device), or writes the opposite value when
 * the app gives it a single property (a property element: `schema` is set).
 * Pattern: `button role="switch"` (A11Y-DECISIONS, On/off control).
 */
export class HexSwitch extends HexDevice {
	static properties = { ...HexDevice.properties, action: {} };

	/** Action invoked on activation. */
	declare action: string;

	constructor() {
		super();
		this.property = 'on';
		this.action = 'toggle';
		this.category = 'mood';
		this.icon = 'mood';
	}

	/** A property element writes its value; a device runs its action. */
	#flip(on: boolean) {
		if (this.schema?.type === 'boolean') this.guard(() => this.thing!.write(this.property!, !on));
		else this.act(this.action);
	}

	protected signal() {
		const value = this.values[this.property ?? 'on'];
		return this.online && typeof value === 'boolean' ? (value ? 'on' : 'off') : undefined;
	}

	/** Radial menu: off (l), on (ur). */
	protected radial(): RadialItem[] {
		const value = this.values[this.property ?? 'on'];
		const off = this.locked || typeof value !== 'boolean';
		return [
			{ at: 'l', label: t('deactivate'), icon: 'power', run: () => this.#flip(true), disabled: off || value === false },
			{ at: 'ur', label: t('activate'), icon: 'power-on', run: () => this.#flip(false), disabled: off || value === true }
		];
	}

	/** On = full, off = empty; the set point is the value asked for (a write, or toggle's opposite). */
	protected gauge(): Gauge | undefined {
		const name = this.property ?? 'on';
		const value = this.values[name];
		if (typeof value !== 'boolean') return undefined;
		const asked = this.setpoints?.[name]; // absent before app 0.5.0
		return { real: value ? 100 : 0, target: typeof asked === 'boolean' ? (asked ? 100 : 0) : undefined, percent: false };
	}

	#state(value: unknown): string {
		if (!this.online) return t('offline');
		if (typeof value !== 'boolean') return m.no_value();
		if (this.category === 'light') return value ? m.light_on() : m.light_off();
		return value ? t('on') : t('off');
	}

	/** Generic detail: the state, and Activate / Deactivate. */
	protected renderDetail() {
		const value = this.values[this.property ?? 'on'];
		const on = value === true;
		return detailDialog(
			this.label,
			{ kicker: t('state'), value: on ? t('on') : t('off'), sub: this.#state(value), level: on ? 100 : 0 },
			nothing,
			{ label: on ? t('deactivate') : t('activate'), run: () => this.#flip(on) },
			this.locked || typeof value !== 'boolean'
		);
	}

	protected render() {
		const value = this.values[this.property ?? 'on'];
		const on = value === true;
		return this.renderCell(
			on,
			html`<button
				class="hit"
				role="switch"
				aria-checked=${on ? 'true' : 'false'}
				?disabled=${this.locked || typeof value !== 'boolean' || (this.schema?.type === 'boolean' && this.schema.readOnly === true)}
				@click=${() => this.#flip(on)}
			>
				${this.renderFace(this.#state(value))}
			</button>`
		);
	}
}
