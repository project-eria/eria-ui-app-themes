import { css, html, nothing, type PropertyValues } from '/_sdk/eria-widgets.js';
import { HexDevice, hexFrame } from './base';
import { t } from './i18n';
import { flowerPlace, petalOffset, petalStyles, type FlowerPlace } from './petals';

/** A value offered by the app (`choices`, from the property's schema and the element's edits). */
export type HexChoiceItem = { value: unknown; label: string; icon?: string };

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
			/* Active contexts as tags, in the hexagon (reading). */
			.tags {
				display: flex;
				flex-direction: column;
				align-items: center;
				gap: 0.2rem;
				margin-block-start: 0.15rem;
			}
			.tag {
				display: inline-flex;
				align-items: center;
				gap: 0.25rem;
				max-inline-size: 100%;
				padding: 0.1rem 0.45rem;
				border: 1px solid var(--cat);
				border-radius: 999px;
				background: color-mix(in oklab, var(--cat) 22%, var(--eria-hex-surface, Canvas));
				color: var(--eria-ink, CanvasText);
				font-size: max(0.75rem, 8cqi);
				font-weight: 600;
				line-height: 1.2;
				white-space: nowrap;
			}
			.tag span {
				overflow: hidden;
				text-overflow: ellipsis;
			}
			.tag hex-icon {
				inline-size: 1.1em;
				block-size: 1.1em;
				color: var(--cat);
			}
		`
	];

	declare choices: HexChoiceItem[];
	declare multiple: boolean;
	declare open: boolean;
	declare _place: FlowerPlace | null;
	/** The person's rights on the Thing (the app gives them): `read` names the readable properties. */
	declare can: { read?: string[] } | undefined;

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

	/** A Thing that tells its active values (manager-contexts' `actives`: the
	 * chosen ones and those set by automations), when the person may read it. */
	get #withActives() {
		return this.multiple && !!this.can?.read?.includes('actives');
	}

	protected watched(): string[] {
		return this.#withActives ? [...super.watched(), 'actives'] : super.watched();
	}

	/** The choices active right now: the choices only, the others have no name. */
	#activeChoices(): HexChoiceItem[] | undefined {
		const actives = this.values.actives;
		if (!this.#withActives || !Array.isArray(actives)) return undefined;
		return this.choices.filter((c) => actives.some((v) => same(v, c.value)));
	}

	#activeLabels(): string[] | undefined {
		return this.#activeChoices()?.map((c) => c.label);
	}

	/** The active ones as tags (three at most, then « +n »): seen at a glance. */
	#tags(active: HexChoiceItem[]) {
		const shown = active.slice(0, 3);
		// Spans: a button holds phrasing content only.
		return html`<span class="tags">
			${shown.map((c) => html`<span class="vh">, </span><span class="tag">${c.icon ? html`<hex-icon name=${c.icon}></hex-icon>` : nothing}<span>${c.label}</span></span>`)}
			${active.length > 3 ? html`<span class="vh">, </span><span class="tag"><span>+${active.length - 3}</span></span>` : nothing}
		</span>`;
	}

	#chosen(): unknown[] {
		const value = this.values[this.property!];
		if (this.multiple) return Array.isArray(value) ? value : [];
		return value === undefined ? [] : [value];
	}

	#state(): string {
		if (!this.online) return t('offline');
		const active = this.#activeLabels();
		if (active) {
			// « Absents · Invités », then « +n » beyond two: the hexagon is small.
			if (active.length === 0) return t('choiceNone');
			const shown = active.slice(0, 2).join(' · ');
			return active.length > 2 ? `${shown} +${active.length - 2}` : shown;
		}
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
				// Contexts: « Actif » for each active one (chosen, or set by an automation).
				const actives = this.#withActives && Array.isArray(this.values.actives) ? (this.values.actives as unknown[]) : undefined;
				const mark = actives ? (actives.some((v) => same(v, c.value)) ? t('active') : '') : on ? t('picked') : '';
				const { x, y } = petalOffset(i, n, p);
				return html`<div class="petal" style="left:${p.x + x}px;top:${p.y + y}px;--s:${p.size}px;--fx:${-x}px;--fy:${-y}px;--i:${i}">
					<div class="cell ${on ? 'on' : ''}">
						${hexFrame()}
						<button class="hit" aria-pressed=${on ? 'true' : 'false'} ?autofocus=${i === 0} ?disabled=${this.locked} @click=${() => this.#pick(c, on)}>
							${c.icon ? html`<hex-icon class="glyph" name=${c.icon}></hex-icon>` : nothing}
							<span class="label">${c.label}</span>
							${mark ? html`<span class="state" aria-hidden=${actives ? 'false' : 'true'}>${mark}</span>` : nothing}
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
		const lit = this.multiple ? (this.#activeLabels() ?? chosen).length > 0 : false;
		const state = this.#state();
		const active = this.online ? this.#activeChoices() : undefined;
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
					<!-- With tags, the name is only read (room for the tags). -->
					<span class=${active?.length ? 'vh' : 'label'}>${this.label}</span>
					${active?.length ? this.#tags(active) : html`<span class="state">${this.shownState(state)}</span>`}
					${this.viewonly ? html`<hex-icon class="lock" name="lock"></hex-icon>` : nothing}
				</button>`
			)}
			<dialog class="choices" aria-label=${this.label} @close=${this.#closed} @click=${this.#outside}>${this.#flower()}</dialog>`;
	}
}
