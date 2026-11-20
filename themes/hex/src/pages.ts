import { LitElement, css, html, nothing, unsafeCSS, motion } from '/_sdk/eria-widgets.js';
import { HEX_CLIP } from './geometry';
import { panelStyles } from './panel';
import { t } from './i18n';

/** A page as the app gives it to the page panels (THEMES.md « Pages »). */
export type PlanPage = { id: string; title: string; theme: string; layout: string; start: boolean; links: string[] };
type Mode = 'new-page' | 'plan' | 'delete';
type Node = { page: PlanPage; children: Node[] };

/**
 * Hex's page panels (board « Édition Hex », 2 to 4), opened by the app's
 * `eria-open {panel, page?}` on the page type: a new page (title and layout),
 * the map of the pages as one navigates them, and the confirmation before a
 * page is deleted. One native modal <dialog>; the app does the work on
 * `eria-page-create`, `eria-page-edit`, `eria-page-delete`. Put once in a page
 * type's shadow root, given its `plan` and the current page.
 */
export class HexPages extends LitElement {
	static properties = {
		plan: { attribute: false },
		current: {},
		mode: { state: true },
		chosen: { state: true },
		target: { state: true },
		fromPlan: { state: true },
		newTitle: { state: true },
		layout: { state: true },
		error: { state: true }
	};
	declare plan: PlanPage[] | undefined;
	declare current: string;
	declare mode: Mode | null;
	/** The page chosen in the map. */
	declare chosen: string;
	/** The page to delete. */
	declare target: string;
	declare fromPlan: boolean;
	declare newTitle: string;
	declare layout: string;
	declare error: string;

	#host: Element | null = null;
	#back: HTMLElement | null = null;

	constructor() {
		super();
		this.current = '';
		this.mode = null;
		this.chosen = '';
		this.target = '';
		this.fromPlan = false;
		this.newTitle = '';
		this.layout = 'nid';
		this.error = '';
	}

	connectedCallback() {
		super.connectedCallback();
		this.#host = (this.getRootNode() as ShadowRoot).host ?? null;
		this.#host?.addEventListener('eria-open', this.#onOpen);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.#host?.removeEventListener('eria-open', this.#onOpen);
	}

	#onOpen = (e: Event) => {
		const { panel, page } = (e as CustomEvent<{ panel: Mode; page?: string }>).detail;
		void this.show(panel, page);
	};

	/** The element that has the focus, through the shadow roots. */
	#active(): HTMLElement | null {
		let a = document.activeElement;
		while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
		return a as HTMLElement | null;
	}

	async show(mode: Mode, page?: string) {
		if (!this.plan) return; // not a person who may manage pages
		const dialog = this.renderRoot.querySelector('dialog');
		if (!dialog?.open) this.#back = this.#active();
		this.fromPlan = mode === 'delete' && this.mode === 'plan';
		this.mode = mode;
		this.error = '';
		if (mode === 'new-page') {
			this.newTitle = '';
			this.layout = 'nid';
		}
		if (mode === 'plan') this.chosen = page ?? (this.chosen || this.current);
		if (mode === 'delete') this.target = page ?? this.chosen;
		await this.updateComplete;
		const d = this.renderRoot.querySelector('dialog')!;
		if (!d.open) d.showModal();
		const first = mode === 'new-page' ? '#np-title' : mode === 'delete' ? '.keep' : 'h2';
		this.renderRoot.querySelector<HTMLElement>(first)?.focus();
	}

	#close() {
		this.renderRoot.querySelector('dialog')?.close();
	}

	#closed() {
		// A close fired late, after the panel was opened again (a quick switch): ignored.
		if (this.renderRoot.querySelector('dialog')?.open) return;
		this.mode = null;
		this.#back?.focus();
	}

	#emit(name: string, detail: object) {
		this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
	}

	#page = (id: string) => this.plan?.find((p) => p.id === id);
	#layoutName = (layout: string) => (layout === 'nid' ? t('pNid') : layout === 'piece' ? t('pPiece') : layout);
	/** Titles of the pages that open this one. */
	#from = (id: string) => (this.plan ?? []).filter((p) => p.links.includes(id)).map((p) => `« ${p.title} »`);

	/** The map: from the start page, each page under the first one that opens it; the rest apart. */
	#tree(): { root: Node | null; lone: PlanPage[] } {
		const plan = this.plan ?? [];
		const start = plan.find((p) => p.start) ?? plan[0];
		if (!start) return { root: null, lone: [] };
		const seen = new Set([start.id]);
		const build = (p: PlanPage): Node => {
			const kids: PlanPage[] = [];
			for (const id of p.links) {
				const k = this.#page(id);
				if (k && !seen.has(k.id)) {
					seen.add(k.id);
					kids.push(k);
				}
			}
			return { page: p, children: kids.map(build) };
		};
		const root = build(start);
		return { root, lone: plan.filter((p) => !seen.has(p.id)) };
	}

	#create(e: SubmitEvent) {
		e.preventDefault();
		const title = this.newTitle.trim();
		if (!title) {
			this.error = t('pTitleRequired');
			this.renderRoot.querySelector<HTMLElement>('#np-title')?.focus();
			return;
		}
		this.#emit('eria-page-create', { title, layout: this.layout });
		this.#close();
	}

	#cancelDelete() {
		if (this.fromPlan) void this.show('plan', this.target);
		else this.#close();
	}

	static styles = [
		panelStyles,
		css`
			dialog[open] {
				grid-template: auto 1fr auto / 1fr;
			}
			main {
				overflow: auto;
				padding: 0.5rem 2.5rem 1.5rem;
			}
			.btn {
				min-block-size: 2.75rem;
				padding: 0 1.25rem;
				border: 1.5px solid var(--eria-line, ButtonBorder);
				border-radius: 0.75rem;
				background: var(--eria-surface, ButtonFace);
				font-weight: 700;
				cursor: pointer;
			}
			.btn.primary {
				border-color: var(--eria-nav, ButtonText);
				background: var(--eria-nav, ButtonText);
				color: var(--eria-lit-ink, ButtonFace);
			}
			.btn.danger {
				border-color: var(--eria-danger, ButtonText);
				background: var(--eria-danger, ButtonText);
				color: var(--eria-lit-ink, ButtonFace);
			}
			.btn.quiet-danger {
				border-color: var(--eria-danger, ButtonText);
				color: var(--eria-danger, ButtonText);
			}
			footer {
				display: flex;
				flex-wrap: wrap;
				justify-content: flex-end;
				align-items: center;
				gap: 0.75rem;
			}
			.error {
				margin: 0;
				color: var(--eria-danger, CanvasText);
				font-weight: 700;
			}
			.error:empty {
				display: none;
			}

			/* New page */
			form {
				display: contents;
			}
			.field {
				display: flex;
				flex-direction: column;
				gap: 0.5rem;
				max-inline-size: 32rem;
				margin-block-end: 1.75rem;
			}
			label.title,
			legend {
				font-weight: 700;
			}
			.field input {
				min-block-size: 3rem;
				padding: 0 0.875rem;
				border: 1.5px solid var(--eria-line, ButtonBorder);
				border-radius: 0.625rem;
				background: color-mix(in oklab, var(--eria-bg, Canvas) 70%, transparent);
				font-size: 1.125rem;
			}
			fieldset {
				margin: 0 0 1.5rem;
				padding: 0;
				border: 0;
			}
			legend {
				margin-block-end: 0.75rem;
			}
			.cards {
				display: flex;
				flex-wrap: wrap;
				gap: 1.25rem;
			}
			.card {
				position: relative;
				display: flex;
				flex-direction: column;
				align-items: center;
				gap: 0.625rem;
				inline-size: 17rem;
				padding: 1.25rem 1rem;
				border: 1.5px solid color-mix(in oklab, var(--eria-line, GrayText) 60%, transparent);
				border-radius: 1rem;
				background: color-mix(in oklab, var(--eria-surface, Canvas) 70%, transparent);
				cursor: pointer;
				text-align: center;
			}
			.card:has(input:checked) {
				border: 3px solid var(--eria-nav, Highlight);
				padding: calc(1.25rem - 1.5px) calc(1rem - 1.5px);
			}
			.card:has(input:focus-visible) {
				outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
				outline-offset: 3px;
			}
			.card input {
				position: absolute;
				inset-block-start: 0.875rem;
				inset-inline-start: 0.875rem;
				inline-size: 1.25rem;
				block-size: 1.25rem;
				margin: 0;
				accent-color: var(--eria-nav, auto);
			}
			.card strong {
				font-size: 1.125rem;
			}

			/* Map of the pages */
			.tree,
			.tree ul {
				margin: 0;
				padding: 0;
				list-style: none;
			}
			.row {
				display: flex;
				align-items: center;
			}
			.tree .kids {
				position: relative;
				padding-inline-start: 2.5rem;
			}
			.kids::before,
			.kids > li::before,
			.kids > li::after {
				content: '';
				position: absolute;
				border-color: var(--eria-line, GrayText);
				border-style: solid;
				border-width: 0;
			}
			/* From the parent to the spine, then from the spine to each child. */
			.kids::before {
				inset-inline-start: 0;
				inset-block-start: 50%;
				inline-size: 1.25rem;
				border-block-start-width: 2px;
			}
			.kids > li {
				position: relative;
				padding-block: 0.375rem;
			}
			.kids > li::before {
				inset-inline-start: -1.25rem;
				inset-block-start: 50%;
				inline-size: 1.25rem;
				border-block-start-width: 2px;
			}
			.kids > li::after {
				inset-inline-start: -1.25rem;
				inset-block: 0;
				border-inline-start-width: 2px;
			}
			.kids > li:first-child::after {
				inset-block-start: 50%;
			}
			.kids > li:last-child::after {
				inset-block-end: 50%;
			}
			.kids > li:only-child::after {
				display: none;
			}
			.page {
				position: relative;
				isolation: isolate;
				display: flex;
				flex-direction: column;
				align-items: center;
				justify-content: center;
				gap: 0.15rem;
				inline-size: 7rem;
				aspect-ratio: 100 / 115.47;
				padding: 0;
				border: 0;
				clip-path: ${unsafeCSS(HEX_CLIP)};
				background: var(--eria-hex-edge, ButtonText);
				text-align: center;
				cursor: pointer;
			}
			.page::before {
				content: '';
				position: absolute;
				inset: 2px;
				z-index: -1;
				clip-path: ${unsafeCSS(HEX_CLIP)};
				background: var(--eria-hex-surface, ButtonFace);
			}
			.page.start {
				background: var(--eria-cat-open, ButtonText);
			}
			.page.lone {
				background: var(--eria-lit, ButtonText);
			}
			.page[aria-pressed='true'] {
				background: var(--eria-nav, Highlight);
			}
			.page[aria-pressed='true']::before {
				inset: 3px;
				background: color-mix(in oklab, var(--eria-nav, Highlight) 16%, var(--eria-hex-surface, Canvas));
			}
			.page:focus-visible {
				outline: none;
				background: var(--eria-focus, Highlight);
			}
			.page:focus-visible::before {
				inset: var(--eria-focus-width, 3px);
			}
			.page b {
				max-inline-size: 80%;
				font-size: 0.875rem;
				line-height: 1.15;
				overflow-wrap: anywhere;
			}
			.page small {
				font-size: 0.75rem;
				color: var(--eria-muted, GrayText);
			}
			.page .mark {
				font-weight: 700;
				color: var(--eria-cat-open, CanvasText);
			}
			.lone-box {
				margin-block-start: 1.5rem;
				padding: 1rem 1.25rem;
				border: 1.5px dashed color-mix(in oklab, var(--eria-lit, GrayText) 60%, transparent);
				border-radius: 1rem;
			}
			.lone-box h3 {
				margin: 0 0 0.75rem;
				font-size: 1rem;
				color: var(--eria-lit, CanvasText);
			}
			.lone-box ul {
				display: flex;
				flex-wrap: wrap;
				gap: 0.75rem;
				margin: 0;
				padding: 0;
				list-style: none;
			}
			.actions {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				gap: 0.75rem;
			}
			.actions p {
				margin: 0;
				margin-inline-end: auto;
			}

			/* Confirming a deletion: a card over the blurred page */
			dialog.confirm[open] {
				display: flex;
				flex-direction: column;
				gap: 1rem;
				inline-size: min(32rem, calc(100% - 2rem));
				block-size: fit-content;
				margin: auto;
				padding: 1.75rem;
				border: 1.5px solid var(--eria-danger, CanvasText);
				border-radius: 1.125rem;
				background: color-mix(in oklab, var(--eria-surface, Canvas) 94%, transparent);
				box-shadow: 0 1.125rem 2.5rem rgb(0 0 0 / 0.55);
			}
			dialog.confirm::backdrop {
				background: color-mix(in oklab, var(--eria-bg, Canvas) 55%, transparent);
				-webkit-backdrop-filter: blur(12px);
				backdrop-filter: blur(12px);
			}
			.confirm h2 {
				display: flex;
				align-items: center;
				gap: 0.875rem;
				font-size: 1.375rem;
			}
			.confirm h2 span[aria-hidden] {
				flex: none;
				display: grid;
				place-items: center;
				inline-size: 2rem;
				aspect-ratio: 100 / 115.47;
				clip-path: ${unsafeCSS(HEX_CLIP)};
				background: var(--eria-danger, CanvasText);
				color: var(--eria-lit-ink, Canvas);
			}
			.confirm p {
				margin: 0;
				line-height: 1.4;
			}
			.confirm footer {
				padding: 0;
				border: 0;
			}
		`
	];

	#hex(p: PlanPage, lone = false) {
		const cls = ['page', p.start ? 'start' : '', lone ? 'lone' : ''].join(' ');
		return html`<button class=${cls} aria-pressed=${this.chosen === p.id ? 'true' : 'false'} @click=${() => (this.chosen = p.id)}>
			${p.start ? html`<small class="mark">${t('pHome')}</small>` : nothing}
			<b>${p.title}</b>
			<small>${this.#layoutName(p.layout)}</small>
		</button>`;
	}

	#node(n: Node): unknown {
		return html`<li>
			<div class="row">
				${this.#hex(n.page)}
				${n.children.length ? html`<ul class="kids">${n.children.map((c) => this.#node(c))}</ul>` : nothing}
			</div>
		</li>`;
	}

	#newPage() {
		const card = (id: string, name: string, help: string, picture: unknown) =>
			html`<label class="card">
				<input type="radio" name="layout" .checked=${this.layout === id} @change=${() => (this.layout = id)} />
				${picture}
				<strong>${name}</strong>
				<span class="muted">${help}</span>
			</label>`;
		const nid = html`<svg width="150" height="114" viewBox="0 0 170 130" aria-hidden="true">
			<circle cx="85" cy="65" r="62" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="2 4"></circle>
			<polygon points="85,47 100,56 100,74 85,83 70,74 70,56" fill="none" stroke="var(--eria-cat-open)"></polygon>
			<polygon points="69,20 84,29 84,47 69,56 54,47 54,29" fill="none" stroke="var(--eria-line)"></polygon>
			<polygon points="101,20 116,29 116,47 101,56 86,47 86,29" fill="none" stroke="var(--eria-cat-light)"></polygon>
			<polygon points="117,47 132,56 132,74 117,83 102,74 102,56" fill="none" stroke="var(--eria-line)"></polygon>
			<polygon points="101,74 116,83 116,101 101,110 86,101 86,83" fill="none" stroke="var(--eria-line)"></polygon>
			<polygon points="69,74 84,83 84,101 69,110 54,101 54,83" fill="none" stroke="var(--eria-nav)"></polygon>
			<polygon points="53,47 68,56 68,74 53,83 38,74 38,56" fill="none" stroke="var(--eria-line)"></polygon>
		</svg>`;
		const piece = html`<svg width="150" height="114" viewBox="0 0 170 130" aria-hidden="true">
			<rect x="8" y="6" width="154" height="18" rx="4" fill="none" stroke="var(--eria-line)"></rect>
			<polygon points="22,32 34,39 34,53 22,60 10,53 10,39" fill="none" stroke="var(--eria-line)"></polygon>
			<polygon points="22,66 34,73 34,87 22,94 10,87 10,73" fill="none" stroke="var(--eria-cat-light)"></polygon>
			<polygon points="148,32 160,39 160,53 148,60 136,53 136,39" fill="none" stroke="var(--eria-line)"></polygon>
			<polygon points="148,66 160,73 160,87 148,94 136,87 136,73" fill="none" stroke="var(--eria-line)"></polygon>
			<polygon points="85,38 128,62 85,86 42,62" fill="none" stroke="var(--eria-cat-air)"></polygon>
			<path d="M42 62v22l43 24 43-24V62M85 86v22" fill="none" stroke="var(--eria-line)"></path>
		</svg>`;
		return html`<form @submit=${this.#create} novalidate>
			<header>
				<div><h2 id="pages-title" tabindex="-1">${t('pNew')}</h2></div>
				<button type="button" class="btn" @click=${this.#close}>${t('close')}</button>
			</header>
			<main>
				<div class="field">
					<label class="title" for="np-title">${t('pTitle')}</label>
					<input
						id="np-title"
						autocomplete="off"
						required
						aria-describedby="np-error"
						aria-invalid=${this.error ? 'true' : 'false'}
						.value=${this.newTitle}
						@input=${(e: Event) => (this.newTitle = (e.target as HTMLInputElement).value)}
					/>
					<p class="error" id="np-error" role="alert">${this.error}</p>
				</div>
				<fieldset>
					<legend>${t('pLayout')}</legend>
					<div class="cards">${card('nid', t('pNid'), t('pNidHelp'), nid)}${card('piece', t('pPiece'), t('pPieceHelp'), piece)}</div>
				</fieldset>
				<p class="muted">${t('pFixed')}</p>
			</main>
			<footer>
				<button type="button" class="btn" @click=${this.#close}>${t('sCancel')}</button>
				<button type="submit" class="btn primary">${t('pCreate')}</button>
			</footer>
		</form>`;
	}

	#plan() {
		const { root, lone } = this.#tree();
		const chosen = this.#page(this.chosen);
		const from = chosen ? this.#from(chosen.id) : [];
		return html`<header>
				<div>
					<h2 id="pages-title" tabindex="-1">${t('pPlan')}</h2>
					<span class="muted">${t('pPlanHelp')}</span>
				</div>
				<button class="btn primary" @click=${() => void this.show('new-page')}>+ ${t('pNew')}</button>
				<button class="btn" @click=${this.#close}>${t('close')}</button>
			</header>
			<main>
				${root ? html`<ul class="tree">${this.#node(root)}</ul>` : nothing}
				${lone.length
					? html`<section class="lone-box" aria-labelledby="lone-title">
							<h3 id="lone-title">${t('pLone')}</h3>
							<ul>${lone.map((p) => html`<li>${this.#hex(p, true)}</li>`)}</ul>
						</section>`
					: nothing}
			</main>
			<footer>
				${chosen
					? html`<section class="actions" aria-label=${chosen.title}>
							<p><strong>${chosen.title}</strong> · ${this.#layoutName(chosen.layout)}${from.length ? ` · ${t('pFrom', { pages: from.join(', ') })}` : ''}</p>
							<button class="btn" @click=${() => (this.#emit('eria-navigate', { page: chosen.id }), this.#close())}>${t('pOpen')}</button>
							<button class="btn" @click=${() => (this.#emit('eria-page-edit', { page: chosen.id }), this.#close())}>${t('pEdit')}</button>
							<button class="btn quiet-danger" @click=${() => void this.show('delete', chosen.id)}>${t('pDelete')}</button>
						</section>`
					: nothing}
			</footer>`;
	}

	#delete() {
		const page = this.#page(this.target);
		const from = page ? this.#from(page.id) : [];
		return html`<h2 id="pages-title"><span aria-hidden="true">!</span>${t('pDeleteTitle', { title: page?.title ?? '' })}</h2>
			<div id="del-text">
				<p>${t('pDeleteText')}</p>
				${from.length ? html`<p class="muted">${t('pDeleteLinks', { pages: from.join(', ') })}</p>` : nothing}
			</div>
			<footer>
				<button class="btn keep" @click=${this.#cancelDelete}>${t('sCancel')}</button>
				<button class="btn danger" @click=${() => (this.#emit('eria-page-delete', { page: this.target }), this.#close())}>${t('pDeleteYes')}</button>
			</footer>`;
	}

	protected render() {
		const cls = [motion() === 'full' ? '' : 'still', this.mode === 'delete' ? 'confirm' : ''].join(' ');
		return html`<dialog
			class=${cls}
			role=${this.mode === 'delete' ? 'alertdialog' : nothing}
			aria-labelledby="pages-title"
			aria-describedby=${this.mode === 'delete' ? 'del-text' : nothing}
			@close=${this.#closed}
		>
			${this.mode === 'new-page' ? this.#newPage() : this.mode === 'plan' ? this.#plan() : this.mode === 'delete' ? this.#delete() : nothing}
		</dialog>`;
	}
}
