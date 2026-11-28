import { LitElement, css, html, nothing, svg, unsafeCSS, type PropertyValues, widget, type ThemeElement, type Notice } from '/_sdk/eria-widgets.js';
import { hexFrame, hexStyles } from './base';
import { backdropStyles } from './backdrop';
import { HEX_CLIP, HEX_SHAPE, HEX_RATIO, axialToPixel, coveredCells, fit, inRule, place, placeByRules, ringOf, ringsOf, spiral, type Cell } from './geometry';
import { t } from './i18n';
import './account';
import './logo';
import './notices';

const GAP = 0.06; // gap between cells, in cell widths
const MAX_RINGS = 4;
/** Beyond this many rings, the rule's last elements go into a « +n » cell that opens a nest of them. */
const LIMIT = 3;

/** A chosen cell (the `cell` option): the element is pinned there. */
const isCell = (c: unknown): boolean => Array.isArray(c) && c.length === 2 && c.every(Number.isInteger);
/** Lucide « pin », the mark of a pinned element in edit mode. */
const PIN = svg`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`;

/** Cells an element's widget takes: `static cells = 2` on its class (hex-camera), else one. */
const cellsOf = (e: ThemeElement): number => (customElements.get(e.spec?.tag ?? '') as { cells?: number } | undefined)?.cells ?? 1;

/**
 * The nest (PLAN §5.6): the page type of Hex. The account in the center, then
 * the elements of the page on the cell each one chose (its `cell` option), the
 * others on the free cells in spiral order, from the ring the page sets
 * (`ringsFrom`: the inner rings are left to the chosen cells). DOM order = ring order, so the
 * reading and Tab order go from the center outward.
 *
 * Edit mode (`editing`, set by the app's page editor): the widgets are inert,
 * each element becomes a "Move" button and the free cells appear dashed;
 * choosing an element then a cell fires `eria-place {element, cell}` (two of
 * them for a swap), which the app saves in the element's options; a free cell
 * chosen with no element fires `eria-add {cell}`: the app opens its « Ajouter »
 * window. The chosen element shows « Réglages », which fires
 * `eria-settings {element}`: the app opens its settings panel (THEMES.md);
 * a pinned one (its own cell, marked with a pin) also « Libérer », which fires
 * `eria-place {element, cell: null}`: the nest places it in its zone again.
 * Hidden elements come in edit mode, dimmed.
 */
export class HexNest extends LitElement {
	static properties = {
		page: { attribute: false },
		elements: { attribute: false },
		options: { attribute: false },
		themeOptions: { attribute: false },
		terminal: {},
		session: { attribute: false },
		pages: { attribute: false },
		editing: { type: Boolean, reflect: true },
		rule: {},
		incident: { attribute: false },
		nested: { type: Boolean },
		notices: { attribute: false },
		moreOpen: { state: true },
		size: { state: true },
		selected: { state: true },
		status: { state: true }
	};

	static styles = [
		hexStyles,
		backdropStyles,
		css`
			:host {
				display: block;
				position: relative;
				min-block-size: 100svh;
				overflow: hidden;
				color: var(--eria-ink, CanvasText);
				font-family: var(--eria-font, system-ui, sans-serif);
				/* The cells of the nest are sized by the page, not by their own default. */
				inline-size: auto;
				aspect-ratio: auto;
			}
			.slot {
				position: absolute;
				translate: -50% -50%;
			}
			.slot > * {
				--eria-hex-size: var(--size);
			}
			.orbit {
				position: absolute;
				left: 50%;
				top: 50%;
				translate: -50% -50%;
				overflow: visible;
				pointer-events: none;
			}
			/* An element no widget of Hex draws: a dashed cell with its name and why. */
			.gone {
				display: block;
				inline-size: var(--size);
				aspect-ratio: 100 / 115.47;
			}
			.gone .frame path {
				fill: none;
				stroke-dasharray: 5 4;
			}
			.gone .hit {
				cursor: default;
			}
			/* Edit mode: a Move button over each element, dashed free cells. */
			.pick,
			.free {
				appearance: none;
				position: absolute;
				inset: 0;
				margin: 0;
				padding: 0;
				border: 0;
				background: none;
				color: inherit;
				font: inherit;
				clip-path: ${unsafeCSS(HEX_CLIP)};
				clip-path: ${unsafeCSS(HEX_SHAPE)};
				cursor: pointer;
			}
			.free {
				inline-size: var(--size);
				aspect-ratio: 100 / 115.47;
				position: relative;
			}
			.free .frame path {
				fill: none;
				stroke: var(--eria-hex-edge, GrayText);
				stroke-dasharray: 4 5;
			}
			.free .hint {
				position: absolute;
				inset: 0;
				display: grid;
				place-items: center;
				font-size: 1.5rem;
				color: var(--eria-muted, GrayText);
			}
			.slot:has(.pick[aria-pressed='true']) .frame path,
			.slot:has(.pick:focus-visible) .frame path,
			.slot:has(.free:focus-visible) .frame path {
				stroke: var(--eria-focus, Highlight);
				stroke-width: calc(var(--eria-focus-width, 3px) * 1.5);
				stroke-dasharray: none;
			}
			/* Each slot is its own stacking context (translate): the chosen one goes above its
			   neighbours, or the next cells cover its frame and « Réglages ». */
			.slot:has(.pick[aria-pressed='true']) {
				z-index: 2;
			}
			.slot:has(.pick[aria-pressed='true']) .moving {
				outline: 2px dashed var(--eria-focus, Highlight);
				outline-offset: 0.4rem;
			}
			.inert {
				pointer-events: none;
			}
			/* Hidden on the page: shown in edit mode only, dimmed. */
			.hidden-el .moving {
				opacity: 0.4;
			}
			/* « Réglages » (and « Libérer » when pinned) of the chosen element, astride its bottom
			   vertex (as « Détails »). */
			.tools {
				position: absolute;
				inset-block-end: -1.375rem;
				inset-inline-start: 50%;
				translate: -50% 0;
				z-index: 1;
				display: flex;
				gap: 0.375rem;
			}
			.settings {
				min-block-size: 2.75rem;
				padding: 0 1rem;
				border: 1.5px solid var(--eria-focus, Highlight);
				border-radius: 1.375rem;
				background: var(--eria-hex-surface, Canvas);
				color: var(--eria-ink, CanvasText);
				font: inherit;
				font-weight: 700;
				white-space: nowrap;
				cursor: pointer;
			}
			.settings:hover {
				background: var(--eria-hex-surface-hover, Canvas);
			}
			.settings:focus-visible {
				outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
				outline-offset: 2px;
			}
			/* Edit mode: a pinned element (its own cell) shows a pin; the others move by themselves. */
			.pin {
				position: absolute;
				inset-block-start: 14%;
				inset-inline-end: 20%;
				display: grid;
				place-items: center;
				inline-size: 1.5rem;
				block-size: 1.5rem;
				border: 1.5px solid var(--eria-ink, CanvasText);
				border-radius: 50%;
				background: var(--eria-hex-surface, Canvas);
				color: var(--eria-ink, CanvasText);
				pointer-events: none;
			}
			.pin svg {
				inline-size: 0.875rem;
				block-size: 0.875rem;
			}
			/* Notifications bar, under the nest. */
			.notices {
				position: absolute;
				inset-inline: 0;
				inset-block-end: max(1.25rem, env(safe-area-inset-bottom));
				display: flex;
				justify-content: center;
				padding-inline: 1rem;
			}
			.notices hex-notices {
				inline-size: min(40rem, 100%);
			}
			.notices:has(hex-notices[hidden]) {
				display: none;
			}
			/* Account, top left (the center shows the logo). */
			.account {
				position: absolute;
				inset-block-start: max(1rem, env(safe-area-inset-top));
				inset-inline-start: max(1rem, env(safe-area-inset-left));
				z-index: 1;
			}
			/* Incident (dark cockpit, Alert level): the cause at the centre, red outline, « ! », and a banner. */
			.cell.incident {
				inline-size: var(--size);
				aspect-ratio: 100 / 115.47;
				position: relative;
				container-type: inline-size;
			}
			.cell.incident .frame path {
				fill: color-mix(in oklab, var(--eria-danger, Mark) 20%, var(--eria-hex-surface, Canvas));
				stroke: var(--eria-danger, Mark);
				stroke-width: 3px;
				stroke-dasharray: 8.91cqi 22.54cqi 298.95cqi;
			}
			.alert-banner {
				position: absolute;
				inset-block-start: max(1rem, env(safe-area-inset-top));
				inset-inline: 0;
				margin: 0 auto;
				inline-size: fit-content;
				max-inline-size: calc(100% - 2rem);
				z-index: 2;
				padding: 0.6rem 1.1rem;
				border: 2px solid var(--eria-danger, Mark);
				border-radius: 999px;
				background: color-mix(in oklab, var(--eria-danger, Mark) 22%, var(--eria-hex-surface, Canvas));
				font-weight: 700;
				text-align: center;
			}
			/* « +n »: the rule's elements beyond the limit, in a nest over the page. */
			dialog.more {
				position: fixed;
				inset: 0;
				inline-size: 100%;
				block-size: 100%;
				max-inline-size: none;
				max-block-size: none;
				margin: 0;
				padding: 0;
				border: 0;
				background: var(--eria-hex-backdrop, var(--eria-bg, Canvas));
				color: inherit;
			}
			dialog.more .back {
				position: absolute;
				inset-block-start: max(1rem, env(safe-area-inset-top));
				inset-inline-start: max(1rem, env(safe-area-inset-left));
				z-index: 2;
				min-block-size: 2.75rem;
				padding: 0 1.1rem;
				border: 1.5px solid var(--eria-hex-edge, GrayText);
				border-radius: 999px;
				background: var(--eria-hex-surface, Canvas);
				color: inherit;
				font: inherit;
				font-weight: 700;
				cursor: pointer;
			}
			dialog.more .back:focus-visible {
				outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
				outline-offset: 2px;
			}
			.hintbar {
				position: absolute;
				inset-inline: 0;
				inset-block-start: 1rem;
				margin: 0;
				text-align: center;
				color: var(--eria-muted, GrayText);
			}
			.vh {
				position: absolute;
				inline-size: 1px;
				block-size: 1px;
				overflow: hidden;
				clip-path: inset(50%);
				white-space: nowrap;
			}
			/* The rings turn continuously and slowly (as the mockup: 90 s one way, 46 s the
			   other), only when motion is welcome. Decision of Cédric (2026-10-19): this
			   decoration keeps moving past 5 s (SC 2.2.2, see A11Y-DECISIONS). */
			@media (prefers-reduced-motion: no-preference) {
				.o1,
				.o2 {
					transform-origin: 100px 100px;
				}
				.o1 {
					animation: hex-orbit calc(90s * var(--eria-motion-time, 1)) linear infinite;
					animation-play-state: var(--eria-motion-ambient, running);
				}
				.o2 {
					animation: hex-orbit calc(46s * var(--eria-motion-time, 1)) linear infinite reverse;
					animation-play-state: var(--eria-motion-ambient, running);
				}
			}
			@keyframes hex-orbit {
				to {
					rotate: 360deg;
				}
			}
			@media (forced-colors: active) {
				.free .frame path {
					stroke: CanvasText;
				}
			}
		`
	];

	declare page: { id: string; title: string } | undefined;
	declare elements: ThemeElement[];
	declare options: Record<string, unknown>;
	declare themeOptions: Record<string, unknown>;
	declare terminal: string;
	declare session: { signedIn: boolean; name: string; level: number } | undefined;
	declare pages: { id: string; title: string }[];
	declare editing: boolean;
	/**
	 * The rule shown (CONTEXT-PAGES-DESIGN §3): the page places every element for every rule at once
	 * (same cells in every context, shared by elements never shown together) and shows this rule's;
	 * in edit mode the rule previewed, 'all' giving each element its own cell to set them.
	 */
	declare rule: string;
	/** Under the `incident` rule, the alert behind it: its cause takes the centre, and a banner says it. */
	declare incident: { title: string; body?: string; at: string } | null;
	/** The nest « +n » opens: no account, orbit, notices nor toasts of its own. */
	declare nested: boolean;
	declare moreOpen: boolean;
	/** Notifications for the person on the terminal (THEMES.md), newest first. */
	declare notices: Notice[];
	declare size: number;
	declare selected: string | null;
	declare status: string;

	#observer = new ResizeObserver(() => this.#fit());
	#refocus: string | null = null;
	/** The element whose settings are open, and its cell: if it gets removed, the focus goes to that cell. */
	#settingsOf: { id: string; cell: string } | null = null;
	/** The cell an element was just added to: its "Move" button gets the focus once it is there. */
	#added: string | null = null;
	#placed = new Map<string, Cell>();
	/** Widgets kept across renders: a new element would replay its entrance and follow its Thing again. */
	#widgets = new Map<string, HTMLElement>();
	#rings = 1;
	/** First ring of the elements placed by themselves (the page's `ringsFrom`). */
	#from = 1;
	/** The rule's elements beyond LIMIT rings, and the cell of their « +n ». */
	#more: { cell: Cell; elements: ThemeElement[] } | null = null;
	/** The elements shown under the rule. */
	#shown: ThemeElement[] = [];

	constructor() {
		super();
		this.elements = [];
		this.pages = [];
		this.editing = false;
		this.rule = 'default';
		this.incident = null;
		this.nested = false;
		this.moreOpen = false;
		this.notices = [];
		this.size = 128;
		this.selected = null;
		this.status = '';
	}

	connectedCallback() {
		super.connectedCallback();
		this.#observer.observe(this);
		this.addEventListener('keydown', this.#onKey);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.#observer.disconnect();
		this.removeEventListener('keydown', this.#onKey);
	}

	#onKey = (e: KeyboardEvent) => {
		if (e.key === 'Escape' && this.selected) {
			this.selected = null;
			e.stopPropagation();
		}
	};

	protected willUpdate(changed: PropertyValues<this>) {
		if (changed.has('elements')) {
			const ids = new Set(this.elements.map((e) => e.id));
			for (const id of this.#widgets.keys()) if (!ids.has(id)) this.#widgets.delete(id);
		}
		if (changed.has('notices') && !changed.has('elements') && !changed.has('editing')) this.#fit();
		if (changed.has('elements') || changed.has('editing') || changed.has('rule') || changed.has('options')) {
			const all = this.elements.map((e) => ({ id: e.id, cell: e.options?.cell, cells: cellsOf(e), rules: e.rules }));
			const own = this.editing && this.rule === 'all'; // « Aperçu : toutes »: one cell each
			// The page's zone of the elements placed by themselves: from this ring (theme.json, ringsFrom).
			this.#from = Math.min(LIMIT, Math.max(1, Number.parseInt(String(this.options?.ringsFrom ?? '1'), 10) || 1));
			const full = own ? place(all, this.#from) : placeByRules(all, this.#from);
			this.#shown = own ? this.elements : this.elements.filter((e) => inRule(e, this.rule));
			const ids = new Set(this.#shown.map((e) => e.id));
			this.#placed = new Map([...full].filter(([id]) => ids.has(id)));
			this.#overflow();
			// The size counts every cell of every rule: the same grid in every context. In edit mode
			// one more ring, for room to move into.
			const every = [...full].flatMap(([id, c]) => coveredCells(c, this.#cells(id)));
			this.#rings = Math.min(MAX_RINGS, Math.min(this.editing ? MAX_RINGS : LIMIT, ringsOf(every)) + (this.editing ? 1 : 0));
			if (!this.editing) this.selected = null;
			this.#fit();
		}
	}

	protected updated() {
		if (this.#settingsOf && !this.#placed.has(this.#settingsOf.id)) {
			// Removed: the focus goes to its cell, free, or taken by an element placed there in turn.
			const cell = this.#settingsOf.cell;
			const there = [...this.#placed].find(([, c]) => String(c) === cell)?.[0];
			const target = there
				? this.renderRoot.querySelector<HTMLElement>(`[data-id="${CSS.escape(there)}"] .pick`)
				: this.renderRoot.querySelector<HTMLElement>(`.free[data-cell="${cell}"]`);
			target?.focus();
			this.#settingsOf = null;
			this.selected = null;
		}
		if (this.#added) {
			const id = [...this.#placed].find(([, c]) => String(c) === this.#added)?.[0];
			if (id) {
				this.#added = null;
				this.#refocus = id;
			}
		}
		if (!this.#refocus) return;
		this.renderRoot.querySelector<HTMLElement>(`[data-id="${CSS.escape(this.#refocus)}"] .pick`)?.focus();
		this.#refocus = null;
	}

	get #barShown() {
		return this.notices.some((n) => !n.read) && !this.editing;
	}

	/** Cell width so that every ring fits the page, between 5.5rem (44 px targets and room for names) and 11rem. */
	#fit() {
		const w = this.clientWidth || innerWidth;
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
		// The notifications bar takes the bottom: keep the nest clear of it (on both sides, it stays centered).
		const h = (this.clientHeight || innerHeight) - (this.#barShown ? 2 * 5.5 * rem : 0);
		const n = 2 * this.#rings + 1;
		const byWidth = w / (n * (1 + GAP) + 0.4);
		const byHeight = h / ((n - 1) * 0.75 * HEX_RATIO * (1 + GAP) + HEX_RATIO + 0.5);
		this.size = Math.round(Math.max(5.5 * rem, Math.min(11 * rem, byWidth, byHeight)));
	}

	/** Beyond LIMIT rings (not in edit mode): those elements go into a « +n » cell, in the first free
	 * cell within the limit, else in place of the rule's last element, which goes with them. */
	#overflow() {
		this.#more = null;
		if (this.editing || this.nested) return;
		const beyond = this.#shown.filter((e) => coveredCells(this.#placed.get(e.id)!, cellsOf(e)).some((c) => ringOf(c) > LIMIT));
		if (!beyond.length) return;
		for (const e of beyond) this.#placed.delete(e.id);
		const taken = new Set(this.#covered().map(([, c]) => String(c)));
		// The « +n » goes in the zone of the elements placed by themselves, like them.
		let cell = spiral(LIMIT).find((c) => ringOf(c) >= this.#from && !taken.has(String(c)));
		if (!cell) {
			const order = spiral(LIMIT).map(String);
			const last = [...this.#placed].filter(([id]) => this.#cells(id) === 1).sort((a, b) => order.indexOf(String(b[1])) - order.indexOf(String(a[1])))[0];
			cell = last[1];
			this.#placed.delete(last[0]);
			beyond.unshift(this.#shown.find((e) => e.id === last[0])!);
		}
		const out = new Set(beyond.map((e) => e.id));
		this.#shown = this.#shown.filter((e) => !out.has(e.id));
		this.#more = { cell, elements: beyond };
	}

	/** The « +n » cell, and the nest it opens over the page (a modal dialog, « Retour » closes it). */
	#renderMore() {
		const more = this.#more;
		if (!more) return nothing;
		const n = more.elements.length;
		return html`<div class="slot" style=${this.#at(more.cell)}>
				<div class="cell">
					${hexFrame()}
					<button class="hit" aria-haspopup="dialog" aria-expanded=${this.moreOpen ? 'true' : 'false'} @click=${() => this.#openMore()}>
						<span class="label">+${n}</span>
						<span class="state">${t('moreElements', { n })}</span>
					</button>
				</div>
			</div>
			<dialog
				class="more"
				aria-label=${t('moreElements', { n })}
				@close=${() => {
					this.moreOpen = false;
					this.renderRoot.querySelector<HTMLElement>(`.slot .hit[aria-haspopup]`)?.focus();
				}}
			>
				<button class="back" @click=${() => this.renderRoot.querySelector<HTMLDialogElement>('dialog.more')?.close()}>${t('back')}</button>
				${this.moreOpen
					? html`<hex-nest nested .elements=${more.elements} .rule=${this.rule} .page=${this.page} .pages=${this.pages} .session=${this.session}></hex-nest>`
					: nothing}
			</dialog>`;
	}

	async #openMore() {
		this.moreOpen = true;
		await this.updateComplete;
		this.renderRoot.querySelector<HTMLDialogElement>('dialog.more')?.showModal();
	}

	/** The incident shown: under the `incident` rule, never in edit mode nor in a « +n » nest. */
	#alert() {
		return this.rule === 'incident' && !this.editing && !this.nested ? this.incident : null;
	}

	#time(at: string) {
		const d = new Date(at);
		return isNaN(d.getTime()) ? '' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	}

	#name(id: string) {
		return this.elements.find((e) => e.id === id)?.name ?? '';
	}

	#cells(id: string) {
		const e = this.elements.find((x) => x.id === id);
		return e ? cellsOf(e) : 1;
	}

	/** Every cell an element covers, with its id (a double element twice), but `except`'s. */
	#covered(except = ''): [string, Cell][] {
		return [...this.#placed].filter(([id]) => id !== except).flatMap(([id, c]) => coveredCells(c, this.#cells(id)).map((x): [string, Cell] => [id, x]));
	}

	#emit(element: string, cell: Cell | null) {
		this.dispatchEvent(new CustomEvent('eria-place', { detail: { element, cell }, bubbles: true, composed: true }));
	}

	#pick(id: string) {
		const from = this.selected;
		if (!from || from === id) {
			this.selected = from === id ? null : id;
			this.status = this.selected ? t('chosen', { name: this.#name(id) }) : '';
			return;
		}
		// Another element is chosen: the two swap cells, when they take as many.
		if (this.#cells(from) !== this.#cells(id)) {
			this.status = t('swapNo', { a: this.#name(from), b: this.#name(id) });
			return;
		}
		this.#emit(from, this.#placed.get(id)!);
		this.#emit(id, this.#placed.get(from)!);
		this.status = t('swapped', { a: this.#name(from), b: this.#name(id) });
		this.selected = null;
		this.#refocus = from;
	}

	#drop(cell: Cell) {
		// Nothing chosen: add an element in this cell (the app's « Ajouter » window).
		if (!this.selected) {
			this.#added = String(cell);
			this.dispatchEvent(new CustomEvent('eria-add', { detail: { cell }, bubbles: true, composed: true }));
			return;
		}
		const id = this.selected;
		// A double element takes this cell and its right neighbour, or the pair ending here.
		const anchor = fit(cell, this.#cells(id), new Set(this.#covered(id).map(([, c]) => String(c))));
		if (!anchor) {
			this.status = t('noPair', { name: this.#name(id) });
			return;
		}
		this.#emit(id, anchor);
		this.status = t('placed', { name: this.#name(id), n: ringOf(anchor) });
		this.selected = null;
		this.#refocus = id;
	}

	/** « Libérer »: the element leaves its chosen cell; the nest places it in its zone. */
	#free(id: string) {
		this.#emit(id, null);
		this.status = t('freed', { name: this.#name(id) });
		this.selected = null;
		this.#refocus = id;
	}

		/** « Réglages »: the app opens its settings panel of the element. */
	#settings(id: string) {
		this.#settingsOf = { id, cell: String(this.#placed.get(id)) };
		this.dispatchEvent(new CustomEvent('eria-settings', { detail: { element: id }, bubbles: true, composed: true }));
	}

	/** Position of a slot: the center of its cell, or of its two cells when double. */
	#at([q, r]: Cell, cells = 1) {
		const { x, y } = axialToPixel(q, r, this.size, this.size * GAP);
		const dx = cells === 2 ? (this.size * (1 + GAP)) / 2 : 0;
		return `left:calc(50% + ${x + dx}px);top:calc(50% + ${y}px)`;
	}

	#orbit() {
		const d = (2 * this.#rings + 1.6) * this.size;
		return html`<svg class="orbit" aria-hidden="true" viewBox="0 0 200 200" style="inline-size:${d}px;block-size:${d}px">
			${svg`<g class="o1"><circle cx="100" cy="100" r="99" fill="none" stroke="var(--eria-line)" stroke-width=".5" stroke-dasharray="1 2.4" /></g>
			<g class="o2">
				<circle cx="100" cy="100" r="93" fill="none" stroke="color-mix(in oklab, var(--eria-accent) 45%, transparent)" stroke-width=".45" stroke-dasharray="46 14 4 14" />
				<circle cx="100" cy="7" r="1.5" fill="var(--eria-accent)" />
			</g>`}
		</svg>`;
	}

	/** The widget of an element: the one already drawn when the app picked the same tag, with fresh props. */
	#widgetOf(e: ThemeElement): HTMLElement | undefined {
		if (!e.spec) return undefined;
		const kept = this.#widgets.get(e.id);
		if (kept?.localName === e.spec.tag) {
			Object.assign(kept, e.spec.props);
			return kept;
		}
		const drawn = widget(e);
		if (drawn) this.#widgets.set(e.id, drawn);
		return drawn;
	}

	#element(e: ThemeElement, index: number) {
		const cell = this.#placed.get(e.id)!;
		const pinned = isCell(e.options?.cell);
		const drawn = this.#widgetOf(e);
		const body =
			drawn ??
			html`<div class="gone">
				<div class="cell">
					${hexFrame()}
					<div class="hit">
						<span class="label">${e.name}</span>
						<span class="state">${e.reason === 'missing' ? t('missing') : e.reason === 'denied' ? t('denied') : t('unshown')}</span>
					</div>
				</div>
			</div>`;
		return html`<div class=${e.hidden ? 'slot hidden-el' : 'slot'} data-id=${e.id} style="${this.#at(cell, cellsOf(e))};--eria-hex-index:${index + 1}">
			${this.editing
				? html`<div class="moving inert" inert>${body}</div>
						${pinned ? html`<span class="pin" aria-hidden="true">${PIN}</span>` : nothing}
						<button class="pick" aria-pressed=${this.selected === e.id ? 'true' : 'false'} @click=${() => this.#pick(e.id)}>
							<span class="vh">${t('move', { name: e.name })}${e.hidden ? ` ${t('hiddenMark')}` : ''}${pinned ? `, ${t('pinnedMark')}` : ''}</span>
						</button>
						${this.selected === e.id
							? html`<div class="tools">
									<button class="settings" @click=${() => this.#settings(e.id)}>${t('settings')}<span class="vh"> ${e.name}</span></button>
									${pinned
										? html`<button class="settings" @click=${() => this.#free(e.id)}>${t('free')}<span class="vh"> ${e.name}</span></button>`
										: nothing}
								</div>`
							: nothing}`
				: body}
		</div>`;
	}

	protected render() {
		const order = spiral(this.#rings).map(String);
		const elements = [...this.#shown].sort(
			(a, b) => order.indexOf(String(this.#placed.get(a.id))) - order.indexOf(String(this.#placed.get(b.id)))
		);
		const taken = new Set(this.#covered().map(([, c]) => String(c)));
		const free = this.editing ? spiral(this.#rings).filter((c) => !taken.has(String(c))) : [];
		return html`<h1 class="vh">${this.page?.title ?? ''}</h1>
			${this.nested ? nothing : html`<div class="account" ?inert=${this.editing}><hex-account .session=${this.session}></hex-account></div>`}
			${this.#alert()
				? html`<p class="alert-banner" role="alert">${t('alertBanner', { title: this.#alert()!.title, time: this.#time(this.#alert()!.at) })}</p>`
				: nothing}
			<div style="--size:${this.size}px;--eria-hex-gap:${this.size * GAP}px">
				${this.nested ? nothing : this.#orbit()}
				${this.editing
					? html`<p class="hintbar" aria-hidden="true">
							${t('editHint')}${this.rule === 'all' && this.elements.some((e) => e.rules) ? html`<br />${t('previewHint')}` : nothing}
						</p>`
					: nothing}
				<div class="slot" style="${this.#at([0, 0])}">
					${this.#alert()
						? html`<div class="cell incident">
								${hexFrame()}
								<div class="hit" style="cursor:default">
									<span class="label">${this.#alert()!.title}</span>
									<span class="state">${this.#alert()!.body ? `${this.#alert()!.body} · ` : ''}${this.#time(this.#alert()!.at)}</span>
								</div>
								<span class="badge" aria-hidden="true">!</span>
							</div>`
						: html`<hex-logo class=${this.editing ? 'inert' : ''}></hex-logo>`}
				</div>
				${elements.map((e, i) => this.#element(e, i))}
				${this.#renderMore()}
				${free.map(
					(c) => html`<div class="slot" style=${this.#at(c)}>
						<button class="free" data-cell=${String(c)} @click=${() => this.#drop(c)}>
							${hexFrame()}<span class="hint" aria-hidden="true">+</span>
							<span class="vh">${t(this.selected ? 'freeCell' : 'addHere', { n: ringOf(c) })}</span>
						</button>
					</div>`
				)}
			</div>
			${this.notices.length && !this.editing && !this.nested
				? html`<div class="notices"><hex-notices .notices=${this.notices}></hex-notices></div>`
				: nothing}
			<p class="vh" role="status">${this.status}</p>
			${this.nested ? nothing : html`<hex-toasts></hex-toasts>`}`;
	}
}
