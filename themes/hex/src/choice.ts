import { css, html, nothing, type PropertyValues } from '/_sdk/eria-widgets.js';
import { HexDevice, hexFrame } from './base';
import { t } from './i18n';
import { flowerPlace, petalOffset, petalStyles, type FlowerPlace } from './petals';

/** A value offered by the app (`choices`, from the property's schema and the element's edits). */
export type HexChoiceItem = { value: unknown; label: string };

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Choice among given values (heating mode, alarm zones…), drawn as a hexagon
 * that shows the current value. Activated, the values unfold as petals around
 * it (as the group of links): with a single choice, choosing one sends it and
 * folds them; with `multiple`, each petal switches its value on or off and
 * « Fermer » in the center folds them. Every choice is sent at once.
 * Petals are toggle buttons (`aria-pressed`) in a modal dialog named by the
 * element; the chosen ones are lit in the category color and say « Choisi ».
 */
export class HexChoice extends HexDevice {
	static properties = {
		...HexDevice.properties,
		choices: { attribute: false },
		multiple: { type: Boolean },
		open: { type: Boolean, reflect: true },
		_place: { state: true }
	};

	static styles = [
		...HexDevice.styles,
		petalStyles,
		css`
			.petal .on .frame polygon {
				fill: color-mix(in oklab, var(--cat) 18%, var(--eria-hex-surface, Canvas));
				stroke: var(--cat);
				stroke-width: 3px;
			}
			.petal .on .glyph {
				color: var(--cat);
			}
			.center .frame polygon {
				fill: color-mix(in oklab, var(--cat) 10%, var(--eria-hex-surface, Canvas));
				stroke: var(--cat);
				stroke-width: 3px;
			}
			.center .glyph {
				color: var(--cat);
			}
			.petal .hit:disabled {
				cursor: default;
			}
		`
	];

	declare choices: HexChoiceItem[];
	declare multiple: boolean;
	declare open: boolean;
	declare _place: FlowerPlace | null;

	constructor() {
		super();
		this.choices = [];
		this.multiple = false;
		this.open = false;
		this._place = null;
		this.category = 'mood';
		this.icon = 'mood';
	}

	connectedCallback() {
		super.connectedCallback();
		addEventListener('resize', this.#measure);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		removeEventListener('resize', this.#measure);
	}

	get #dialog() {
		return this.renderRoot.querySelector<HTMLDialogElement>('dialog.choices');
	}

	#chosen(): unknown[] {
		const value = this.values[this.property!];
		if (this.multiple) return Array.isArray(value) ? value : [];
		return value === undefined ? [] : [value];
	}

	#state(): string {
		if (!this.online) return t('offline');
		const chosen = this.#chosen();
		const labels = this.choices.filter((c) => chosen.some((v) => same(v, c.value))).map((c) => c.label);
		if (this.values[this.property!] === undefined) return '—';
		if (labels.length === 0) return t('choiceNone');
		if (labels.length === 1) return labels[0];
		return t('choiceMany', { n: labels.length });
	}

	#measure = () => {
		if (!this.open) return;
		this._place = flowerPlace(this.renderRoot.querySelector('.cell')!.getBoundingClientRect(), this.choices.length);
	};

	#unfold = () => {
		this.open = true;
		this.#measure();
	};

	#fold = () => this.#dialog?.close();

	#closed = () => {
		this.open = false;
		this.renderRoot.querySelector<HTMLElement>('.cell > .hit')?.focus();
	};

	#outside = (e: MouseEvent) => {
		if (e.target === e.currentTarget) this.#fold();
	};

	#pick(choice: HexChoiceItem, on: boolean) {
		const chosen = this.#chosen();
		const next = this.multiple
			? this.choices.filter((c) => (same(c.value, choice.value) ? !on : chosen.some((v) => same(v, c.value)))).map((c) => c.value)
			: choice.value;
		this.run(() => this.thing!.write(this.property!, next));
		if (!this.multiple) this.#fold();
	}

	protected updated(changed: PropertyValues<this>) {
		super.updated(changed);
		const dialog = this.#dialog;
		if (changed.has('open') && dialog && this.open && !dialog.open) dialog.showModal();
	}

	#flower() {
		const p = this._place;
		if (!this.open || !p) return nothing;
		const chosen = this.#chosen();
		const n = this.choices.length;
		return html`${this.choices.map((c, i) => {
				const on = chosen.some((v) => same(v, c.value));
				const { x, y } = petalOffset(i, n, p);
				return html`<div class="petal" style="left:${p.x + x}px;top:${p.y + y}px;--s:${p.size}px;--fx:${-x}px;--fy:${-y}px;--i:${i}">
					<div class="cell ${on ? 'on' : ''}">
						${hexFrame()}
						<button class="hit" aria-pressed=${on ? 'true' : 'false'} ?autofocus=${i === 0} ?disabled=${this.locked} @click=${() => this.#pick(c, on)}>
							<span class="label">${c.label}</span>
							${on ? html`<span class="state" aria-hidden="true">${t('picked')}</span>` : nothing}
						</button>
					</div>
				</div>`;
			})}
			<div class="petal center" style="left:${p.x}px;top:${p.y}px;--s:${p.size}px">
				<div class="cell">
					${hexFrame()}
					<button class="hit" @click=${this.#fold}>
						<hex-icon class="glyph" name=${this.icon || nothing}></hex-icon>
						<span class="label">${this.label}</span>
						<span class="state">${t('close')}</span>
					</button>
				</div>
			</div>`;
	}

	protected render() {
		const chosen = this.#chosen();
		const lit = this.multiple ? chosen.length > 0 : false;
		const state = this.#state();
		return html`${this.renderCell(
				lit,
				html`<button
					class="hit"
					aria-haspopup="dialog"
					aria-expanded=${this.open ? 'true' : 'false'}
					?disabled=${!this.online || this.values[this.property!] === undefined || this.choices.length === 0}
					@click=${this.#unfold}
				>
					<hex-icon class="glyph" name=${this.icon || nothing}></hex-icon>
					<span class="label">${this.label}</span>
					<span class="state">${state}</span>
					${this.viewonly ? html`<hex-icon class="lock" name="lock"></hex-icon>` : nothing}
				</button>`
			)}
			<dialog class="choices" aria-label=${this.label} @close=${this.#closed} @click=${this.#outside}>${this.#flower()}</dialog>`;
	}
}
