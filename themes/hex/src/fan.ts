import { html } from '/_sdk/eria-widgets.js';
import { HexDevice } from './base';
import { detailDialog, hexChoices, switchRow } from './detail';
import { t } from './i18n';

/**
 * Ventilation (VMC). No ERIA capability yet: the property and action names are
 * provisional, to align with the Thing description of the VMC (Helios on ESP32):
 * properties `speed` (1–4), `boost` (boolean), `boostRemaining` (minutes),
 * `humidity` (%), `filterDays`; actions `setSpeed` (1–4) and `toggleBoost`.
 * The tile switches the boost; the detail sets the speed.
 */
export class HexFan extends HexDevice {
	constructor() {
		super();
		this.category = 'air';
		this.icon = 'air';
	}

	protected watched() {
		return ['speed', 'boost', 'boostRemaining', 'humidity', 'filterDays'];
	}

	#num(name: string): number | undefined {
		const v = this.values[name];
		return typeof v === 'number' ? Math.round(v) : undefined;
	}

	#state(): string {
		if (!this.online) return t('offline');
		if (this.values.boost === true) return t('boostLeft', { n: this.#num('boostRemaining') ?? 30 });
		const speed = this.#num('speed');
		return speed === undefined ? '' : t('speedN', { n: speed });
	}

	protected renderDetail() {
		const boost = this.values.boost === true;
		const speed = this.#num('speed') ?? 0;
		const humidity = this.#num('humidity');
		const filter = this.#num('filterDays');
		const controls = html`<div class="ctl">
				<div class="cap" id="speed-caption">${t('speed')}</div>
				${hexChoices(
					[1, 2, 3, 4].map((n) => ({
						text: String(n),
						label: t('speedN', { n }),
						pressed: !boost && speed === n,
						run: () => this.act('setSpeed', n)
					})),
					this.locked
				)}
			</div>
			${switchRow(t('boost'), boost, () => this.act('toggleBoost'), this.locked)}
			<div class="ctl">
				${humidity === undefined ? '' : html`<p class="muted">${t('humidity', { n: humidity })}</p>`}
				${filter === undefined ? '' : html`<p class="muted">${t('filter', { n: filter })}</p>`}
			</div>`;
		return detailDialog(
			this.label,
			{
				kicker: t('speed'),
				value: boost ? 'Boost' : String(speed || '–'),
				sub: boost ? t('boostLeft', { n: this.#num('boostRemaining') ?? 30 }) : humidity === undefined ? '' : t('humidity', { n: humidity }),
				level: boost ? 100 : speed * 25
			},
			this.withHistory(controls)
		);
	}

	protected render() {
		const boost = this.values.boost;
		const on = boost === true;
		return this.renderCell(
			on,
			html`<button
				class="hit"
				role="switch"
				aria-checked=${on ? 'true' : 'false'}
				?disabled=${this.locked || typeof boost !== 'boolean'}
				@click=${() => this.act('toggleBoost')}
			>
				${this.renderFace(this.#state())}
			</button>`
		);
	}
}
