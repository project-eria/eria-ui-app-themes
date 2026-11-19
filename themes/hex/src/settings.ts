import { LitElement, css, html, nothing, svg, widget, type ThemeElement } from '/_sdk/eria-widgets.js';
import { HEX_POINTS, HEX_VIEWBOX } from './geometry';
import { t, type TextKey } from './i18n';

/** A choice's value with its edits, as the app gives them (THEMES.md `choiceRows`). */
type ChoiceRow = { value: unknown; label: string; name: string; hidden: boolean; icon: string };
import { panelStyles } from './panel';
import { catalogNames } from './icon';

/** Catalogue icons shown at once: the search narrows them. */
const ICON_RESULTS = 60;

type Tab = 'look' | 'show' | 'room' | 'content';

const CATEGORIES: [string, TextKey][] = [
	['', 'sAuto'],
	['light', 'catLight'],
	['heat', 'catHeat'],
	['air', 'catAir'],
	['open', 'catOpen'],
	['secu', 'catSecu'],
	['energy', 'catEnergy'],
	['mood', 'catMood']
];
const ICONS: [string, TextKey][] = [
	['', 'sAuto'],
	['light', 'icLight'],
	['heat', 'icHeat'],
	['air', 'icAir'],
	['shutter', 'icShutter'],
	['door', 'icDoor'],
	['lock', 'icLock'],
	['alarm', 'icAlarm'],
	['energy', 'icEnergy'],
	['mood', 'icMood'],
	['home', 'icHome'],
	['arrow', 'icArrow']
];
const LAYERS: [string, TextKey][] = [
	['', 'layerNone'],
	['suspension', 'layerSuspension'],
	['lampadaire', 'layerLampadaire'],
	['volet', 'layerVolet']
];
const PLACES: [string, TextKey][] = [
	['room', 'placeRoom'],
	['bar', 'placeBar']
];

/**
 * Hex's own settings panel of an element (PLAN, « Réglages d'un élément,
 * variante Hex »): full screen, the live widget on the left, tabs on the right
 * (Apparence, Affichage, Page Pièce, Contenu when it has one). Every change is
 * sent at once (`eria-element-set`); « Retirer » sends `eria-element-remove`.
 */
export class HexSettings extends LitElement {
	static properties = {
		element: { attribute: false },
		pages: { attribute: false },
		page: { attribute: false },
		tab: { state: true },
		name: { state: true },
		confirm: { state: true },
		iconQuery: { state: true },
		choiceIconFor: { state: true }
	};

	static styles = [
		panelStyles,
		css`
			dialog[open] {
				grid-template: auto 1fr auto / minmax(16rem, 2fr) 3fr;
			}
			.preview {
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				gap: 1.25rem;
				padding: 1rem 2.5rem;
			}
			.preview .widget {
				--eria-hex-size: min(18rem, 28vw);
			}
			.preview .dimmed {
				opacity: 0.45;
			}
			.preview p {
				margin: 0;
				text-align: center;
			}
			.side {
				display: flex;
				flex-direction: column;
				min-block-size: 0;
				padding: 0 2.5rem 0 2.5rem;
				border-inline-start: 1px solid color-mix(in oklab, var(--eria-line, GrayText) 40%, transparent);
			}
			[role='tablist'] {
				display: flex;
				flex-wrap: wrap;
				gap: 0.5rem;
				border-block-end: 1px solid color-mix(in oklab, var(--eria-line, GrayText) 50%, transparent);
			}
			[role='tab'] {
				min-block-size: 3rem;
				padding: 0 1.125rem;
				border: 0;
				border-block-end: 3px solid transparent;
				margin-block-end: -1px;
				background: none;
				font-size: 1rem;
				cursor: pointer;
			}
			[role='tab'][aria-selected='true'] {
				border-block-end-color: var(--eria-accent, Highlight);
				font-weight: 700;
			}
			[role='tabpanel'] {
				flex: 1;
				overflow-y: auto;
				display: flex;
				flex-direction: column;
				gap: 1.75rem;
				padding: 1.5rem 0.25rem 1.5rem 0;
			}
			section,
			fieldset {
				display: flex;
				flex-direction: column;
				gap: 0.625rem;
				margin: 0;
				padding: 0;
				border: 0;
				min-inline-size: 0;
			}
			h3,
			legend,
			.label {
				margin: 0;
				padding: 0;
				font-size: 1rem;
				font-weight: 700;
			}
			.text {
				block-size: 2.875rem;
				box-sizing: border-box;
				padding: 0 0.875rem;
				border: 1.5px solid var(--eria-line, GrayText);
				border-radius: 0.625rem;
				background: color-mix(in oklab, var(--eria-surface, Canvas) 85%, transparent);
			}
			.row {
				display: flex;
				flex-wrap: wrap;
				gap: 0.375rem;
			}
			.swatch {
				display: flex;
				flex-direction: column;
				align-items: center;
				gap: 0.25rem;
				inline-size: 4.5rem;
				padding: 0.375rem 0;
				border: 1.5px solid transparent;
				border-radius: 0.625rem;
				background: none;
				font-size: 0.8125rem;
				line-height: 1.2;
				cursor: pointer;
			}
			.swatch svg {
				inline-size: 2rem;
				overflow: visible;
			}
			.swatch polygon {
				fill: color-mix(in oklab, var(--c) 18%, var(--eria-surface, Canvas));
				stroke: var(--c);
				stroke-width: 2.5px;
				vector-effect: non-scaling-stroke;
			}
			.swatch[aria-pressed='true'],
			.pick[aria-pressed='true'] {
				border-color: var(--eria-accent, Highlight);
				background: color-mix(in oklab, var(--eria-accent, Highlight) 14%, transparent);
				font-weight: 700;
			}
			.pick {
				display: grid;
				place-items: center;
				inline-size: 3rem;
				block-size: 3rem;
				border: 1.5px solid var(--eria-line, GrayText);
				border-radius: 0.625rem;
				background: none;
				font-size: 0.75rem;
				font-weight: 700;
				cursor: pointer;
			}
			.pick hex-icon {
				font-size: 1.125rem;
			}
			.pill {
				display: inline-flex;
				align-items: center;
				gap: 0.5rem;
				min-block-size: 2.75rem;
				padding: 0 1rem;
				border: 1.5px solid var(--eria-line, GrayText);
				border-radius: 1.375rem;
				font-weight: 600;
				cursor: pointer;
			}
			.pill:has(:checked) {
				border-color: var(--eria-accent, Highlight);
				background: color-mix(in oklab, var(--eria-accent, Highlight) 14%, transparent);
			}
			.pill input,
			.check input {
				margin: 0;
				inline-size: 1.125rem;
				block-size: 1.125rem;
				accent-color: var(--eria-accent);
			}
			.check {
				display: flex;
				align-items: center;
				gap: 0.75rem;
				min-block-size: 2.75rem;
				cursor: pointer;
			}
			.pages {
				display: flex;
				flex-direction: column;
				gap: 0.25rem;
				margin: 0;
				padding: 0;
				list-style: none;
			}
			.pages li {
				display: flex;
				align-items: center;
				gap: 0.5rem;
			}
			.pages .check {
				flex: 1;
			}
.values {
				display: flex;
				flex-direction: column;
				gap: 0.75rem;
				margin: 0;
				padding: 0;
				list-style: none;
			}
			.values li {
				display: flex;
				flex-direction: column;
				gap: 0.625rem;
			}
			.value {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				gap: 0.5rem;
			}
			.value .text {
				flex: 1 1 10rem;
				min-inline-size: 0;
			}
			.arrow {
				inline-size: 2.75rem;
				block-size: 2.75rem;
				border: 1.5px solid var(--eria-line, GrayText);
				border-radius: 0.5rem;
				background: none;
				cursor: pointer;
			}
			.arrow[aria-disabled='true'] {
				opacity: 0.45;
				cursor: default;
			}
			footer {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				gap: 0.75rem;
			}
			.btn {
				min-block-size: 2.875rem;
				padding: 0 1.25rem;
				border: 1.5px solid var(--eria-line, GrayText);
				border-radius: 1.4375rem;
				background: none;
				font-weight: 600;
				cursor: pointer;
			}
			.danger {
				border-color: var(--eria-danger, #ff9b9b);
				color: var(--eria-danger, #ff9b9b);
				font-weight: 700;
			}
			.danger.solid {
				background: var(--eria-danger, #ff9b9b);
				color: #1a0b0b;
			}
			.done {
				margin-inline-start: auto;
				border: 0;
				background: var(--eria-accent, ButtonFace);
				color: var(--eria-lit-ink, ButtonText);
				font-weight: 700;
			}
			@media (forced-colors: active) {
				.swatch polygon {
					fill: Canvas;
					stroke: CanvasText;
				}
			}
			@media (max-width: 48rem) {
				dialog[open] {
					grid-template: auto auto 1fr auto / 1fr;
				}
				.preview .widget {
					--eria-hex-size: 9rem;
				}
				.side {
					padding: 0 1rem;
					border: 0;
				}
			}
		`
	];

	declare element: ThemeElement | undefined;
	declare pages: { id: string; title: string }[];
	declare page: { id: string; title: string } | undefined;
	declare tab: Tab;
	/** The name being typed (sent at each keystroke, kept here so the field never lags). */
	declare name: string;
	declare confirm: boolean;
	/** The icon search (Material Design). */
	declare iconQuery: string;
	/** The choice value whose icon is being picked (its JSON), in the Contenu tab. */
	declare choiceIconFor: string | null;

	/** The preview's widget, kept while the panel is open: a new one would follow its Thing anew. */
	#preview: HTMLElement | undefined;
	#refocus: string | null = null;

	constructor() {
		super();
		this.pages = [];
		this.tab = 'look';
		this.name = '';
		this.confirm = false;
		this.iconQuery = '';
		this.choiceIconFor = null;
	}

	/** Opens the panel for the current `element`. */
	async show() {
		this.tab = 'look';
		this.name = this.element?.label ?? '';
		this.confirm = false;
		this.iconQuery = '';
		this.choiceIconFor = null;
		this.#preview = undefined;
		await this.updateComplete;
		this.renderRoot.querySelector('dialog')!.showModal();
		this.renderRoot.querySelector<HTMLElement>('h2')!.focus();
	}

	#close() {
		this.renderRoot.querySelector('dialog')?.close();
	}

	#set(changes: { label?: string; hidden?: boolean; options?: Record<string, unknown> }) {
		this.dispatchEvent(new CustomEvent('eria-element-set', { detail: { element: this.element!.id, ...changes }, bubbles: true, composed: true }));
	}

	#remove() {
		this.dispatchEvent(new CustomEvent('eria-element-remove', { detail: { element: this.element!.id }, bubbles: true, composed: true }));
		this.#close();
	}

	#option(key: string) {
		return this.element?.options?.[key];
	}

	get #isGroup() {
		return this.element?.type === 'app' && this.element.spec?.tag === 'hex-nav-group';
	}
	get #isChoice() {
		return Array.isArray(this.element?.spec?.props.choices) && !this.#isGroup;
	}
	get #tabs(): [Tab, TextKey][] {
		const tabs: [Tab, TextKey][] = [
			['look', 'sTabLook'],
			['show', 'sTabShow'],
			['room', 'sTabRoom']
		];
		if (this.#isGroup || this.#isChoice) tabs.push(['content', 'sTabContent']);
		return tabs;
	}

	/** Tabs: arrows, Home and End move between them and show their panel. */
	#onTabKey(e: KeyboardEvent) {
		const ids = this.#tabs.map(([id]) => id);
		const i = ids.indexOf(this.tab);
		const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1 }[e.key];
		if (next === undefined) return;
		e.preventDefault();
		this.tab = ids[(next + ids.length) % ids.length];
		this.#refocus = `tab-${this.tab}`;
	}

	protected updated() {
		if (!this.#refocus) return;
		this.renderRoot.querySelector<HTMLElement>(`#${this.#refocus}`)?.focus();
		this.#refocus = null;
	}

	#previewOf(e: ThemeElement) {
		if (!e.spec) return nothing;
		if (this.#preview?.localName === e.spec.tag) Object.assign(this.#preview, e.spec.props);
		else this.#preview = widget(e);
		return html`<div class=${e.hidden ? 'widget dimmed' : 'widget'} inert>${this.#preview}</div>`;
	}

	#look(e: ThemeElement) {
		const category = String(this.#option('category') ?? '');
		const icon = String(this.#option('icon') ?? '');
		return html`<section>
				<label class="label" for="s-name">${t('sName')}</label>
				<input
					id="s-name"
					class="text"
					autocomplete="off"
					.value=${this.name}
					placeholder=${e.deviceName ?? ''}
					aria-describedby="s-name-hint"
					@input=${(ev: Event) => {
						this.name = (ev.target as HTMLInputElement).value;
						this.#set({ label: this.name });
					}}
				/>
				<span id="s-name-hint" class="muted">${t('sNameHint', { name: e.deviceName ?? '' })}</span>
			</section>
			<fieldset>
				<legend>${t('sColor')}</legend>
				<div class="row">
					${CATEGORIES.map(
						([id, key]) => html`<button
							class="swatch"
							aria-pressed=${category === id ? 'true' : 'false'}
							style="--c:${id ? `var(--eria-cat-${id})` : 'var(--eria-line)'}"
							@click=${() => this.#set({ options: { category: id } })}
						>
							<svg viewBox=${HEX_VIEWBOX} aria-hidden="true">${svg`<polygon points=${HEX_POINTS} />`}</svg>${t(key)}
						</button>`
					)}
				</div>
			</fieldset>
			<fieldset>
				<legend>${t('sIcon')}</legend>
				${this.#iconPicker(icon, (id) => this.#set({ options: { icon: id } }))}
			</fieldset>`;
	}

	#iconButton(current: string, id: string, label: string, pick: (icon: string) => void) {
		return html`<button class="pick" aria-pressed=${current === id ? 'true' : 'false'} title=${label} @click=${() => pick(id)}>
			${id ? html`<hex-icon name=${id}></hex-icon>` : html`<span aria-hidden="true">Auto</span>`}<span class="vh">${label}</span>
		</button>`;
	}

	/** The theme's icons, then the Material Design catalogue searched by its English names (the chosen one first). */
	#iconPicker(current: string, pick: (icon: string) => void) {
		const q = this.iconQuery.trim().toLowerCase();
		const found = q ? catalogNames.filter((n) => n.includes(q)) : [];
		const shown = found.slice(0, ICON_RESULTS);
		const chosen = catalogNames.includes(current) && !shown.includes(current) ? [current] : [];
		return html`<div class="row">${ICONS.map(([id, key]) => this.#iconButton(current, id, t(key), pick))}</div>
			<label class="label" for="s-icon-search">${t('sIconSearch')}</label>
			<input
				id="s-icon-search"
				class="text"
				type="search"
				autocomplete="off"
				.value=${this.iconQuery}
				aria-describedby="s-icon-count"
				@input=${(ev: Event) => (this.iconQuery = (ev.target as HTMLInputElement).value)}
			/>
			<p id="s-icon-count" class="muted" role="status">
				${q ? t(found.length > ICON_RESULTS ? 'sIconMany' : 'sIconFound', { n: found.length, max: ICON_RESULTS }) : t('sIconHint')}
			</p>
			${chosen.length || shown.length ? html`<div class="row">${[...chosen, ...shown].map((n) => this.#iconButton(current, n, n, pick))}</div>` : nothing}`;
	}

	#show(e: ThemeElement) {
		return html`<section>
			<label class="check">
				<input type="checkbox" .checked=${!!e.hidden} aria-describedby="s-hide-hint" @change=${(ev: Event) => this.#set({ hidden: (ev.target as HTMLInputElement).checked })} />
				${t('sHide')}
			</label>
			<span id="s-hide-hint" class="muted">${t('sHideHint')}</span>
		</section>`;
	}

	#radios(name: string, key: string, legend: TextKey, choices: [string, TextKey][], fallback: string) {
		const value = String(this.#option(key) ?? fallback);
		return html`<fieldset>
			<legend>${t(legend)}</legend>
			<div class="row">
				${choices.map(
					([id, label]) => html`<label class="pill">
						<input type="radio" name=${name} .checked=${value === id} @change=${() => this.#set({ options: { [key]: id } })} />${t(label)}
					</label>`
				)}
			</div>
		</fieldset>`;
	}

	#room() {
		return html`${this.#radios('layer', 'layer', 'sLayer', LAYERS, '')}${this.#radios('zone', 'zone', 'sPlace', PLACES, 'room')}`;
	}

	/** The pages of a group: the chosen ones first, in their order, then the others. */
	#group() {
		const chosen = (Array.isArray(this.#option('pages')) ? (this.#option('pages') as string[]) : []).filter((id) => this.pages.some((p) => p.id === id));
		const others = this.pages.filter((p) => p.id !== this.page?.id && !chosen.includes(p.id)).map((p) => p.id);
		const rows = [...chosen, ...others].map((id) => ({ id, title: this.pages.find((p) => p.id === id)!.title, on: chosen.includes(id) }));
		const save = (pages: string[]) => this.#set({ options: { pages } });
		const move = (id: string, by: number) => {
			const i = chosen.indexOf(id);
			const j = i + by;
			if (i < 0 || j < 0 || j >= chosen.length) return;
			const next = [...chosen];
			[next[i], next[j]] = [next[j], next[i]];
			save(next);
			this.#refocus = `${by < 0 ? 'up' : 'down'}-${CSS.escape(id)}`;
		};
		return html`<fieldset>
			<legend>${t('sGroup')}</legend>
			<span class="muted">${t('sGroupHint')}</span>
			<ul class="pages">
				${rows.map(
					(r) => html`<li>
						<label class="check">
							<input type="checkbox" .checked=${r.on} @change=${(ev: Event) => save((ev.target as HTMLInputElement).checked ? [...chosen, r.id] : chosen.filter((x) => x !== r.id))} />
							${r.title}
						</label>
						${r.on
							? html`<button id="up-${r.id}" class="arrow" aria-label=${t('sUp', { name: r.title })} aria-disabled=${chosen.indexOf(r.id) === 0 ? 'true' : 'false'} @click=${() => move(r.id, -1)}>↑</button>
									<button
										id="down-${r.id}"
										class="arrow"
										aria-label=${t('sDown', { name: r.title })}
										aria-disabled=${chosen.indexOf(r.id) === chosen.length - 1 ? 'true' : 'false'}
										@click=${() => move(r.id, 1)}
									>
										↓
									</button>`
							: nothing}
					</li>`
				)}
			</ul>
		</fieldset>`;
	}

	#content() {
		if (this.#isGroup) return this.#group();
		return this.#choiceValues();
	}

	/** A choice's values (contexts…): for each one its icon, name, shown or hidden, and order. */
	#choiceValues() {
		const rows = (this.element?.spec?.props.choiceRows ?? []) as ChoiceRow[];
		const save = (next: ChoiceRow[]) =>
			this.#set({
				options: {
					choices: next.map((r) => ({ value: r.value, ...(r.name.trim() ? { label: r.name.trim() } : {}), ...(r.hidden ? { hidden: true } : {}), ...(r.icon ? { icon: r.icon } : {}) }))
				}
			});
		const change = (i: number, patch: Partial<ChoiceRow>) => save(rows.map((r, k) => (k === i ? { ...r, ...patch } : r)));
		const move = (i: number, by: number) => {
			const j = i + by;
			if (j < 0 || j >= rows.length) return;
			const next = [...rows];
			[next[i], next[j]] = [next[j], next[i]];
			save(next);
			this.#refocus = `${by < 0 ? 'cv-up' : 'cv-down'}-${j}`;
		};
		return html`<section>
			<h3>${t('sChoiceValues')}</h3>
			<span class="muted">${t('sChoiceValuesHint')}</span>
			<ul class="values">
				${rows.map((r, i) => {
					const key = JSON.stringify(r.value);
					const open = this.choiceIconFor === key;
					const name = r.name || r.label;
					return html`<li>
						<div class="value">
							<button class="pick" aria-expanded=${open ? 'true' : 'false'} @click=${() => this.#openChoiceIcon(open ? null : key)}>
								${r.icon ? html`<hex-icon name=${r.icon}></hex-icon>` : html`<span aria-hidden="true">+</span>`}<span class="vh">${t('sChoiceIcon')} ${name}</span>
							</button>
							<input
								class="text"
								aria-label=${t('sChoiceName', { name: r.label })}
								placeholder=${r.label}
								autocomplete="off"
								.value=${r.name}
								@change=${(ev: Event) => change(i, { name: (ev.target as HTMLInputElement).value })}
							/>
							<label class="check">
								<input type="checkbox" .checked=${r.hidden} @change=${(ev: Event) => change(i, { hidden: (ev.target as HTMLInputElement).checked })} />
								${t('sChoiceHide')}<span class="vh"> ${name}</span>
							</label>
							<button id="cv-up-${i}" class="arrow" aria-label=${t('sUp', { name })} aria-disabled=${i === 0 ? 'true' : 'false'} @click=${() => move(i, -1)}>↑</button>
							<button id="cv-down-${i}" class="arrow" aria-label=${t('sDown', { name })} aria-disabled=${i === rows.length - 1 ? 'true' : 'false'} @click=${() => move(i, 1)}>↓</button>
						</div>
						${open ? this.#iconPicker(r.icon, (icon) => change(i, { icon })) : nothing}
					</li>`;
				})}
			</ul>
		</section>`;
	}

	#openChoiceIcon(key: string | null) {
		this.choiceIconFor = key;
		this.iconQuery = '';
	}


	protected render() {
		const e = this.element;
		const tabs = this.#tabs;
		const tab = tabs.some(([id]) => id === this.tab) ? this.tab : 'look';
		return html`<dialog
			aria-labelledby="s-title"
			@keydown=${(ev: KeyboardEvent) => ev.key === 'Escape' && ev.stopPropagation()}
			@close=${() => {
				this.confirm = false;
				// `close` doesn't leave the shadow root: tell the nest.
				this.dispatchEvent(new Event('closed'));
			}}
		>
			${e
				? html`<header>
							<div>
								<h2 id="s-title" tabindex="-1">${t('sTitle', { name: e.name })}</h2>
								<span class="where">${t('sWhere', { page: this.page?.title ?? '' })}</span>
							</div>
							<button class="round" @click=${() => this.#close()}><span aria-hidden="true">✕</span><span class="vh">${t('closePanel')}</span></button>
						</header>
						<figure class="preview" style="margin:0">
							${this.#previewOf(e)}
							<figcaption class="muted">${t(e.hidden ? 'sPreviewHidden' : 'sPreview')}</figcaption>
						</figure>
						<div class="side">
							<div role="tablist" aria-label=${t('sTabs')} @keydown=${this.#onTabKey}>
								${tabs.map(
									([id, key]) => html`<button
										role="tab"
										id="tab-${id}"
										aria-selected=${tab === id ? 'true' : 'false'}
										aria-controls="panel"
										tabindex=${tab === id ? '0' : '-1'}
										@click=${() => (this.tab = id)}
									>
										${t(key)}
									</button>`
								)}
							</div>
							<div role="tabpanel" id="panel" aria-labelledby="tab-${tab}">
								${tab === 'look' ? this.#look(e) : tab === 'show' ? this.#show(e) : tab === 'room' ? this.#room() : this.#content()}
							</div>
						</div>
						<footer>
							${this.confirm
								? html`<span role="status">${t('sRemoveAsk', { name: e.name })}</span>
										<button id="s-cancel" class="btn" @click=${() => ((this.confirm = false), (this.#refocus = 's-remove'))}>${t('sCancel')}</button>
										<button class="btn danger solid" @click=${() => this.#remove()}>${t('sRemoveYes')}</button>`
								: html`<button id="s-remove" class="btn danger" @click=${() => ((this.confirm = true), (this.#refocus = 's-cancel'))}>${t('sRemove')}</button>`}
							<button class="btn done" @click=${() => this.#close()}>${t('sDone')}</button>
						</footer>`
				: nothing}
		</dialog>`;
	}
}
