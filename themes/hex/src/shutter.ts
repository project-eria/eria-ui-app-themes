import { html } from '/_sdk/eria-widgets.js';
import { HexDevice, type Gauge, type RadialItem } from './base';
import { chips, detailDialog, rangeControl } from './detail';
import { m, t } from './i18n';

/**
 * Shutter (ShutterBasic, ShutterPosition): the tile opens it when closed and
 * closes it otherwise; the detail sets the opening (`setPosition`, step 5 %)
 * and offers Open / Half way / Stop / Close.
 */
export class HexShutter extends HexDevice {
	static properties = { ...HexDevice.properties, positionable: { type: Boolean } };

	/** Has a position even without schemas (stories); otherwise read from `position` in schemas. */
	declare positionable: boolean;

	constructor() {
		super();
		this.category = 'open';
		this.icon = 'shutter';
		this.positionable = false;
	}

	get #hasPosition() {
		return this.positionable || 'position' in this.schemas;
	}

	protected watched() {
		return this.#hasPosition ? ['open', 'position'] : ['open'];
	}

	#position(): number | undefined {
		const p = this.values.position;
		if (typeof p === 'number') return Math.round(p);
		if (typeof this.values.open === 'boolean') return this.values.open ? 100 : 0;
		return undefined;
	}

	protected signal() {
		const p = this.#position();
		if (!this.online || p === undefined) return undefined;
		return p <= 0 ? 'closed' : p >= 100 ? 'open' : 'mid';
	}

	/** Dragged or stepped level: the position, for a shutter that has one. */
	protected setLevel(value: number) {
		if (this.#hasPosition) this.act('setPosition', value);
	}

	/** Radial menu: closed (l), open (ur), half way (lr) with a position, stop (r). */
	protected radial(): RadialItem[] {
		const off = this.locked;
		const items: RadialItem[] = [
			{ at: 'l', label: t('close'), icon: 'window-shutter', run: () => this.act('close'), disabled: off },
			{ at: 'ur', label: t('open'), icon: 'window-shutter-open', run: () => this.act('open'), disabled: off },
			{ at: 'r', label: t('stop'), icon: 'stop', run: () => this.act('stop'), disabled: off }
		];
		if (this.#hasPosition) items.push({ at: 'lr', label: t('half'), icon: 'arrow-collapse-vertical', run: () => this.act('setPosition', 50), disabled: off });
		return items;
	}

	/** Real: the opening; set point: a position asked for, else open (100) or closed (0). */
	protected gauge(): Gauge | undefined {
		const real = this.#position();
		if (real === undefined) return undefined;
		const { position, open } = this.setpoints ?? {}; // absent before app 0.5.0
		const target = typeof position === 'number' ? position : typeof open === 'boolean' ? (open ? 100 : 0) : undefined;
		return { real, target, percent: this.#hasPosition };
	}

	#state(): string {
		if (!this.online) return t('offline');
		const p = this.#position();
		if (p === undefined) return m.no_value();
		if (p <= 0) return m.shutter_closed();
		if (p >= 100) return m.shutter_open();
		return m.shutter_open_at({ level: `${p} %` });
	}

	protected renderDetail() {
		const p = this.#position() ?? 0;
		const off = this.locked || this.#position() === undefined;
		const controls = html`${this.#hasPosition
			? rangeControl({
					id: 'position',
					label: m.opening(),
					value: p,
					text: `${p} %`,
					step: 5,
					disabled: off,
					change: (v) => this.act('setPosition', v)
				})
			: html``}
		${chips(
			[
				{ label: t('open'), run: () => this.act('open') },
				...(this.#hasPosition ? [{ label: t('half'), run: () => this.act('setPosition', 50) }] : []),
				{ label: t('stop'), run: () => this.act('stop') },
				{ label: t('close'), run: () => this.act('close') }
			],
			this.locked
		)}`;
		return detailDialog(this.label, { kicker: m.opening(), value: `${p} %`, sub: this.#state(), level: p }, this.withHistory(controls));
	}

	protected render() {
		const p = this.#position();
		const open = (p ?? 0) > 0;
		return this.renderCell(
			open,
			html`<button class="hit" ?disabled=${this.locked || (p === undefined && !this.unreadable)} @click=${() => this.act(open ? 'close' : 'open')}>
				${this.renderFace(this.#state())}<span class="vh">, ${open ? t('closeVerb') : t('openVerb')}</span>
			</button>`
		);
	}
}
