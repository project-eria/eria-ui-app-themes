import { LitElement, css, html, nothing, svg, widget, motion, type Addable, type AddableDevice } from '/_sdk/eria-widgets.js';
import { HEX_POINTS, HEX_VIEWBOX, ringOf, type Cell } from './geometry';
import { t } from './i18n';

/** Color of each family, from the aspect's category tokens. */
const familyColor: Record<string, string> = {
	light: 'var(--eria-cat-light)',
	open: 'var(--eria-cat-open)',
	sensor: 'var(--eria-cat-air)',
	energy: 'var(--eria-cat-energy)',
	weather: 'var(--eria-cat-mood)',
	pages: 'var(--eria-nav)',
	other: 'var(--eria-cat-mood)'
};

/** Lowercase, without accents, for matching what people type. */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const hex = (dashed = false) =>
	html`<svg class="hex" viewBox=${HEX_VIEWBOX} aria-hidden="true">${svg`<polygon points=${HEX_POINTS} stroke-dasharray=${dashed ? '6 5' : 'none'} />`}</svg>`;

/**
 * Hex's own « Ajouter » panel (PLAN lot 23, Hex variant): full screen, families
 * in a column, devices as cards, the chosen device's functions unfolded under
 * its row with a preview of the hexagon it would give. Fed by the app's
 * `addable` (THEMES.md); fires `eria-add {cell, device, function}`.
 */
export class HexAdd extends LitElement {
	static properties = {
		addable: { attribute: false },
		pageTitle: {},
		cell: { state: true },
		query: { state: true },
		family: { state: true },
		chosen: { state: true },
		fn: { state: true },
		columns: { state: true }
	};

	static styles = css`
		dialog {
			box-sizing: border-box;
			inset: 0;
			inline-size: 100%;
			block-size: 100%;
			max-inline-size: none;
			max-block-size: none;
			margin: 0;
			padding: 0;
			border: 0;
			color: var(--eria-ink, CanvasText);
			font-family: var(--eria-font, inherit);
			background: radial-gradient(ellipse 70% 60% at 45% 50%, #14263d 0%, #0a1424 50%, #04070d 100%);
		}
		dialog[open] {
			display: grid;
			grid-template: auto 1fr auto / 15rem 1fr;
			animation: fade 0.2s ease-out;
		}
		@keyframes fade {
			from {
				opacity: 0;
			}
		}
		dialog.still[open] {
			animation: none;
		}
		button,
		input {
			font: inherit;
			color: inherit;
		}
		:focus-visible {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: 3px;
		}
		.vh {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.hex {
			position: absolute;
			inset: 0;
			inline-size: 100%;
			block-size: 100%;
			overflow: visible;
		}
		.hex polygon {
			fill: color-mix(in oklab, var(--c) 14%, var(--eria-surface, Canvas));
			stroke: var(--c);
			stroke-width: 2px;
			vector-effect: non-scaling-stroke;
		}
		.mark {
			position: relative;
			flex: none;
			inline-size: 2.25rem;
			aspect-ratio: 100 / 115.47;
		}

		header {
			grid-column: 1 / -1;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 1rem 1.5rem;
			padding: 1.75rem 2.5rem 1rem;
		}
		header > div {
			margin-inline-end: auto;
		}
		h2 {
			margin: 0;
			font-size: 1.625rem;
			font-weight: 700;
		}
		h2:focus {
			outline: none;
		}
		.where,
		.muted {
			color: var(--eria-muted, GrayText);
		}
		.search {
			display: flex;
			align-items: center;
			gap: 0.625rem;
			inline-size: min(24rem, 100%);
			min-block-size: 2.75rem;
			box-sizing: border-box;
			padding: 0 1rem;
			border: 1.5px solid var(--eria-line, GrayText);
			border-radius: 1.375rem;
			background: color-mix(in oklab, var(--eria-surface, Canvas) 85%, transparent);
		}
		.search:focus-within {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: 3px;
		}
		.search input {
			flex: 1;
			min-inline-size: 0;
			border: 0;
			outline: none;
			background: transparent;
		}
		.round {
			inline-size: 2.75rem;
			block-size: 2.75rem;
			border: 1.5px solid var(--eria-line, GrayText);
			border-radius: 50%;
			background: transparent;
			font-size: 1.25rem;
			cursor: pointer;
		}

		nav {
			display: flex;
			flex-direction: column;
			gap: 0.375rem;
			padding: 0.5rem 0 1rem 2rem;
			overflow-y: auto;
		}
		.family {
			display: flex;
			align-items: center;
			gap: 0.75rem;
			min-block-size: 3.5rem;
			padding: 0 0.75rem;
			border: 1.5px solid transparent;
			border-radius: 0.75rem;
			background: none;
			text-align: start;
			cursor: pointer;
		}
		.family[aria-pressed='true'] {
			border-color: var(--eria-line, GrayText);
			background: color-mix(in oklab, var(--eria-surface, Canvas) 90%, transparent);
			font-weight: 700;
		}
		.family .name {
			flex: 1;
		}

		.list {
			overflow-y: auto;
			padding: 0.5rem 2.5rem 1.5rem 2rem;
		}
		h3 {
			display: flex;
			align-items: center;
			gap: 0.625rem;
			margin: 1rem 0 0.5rem;
			font-size: 1.0625rem;
		}
		h3:first-child {
			margin-block-start: 0;
		}
		h3 .dot {
			inline-size: 0.75rem;
			block-size: 0.875rem;
			background: var(--c);
			clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
		}
		ul {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
			gap: 0.75rem;
			margin: 0;
			padding: 0;
			list-style: none;
		}
		.card {
			display: flex;
			align-items: center;
			gap: 0.875rem;
			inline-size: 100%;
			min-block-size: 5.25rem;
			box-sizing: border-box;
			padding: 0 0.875rem;
			border: 1.5px solid var(--eria-hex-edge, GrayText);
			border-radius: 0.875rem;
			background: color-mix(in oklab, var(--eria-surface, Canvas) 75%, transparent);
			text-align: start;
			cursor: pointer;
		}
		.card:hover {
			background: var(--eria-hex-surface-hover, Canvas);
		}
		.card[aria-expanded='true'] {
			border-color: var(--eria-focus, Highlight);
			border-width: 2px;
		}
		.card .mark {
			inline-size: 2.75rem;
		}
		.card .mark.lit .hex {
			filter: drop-shadow(0 0 0.5rem color-mix(in oklab, var(--c) 55%, transparent));
		}
		.card .mark.lit polygon {
			fill: color-mix(in oklab, var(--c) 30%, var(--eria-surface, Canvas));
		}
		.card .text {
			display: flex;
			flex-direction: column;
			gap: 0.125rem;
			min-inline-size: 0;
		}
		.card strong {
			line-height: 1.2;
		}
		.on-page {
			color: var(--eria-accent, LinkText);
			font-weight: 600;
		}

		.band {
			grid-column: 1 / -1;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 1.25rem;
			padding: 1rem 1.25rem;
			border: 1.5px solid var(--eria-focus, Highlight);
			border-radius: 1rem;
			background: color-mix(in oklab, var(--eria-bg, Canvas) 92%, transparent);
		}
		.preview {
			--eria-hex-size: 6.5rem;
			flex: none;
		}
		fieldset {
			flex: 1;
			display: flex;
			flex-wrap: wrap;
			gap: 0.625rem;
			min-inline-size: 0;
			margin: 0;
			padding: 0;
			border: 0;
		}
		legend {
			padding: 0;
		}
		.fn {
			flex: 1 1 11rem;
			display: flex;
			gap: 0.625rem;
			align-items: flex-start;
			min-block-size: 4.75rem;
			box-sizing: border-box;
			padding: 0.75rem 0.875rem;
			border: 1.5px solid var(--eria-hex-edge, GrayText);
			border-radius: 0.75rem;
			cursor: pointer;
		}
		.fn:has(:checked) {
			border-color: var(--eria-accent, Highlight);
			background: color-mix(in oklab, var(--eria-accent, Highlight) 12%, transparent);
		}
		.fn input {
			margin: 0.2rem 0 0;
			inline-size: 1.125rem;
			block-size: 1.125rem;
			accent-color: var(--eria-accent);
		}
		.fn span {
			display: flex;
			flex-direction: column;
			gap: 0.125rem;
		}
		.fn small {
			font-family: ui-monospace, monospace;
			color: var(--eria-muted, GrayText);
		}
		.add {
			min-block-size: 3rem;
			padding: 0 1.375rem;
			border: 0;
			border-radius: 1.5rem;
			background: var(--eria-accent, ButtonFace);
			color: var(--eria-lit-ink, ButtonText);
			font-weight: 700;
			cursor: pointer;
		}

		footer {
			grid-column: 1 / -1;
			padding: 0.875rem 2.5rem 1.25rem;
			border-block-start: 1px solid color-mix(in oklab, var(--eria-line, GrayText) 50%, transparent);
		}
		footer p,
		.empty p {
			margin: 0;
		}
		.empty {
			display: grid;
			justify-items: start;
			gap: 0.75rem;
		}
		.plain {
			min-block-size: 2.75rem;
			padding: 0 1rem;
			border: 1.5px solid var(--eria-line, GrayText);
			border-radius: 0.5rem;
			background: transparent;
			font-weight: 600;
			cursor: pointer;
		}
		@media (forced-colors: active) {
			.hex polygon {
				fill: Canvas;
				stroke: CanvasText;
			}
		}
		@media (max-width: 48rem) {
			dialog[open] {
				grid-template: auto auto 1fr auto / 1fr;
			}
			header,
			.list,
			footer {
				padding-inline: 1rem;
			}
			nav {
				flex-direction: row;
				overflow-x: auto;
				padding: 0 1rem 0.5rem;
			}
		}
	`;

	declare addable: Addable | undefined;
	declare pageTitle: string;
	declare cell: Cell | null;
	declare query: string;
	declare family: string;
	declare chosen: string;
	declare fn: string;
	declare columns: number;

	/** Widgets drawn for the preview, kept so they don't follow their Thing anew at each render. */
	#previews = new Map<string, HTMLElement>();
	#grid = new ResizeObserver(([entry]) => {
		this.columns = getComputedStyle(entry.target).gridTemplateColumns.split(' ').length;
	});

	constructor() {
		super();
		this.pageTitle = '';
		this.cell = null;
		this.query = '';
		this.family = '';
		this.chosen = '';
		this.fn = '';
		this.columns = 1;
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.#grid.disconnect();
	}

	/** Opens the panel for a free cell of the nest. */
	async show(cell: Cell) {
		this.cell = cell;
		this.query = '';
		this.family = '';
		this.chosen = '';
		this.fn = '';
		await this.updateComplete;
		this.renderRoot.querySelector('dialog')!.showModal();
		this.renderRoot.querySelector<HTMLElement>('h2')!.focus();
	}

	#close() {
		this.renderRoot.querySelector('dialog')?.close();
	}

	#matches(d: AddableDevice) {
		const q = fold(this.query.trim());
		if (!q) return { device: true, fn: undefined };
		const fn = d.functions.find((f) => f.id !== 'whole' && fold(f.name).includes(q));
		return { device: [d.name, d.kind, d.family].some((s) => fold(s).includes(q)) || !!fn, fn: fn?.id };
	}

	/** The search's match in bold. */
	#marked(text: string) {
		const q = fold(this.query.trim());
		const at = q ? fold(text).indexOf(q) : -1;
		if (at < 0) return text;
		return html`${text.slice(0, at)}<strong>${text.slice(at, at + q.length)}</strong>${text.slice(at + q.length)}`;
	}

	async #choose(d: AddableDevice, byKeyboard: boolean) {
		if (this.chosen === d.id) {
			this.chosen = '';
			return;
		}
		this.chosen = d.id;
		this.fn = this.#matches(d).fn ?? d.functions[0].id;
		if (!byKeyboard) return;
		await this.updateComplete;
		this.renderRoot.querySelector<HTMLElement>('.band input:checked')?.focus();
	}

	#add(d: AddableDevice) {
		const fn = d.functions.find((f) => f.id === this.fn) ?? d.functions[0];
		this.dispatchEvent(new CustomEvent('eria-add', { detail: { cell: this.cell, device: d.id, function: fn.id }, bubbles: true, composed: true }));
		this.#close();
	}

	#preview(d: AddableDevice) {
		const fn = d.functions.find((f) => f.id === this.fn) ?? d.functions[0];
		const key = `${d.id}/${fn.id}`;
		let drawn = this.#previews.get(key);
		if (!drawn) {
			drawn = widget(fn.element);
			if (drawn) this.#previews.set(key, drawn);
		}
		return drawn ? html`<div class="preview" inert>${drawn}</div>` : nothing;
	}

	#band(d: AddableDevice) {
		return html`<li class="band" id="band">
			${this.#preview(d)}
			<fieldset>
				<legend class="vh">${t('functionsOf', { name: d.name })}</legend>
				${d.functions.map(
					(f) => html`<label class="fn">
						<input type="radio" name="fn" .value=${f.id} .checked=${f.id === this.fn} @change=${() => (this.fn = f.id)} />
						<span>
							<strong>${this.#marked(f.name)}</strong>
							${f.original ? html`<small>${f.original}</small>` : nothing}
							<span class="muted">${f.hint}</span>
						</span>
					</label>`
				)}
			</fieldset>
			<button class="add" @click=${() => this.#add(d)}>${t('addNamed', { name: d.name })}</button>
		</li>`;
	}

	#card(d: AddableDevice) {
		const open = d.id === this.chosen;
		return html`<li>
			<button
				class="card"
				aria-expanded=${open ? 'true' : 'false'}
				aria-controls=${open ? 'band' : nothing}
				@click=${(e: MouseEvent) => this.#choose(d, e.detail === 0)}
			>
				<span class=${d.active ? 'mark lit' : 'mark'} style="--c:${familyColor[d.family] ?? familyColor.other}">${hex(!d.online)}</span>
				<span class="text">
					<strong>${this.#marked(d.name)}</strong>
					<span class="muted"
						>${d.online ? d.state : t('offline')}${d.onPage ? html`<span class="on-page"> · ${t('onPage')}</span>` : nothing}</span
					>
				</span>
			</button>
		</li>`;
	}

	/** The cards of a family, the chosen one's functions unfolded under its row. */
	#cards(devices: AddableDevice[]) {
		const at = devices.findIndex((d) => d.id === this.chosen);
		const after = at < 0 ? -1 : Math.min(devices.length, (Math.floor(at / this.columns) + 1) * this.columns) - 1;
		return html`<ul>
			${devices.map((d, i) => html`${this.#card(d)}${i === after ? this.#band(devices[at]) : nothing}`)}
		</ul>`;
	}

	protected updated() {
		const grid = this.renderRoot.querySelector('ul');
		if (grid) this.#grid.observe(grid);
	}

	protected render() {
		const all = this.addable?.devices ?? [];
		const found = all.filter((d) => this.#matches(d).device);
		const families = (this.addable?.families ?? [])
			.map((f) => ({ ...f, count: found.filter((d) => d.family === f.id).length }))
			.filter((f) => f.count > 0);
		const family = families.some((f) => f.id === this.family) ? this.family : '';
		const shown = families.filter((f) => !family || f.id === family);
		const hidden = this.addable?.hidden ?? 0;
		return html`<dialog class=${motion() === 'full' ? '' : 'still'} aria-labelledby="add-title" @close=${() => (this.cell = null)}>
			<header>
				<div>
					<h2 id="add-title" tabindex="-1">${t('addTitle')}</h2>
					<span class="where">${t('addWhere', { page: this.pageTitle, n: this.cell ? ringOf(this.cell) : '' })}</span>
				</div>
				<label class="search">
					<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
						<circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"></circle>
						<path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
					</svg>
					<span class="vh">${t('addSearch')}</span>
					<input
						type="search"
						placeholder=${t('addSearch')}
						autocomplete="off"
						.value=${this.query}
						@input=${(e: Event) => (this.query = (e.target as HTMLInputElement).value)}
					/>
				</label>
				<button class="round" @click=${() => this.#close()}><span aria-hidden="true">✕</span><span class="vh">${t('closePanel')}</span></button>
			</header>

			<nav aria-label=${t('families')}>
				<button class="family" aria-pressed=${family === '' ? 'true' : 'false'} @click=${() => (this.family = '')}>
					<span class="name">${t('allFamilies')}</span><span class="muted">${found.length}</span>
				</button>
				${families.map(
					(f) => html`<button class="family" aria-pressed=${family === f.id ? 'true' : 'false'} @click=${() => (this.family = f.id)}>
						<span class="mark" style="--c:${familyColor[f.id] ?? familyColor.other}">${hex()}</span>
						<span class="name">${f.name}</span><span class="muted">${f.count}</span>
					</button>`
				)}
			</nav>

			<section class="list" aria-label=${t('devices')}>
				${found.length
					? shown.map(
							(f) => html`<h3><span class="dot" style="--c:${familyColor[f.id] ?? familyColor.other}"></span>${f.name}</h3>
								${this.#cards(found.filter((d) => d.family === f.id))}`
						)
					: html`<div class="empty">
							<p>${t('addNone')}</p>
							${this.query ? html`<button class="plain" @click=${() => (this.query = '')}>${t('clearSearch')}</button>` : nothing}
						</div>`}
			</section>

			<footer>
				<p class="muted">${t('addCount', { n: found.length })}${hidden ? html` · ${t('addHidden', { n: hidden })}` : nothing}</p>
			</footer>
		</dialog>`;
	}
}
