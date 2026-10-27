import { LitElement, css, getLocale, html, nothing, svg, unsafeCSS, widget, type Notice, type PropertyValues, type ThemeElement } from '/_sdk/eria-widgets.js';
import { backdropStyles } from './backdrop';
import { hexFrame, hexStyles } from './base';
import { HEX_CLIP } from './geometry';
import { t } from './i18n';
import { NARROW } from './side';
import './icon';
import './notices';

type Local = string | Record<string, string>;
const local = (v: Local | undefined) => (typeof v === 'string' ? v : v ? (v[getLocale()] ?? v.fr ?? Object.values(v)[0] ?? '') : '');

/** One image layer of a room: shown when its element is lit (`on`) or not (`off`). */
export interface RoomLayer {
	id: string;
	name: Local;
	file: string;
	when: 'on' | 'off';
	/** CSS blend mode; `screen` adds light. */
	blend?: string;
}

/**
 * Images of a room, shipped with the theme for now (`rooms/<id>/room.json`):
 * the isometric render with everything off (`base`), one transparent layer per
 * element state, all with the same framing, and the floor plan with this room
 * highlighted (`plan`, an SVG shown as an image: no script can run).
 */
export interface Room {
	name: Local;
	width: number;
	height: number;
	base: string;
	plan?: string;
	layers: RoomLayer[];
}

const urls = import.meta.glob<string>('../rooms/*/*.svg', { query: '?url', import: 'default', eager: true });
const manifests = import.meta.glob<Room>('../rooms/*/room.json', { import: 'default', eager: true });
const idOf = (path: string) => path.split('/').at(-2)!;

/** The rooms Hex ships (demo images), by id. */
export const rooms: Record<string, Room> = Object.fromEntries(Object.entries(manifests).map(([path, room]) => [idOf(path), room]));
const fileUrl = (room: string, file: string) => urls[`../rooms/${room}/${file}`];

/** An anchor on the image, in % of its width and height (`cell` of the element for this page type). */
type Anchor = [number, number];
const anchorOf = (cell: unknown): Anchor | null =>
	Array.isArray(cell) && cell.length === 2 && cell.every((v) => typeof v === 'number' && v >= 0 && v <= 100) ? [cell[0], cell[1]] : null;
const round = (v: number) => Math.round(Math.max(0, Math.min(100, v)) * 10) / 10;

interface Leader {
	d: string;
	color: string;
}

/**
 * Page of one room (layout « piece »): a bar on top (back hexagon, title, floor
 * plan, the elements put in the bar, account hexagon), the isometric render of
 * the room in the middle with its elements' hexagons on both sides, each joined
 * to its place on the image by a dotted line, and the notifications at the
 * bottom. The render shows the layers of the elements' current states.
 *
 * Each element's `cell` is its anchor on the image ([x, y] in %): the hexagons
 * go to the side of their anchor, sorted from top to bottom so the lines do not
 * cross. On a phone the lines give way to numbers. In edit mode, choose an
 * element (« Déplacer ») then touch the image; the arrows adjust it, Escape
 * cancels; `eria-place {element, cell}` as in the nest.
 */
export class HexRoom extends LitElement {
	static properties = {
		page: { attribute: false },
		elements: { attribute: false },
		options: { attribute: false },
		themeOptions: { attribute: false },
		terminal: {},
		session: { attribute: false },
		pages: { attribute: false },
		editing: { type: Boolean, reflect: true },
		notices: { attribute: false },
		selected: { state: true },
		status: { state: true },
		lit: { state: true },
		leaders: { state: true }
	};

	static styles = [
		hexStyles,
		backdropStyles,
		css`
			:host {
				display: block;
				position: relative;
				min-block-size: 100svh;
				block-size: 100svh;
				overflow: hidden;
				color: var(--eria-ink, CanvasText);
				font-family: var(--eria-font, system-ui, sans-serif);
				inline-size: auto;
				aspect-ratio: auto;
			}
			/* Padding on an inner box: the app's reset (* { padding: 0 }) wins over :host. */
			.page {
				display: grid;
				grid-template-rows: auto minmax(0, 1fr) auto;
				gap: 0.75rem;
				box-sizing: border-box;
				block-size: 100%;
				padding: max(1rem, env(safe-area-inset-top)) 1.25rem max(1rem, env(safe-area-inset-bottom));
			}
			.panel {
				background: color-mix(in oklab, var(--eria-surface, Canvas) 62%, transparent);
				border: 1px solid color-mix(in oklab, var(--eria-line, GrayText) 35%, transparent);
				border-radius: 1rem;
				backdrop-filter: blur(8px);
				-webkit-backdrop-filter: blur(8px);
			}

			/* Bar */
			header {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				gap: 0.75rem 1.25rem;
				padding: 0.6rem 1rem;
			}
			.mini {
				--eria-hex-size: 3rem;
				position: relative;
				inline-size: 3rem;
				block-size: auto;
				aspect-ratio: 100 / 115.47;
				flex-shrink: 0;
			}
			.mini .frame polygon {
				stroke: var(--eria-nav, LinkText);
				stroke-width: 2px;
			}
			.mini .glyph {
				font-size: 1.2rem;
				color: var(--eria-nav, LinkText);
			}
			.mini .hit {
				padding: 0;
			}
			.titles {
				display: flex;
				flex-direction: column;
				min-inline-size: 8rem;
			}
			h1 {
				margin: 0;
				font-size: 1.75rem;
				line-height: 1.1;
			}
			.floor {
				margin: 0;
				color: var(--eria-muted, GrayText);
			}
			.plan {
				display: block;
				block-size: 4.5rem;
				inline-size: auto;
				max-inline-size: 18rem;
			}
			.barw {
				display: flex;
				flex-wrap: wrap;
				align-items: center;
				gap: 0.6rem;
				flex: 1 1 auto;
				min-inline-size: 0;
			}
			.barw {
				gap: 0.5rem 2rem;
			}
			.barw .slot {
				inline-size: auto;
			}
			.barw .slot > * {
				--eria-hex-size: 4.5rem;
			}
			.acct {
				appearance: none;
				display: flex;
				align-items: center;
				gap: 0.6rem;
				margin: 0 0 0 auto;
				padding: 0;
				border: 0;
				background: none;
				color: inherit;
				font: inherit;
				cursor: pointer;
				text-align: start;
			}
			.acct .mini .frame polygon {
				stroke: var(--eria-accent, LinkText);
				fill: color-mix(in oklab, var(--eria-accent, LinkText) 14%, var(--eria-hex-surface, Canvas));
			}
			.acct.guest .mini .frame polygon {
				stroke: var(--eria-hex-edge, GrayText);
				stroke-dasharray: 4 4;
				fill: var(--eria-hex-surface, Canvas);
			}
			.acct .mini .glyph {
				position: absolute;
				inset: 0;
				display: grid;
				place-items: center;
				color: var(--eria-accent, LinkText);
				font-weight: 700;
			}
			.acct:focus-visible {
				outline: none;
			}
			.acct:focus-visible .mini .frame polygon,
			.mini:has(.hit:focus-visible) .frame polygon {
				stroke: var(--eria-focus, Highlight);
				stroke-width: calc(var(--eria-focus-width, 3px) * 1.5);
				stroke-dasharray: none;
			}
			.acct-text {
				display: flex;
				flex-direction: column;
			}
			.acct-text b {
				font-weight: 700;
			}
			.acct-text span {
				font-size: 0.875rem;
				color: var(--eria-muted, GrayText);
			}

			/* Room */
			main {
				position: relative;
				container-type: size;
				display: grid;
				grid-template-columns: auto minmax(0, 1fr) auto;
				align-items: center;
				gap: 1.5rem;
				min-block-size: 0;
			}
			.col {
				--eria-hex-size: clamp(5.5rem, calc((100cqh - (var(--n) - 1) * 0.75rem) / (var(--n) * 1.1547)), 8.5rem);
				display: flex;
				flex-direction: column;
				justify-content: space-evenly;
				gap: 0.75rem;
				block-size: 100%;
				min-inline-size: var(--eria-hex-size);
				z-index: 1;
			}
			.slot {
				position: relative;
				inline-size: var(--eria-hex-size);
			}
			.scene {
				position: relative;
				justify-self: center;
				inline-size: min(100%, calc(100cqh * var(--ratio)));
				aspect-ratio: var(--ratio);
			}
			.scene img {
				position: absolute;
				inset: 0;
				inline-size: 100%;
				block-size: 100%;
				user-select: none;
				-webkit-user-drag: none;
			}
			.layer {
				opacity: 0;
				pointer-events: none;
			}
			.layer.on {
				opacity: 1;
			}
			@media (prefers-reduced-motion: no-preference) {
				.layer {
					transition: opacity calc(0.5s * var(--eria-motion-time, 1)) ease;
				}
			}
			.mark {
				position: absolute;
				translate: -50% -50%;
				inline-size: 0.9rem;
				block-size: 0.9rem;
				border-radius: 50%;
				box-sizing: border-box;
				border: 2px solid var(--c);
				background: color-mix(in oklab, var(--eria-bg, Canvas) 55%, transparent);
				box-shadow: inset 0 0 0 2.5px color-mix(in oklab, var(--eria-bg, Canvas) 55%, transparent), inset 0 0 0 10px var(--c);
				pointer-events: none;
			}
			.mark .n,
			.slot .n {
				display: none;
			}
			.leaders {
				position: absolute;
				inset: 0;
				inline-size: 100%;
				block-size: 100%;
				overflow: visible;
				pointer-events: none;
			}
			.leaders path {
				fill: none;
				stroke-width: 1.5;
				stroke-dasharray: 2 5;
				stroke-linecap: round;
			}
			.slot > .gone {
				aspect-ratio: 100 / 115.47;
			}
			.gone .frame polygon {
				fill: none;
				stroke-dasharray: 5 4;
			}
			.gone .hit {
				cursor: default;
			}
			.none {
				margin: auto;
				color: var(--eria-muted, GrayText);
			}

			/* Edit mode */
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
				cursor: pointer;
			}
			.free {
				position: relative;
				display: block;
				inline-size: var(--eria-hex-size);
				aspect-ratio: 100 / 115.47;
			}
			.free .frame polygon {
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
			.moving {
				pointer-events: none;
			}
			.slot:has(.pick[aria-pressed='true']) .frame polygon,
			.slot:has(.pick:focus-visible) .frame polygon,
			.free:focus-visible .frame polygon {
				stroke: var(--eria-focus, Highlight);
				stroke-width: calc(var(--eria-focus-width, 3px) * 1.5);
				stroke-dasharray: none;
			}
			/* The widget's outline is in its own shadow: the chosen or focused one gets an outline around it. */
			.slot:has(.pick[aria-pressed='true']) .moving {
				outline: 2px dashed var(--eria-focus, Highlight);
				outline-offset: 0.4rem;
			}
			.slot:has(.pick:focus-visible) .moving {
				outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
				outline-offset: 0.4rem;
			}
			.drop {
				appearance: none;
				position: absolute;
				inset: 0;
				margin: 0;
				padding: 0;
				border: 2px dashed var(--eria-line, GrayText);
				border-radius: 0.75rem;
				background: none;
				cursor: crosshair;
			}
			.drop[aria-disabled='true'] {
				cursor: default;
			}
			.drop:focus-visible {
				outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
				outline-offset: 2px;
			}
			.hintbar {
				flex-basis: 100%;
				margin: 0;
				color: var(--eria-muted, GrayText);
			}

			.foot {
				display: flex;
				justify-content: center;
			}
			.foot hex-notices {
				inline-size: min(60rem, 100%);
			}
			.foot:has(hex-notices[hidden]) {
				display: none;
			}

			/* Phone: the lines give way to numbers; hexagons under the image. */
			@media ${unsafeCSS(NARROW)} {
				:host {
					block-size: auto;
					overflow: visible;
				}
				.page {
					grid-template-rows: auto auto auto;
					block-size: auto;
					padding-inline: 0.75rem;
				}
				.plan {
					order: 2;
					block-size: 3.5rem;
				}
				.barw {
					order: 3;
				}
				main {
					container-type: inline-size;
					display: flex;
					flex-direction: column;
					gap: 1rem;
				}
				.scene {
					order: -1;
					inline-size: 100%;
				}
				.col {
					--eria-hex-size: 6.75rem;
					flex-direction: row;
					flex-wrap: wrap;
					justify-content: center;
					block-size: auto;
				}
				.leaders {
					display: none;
				}
				.mark {
					inline-size: 1.5rem;
					block-size: 1.5rem;
					box-shadow: none;
					display: grid;
					place-items: center;
					font-size: 0.75rem;
					font-weight: 700;
					color: var(--eria-ink, CanvasText);
					background: color-mix(in oklab, var(--eria-bg, Canvas) 80%, transparent);
				}
				.mark .n {
					display: inline;
				}
				.slot .n {
					display: grid;
					place-items: center;
					position: absolute;
					inset-block-start: 0;
					inset-inline-start: 0;
					inline-size: 1.5rem;
					block-size: 1.5rem;
					border-radius: 50%;
					border: 2px solid var(--c);
					background: var(--eria-bg, Canvas);
					font-size: 0.75rem;
					font-weight: 700;
					z-index: 2;
				}
			}
			@media (forced-colors: active) {
				.mark {
					forced-color-adjust: none;
					border-color: CanvasText;
					background: Canvas;
				}
				.leaders path {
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
	declare notices: Notice[];
	declare selected: string | null;
	declare status: string;
	/** Lit state of each element (from its widget's `hex-lit`). */
	declare lit: Record<string, boolean>;
	declare leaders: Leader[];

	#widgets = new Map<string, HTMLElement>();
	#observer = new ResizeObserver(() => this.#measure());
	#narrow = matchMedia(NARROW);
	#refocus: string | null = null;

	constructor() {
		super();
		this.elements = [];
		this.pages = [];
		this.options = {};
		this.editing = false;
		this.notices = [];
		this.selected = null;
		this.status = '';
		this.lit = {};
		this.leaders = [];
	}

	connectedCallback() {
		super.connectedCallback();
		this.#observer.observe(this);
		this.#narrow.addEventListener('change', this.#measure);
		this.addEventListener('keydown', this.#onKey);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.#observer.disconnect();
		this.#narrow.removeEventListener('change', this.#measure);
		this.removeEventListener('keydown', this.#onKey);
	}

	protected firstUpdated() {
		this.renderRoot.addEventListener('hex-lit', (e) => {
			const id = this.#idOf(e.target as HTMLElement);
			if (id) this.lit = { ...this.lit, [id]: (e as CustomEvent<{ lit: boolean }>).detail.lit };
		});
	}

	#idOf(el: HTMLElement) {
		for (const [id, w] of this.#widgets) if (w === el) return id;
		return undefined;
	}

	#onKey = (e: KeyboardEvent) => {
		if (e.key === 'Escape' && this.selected) {
			this.#refocus = this.selected;
			this.selected = null;
			this.status = '';
			e.stopPropagation();
		}
	};

	get #room(): { id: string; room: Room } | undefined {
		const id = String(this.options?.room ?? '') || Object.keys(rooms)[0];
		return rooms[id] ? { id, room: rooms[id] } : undefined;
	}

	#zone(e: ThemeElement) {
		return e.options?.zone === 'bar' ? 'bar' : 'room';
	}

	/** Hexagons of each side, sorted by their anchor from the top; those without one fill the shorter side. */
	get #sides() {
		const placed = this.elements.filter((e) => this.#zone(e) === 'room');
		const start: ThemeElement[] = [];
		const end: ThemeElement[] = [];
		const loose: ThemeElement[] = [];
		for (const e of placed) {
			const a = anchorOf(e.options?.cell);
			if (!a) loose.push(e);
			else (a[0] <= 50 ? start : end).push(e);
		}
		const y = (e: ThemeElement) => anchorOf(e.options?.cell)![1];
		start.sort((a, b) => y(a) - y(b));
		end.sort((a, b) => y(a) - y(b));
		for (const e of loose) (start.length <= end.length ? start : end).push(e);
		return { start, end };
	}

	protected willUpdate(changed: PropertyValues<this>) {
		if (changed.has('elements')) {
			const ids = new Set(this.elements.map((e) => e.id));
			for (const id of this.#widgets.keys()) if (!ids.has(id)) this.#widgets.delete(id);
		}
		if (changed.has('editing') && !this.editing) this.selected = null;
	}

	protected updated(changed: PropertyValues<this>) {
		if (!changed.has('leaders')) this.#measure();
		if (this.#refocus) {
			this.renderRoot.querySelector<HTMLElement>(`[data-id="${CSS.escape(this.#refocus)}"] .pick`)?.focus();
			this.#refocus = null;
		}
	}

	/** Lines from each hexagon to its anchor, in the coordinates of <main>. */
	#measure = () => {
		const main = this.renderRoot.querySelector('main');
		const scene = this.renderRoot.querySelector('.scene');
		if (!main || !scene || this.#narrow.matches) {
			if (this.leaders.length) this.leaders = [];
			return;
		}
		const m = main.getBoundingClientRect();
		const s = scene.getBoundingClientRect();
		const leaders: Leader[] = [];
		for (const slot of this.renderRoot.querySelectorAll<HTMLElement>('main .slot[data-id]')) {
			const e = this.elements.find((x) => x.id === slot.dataset.id);
			const a = e && anchorOf(e.options?.cell);
			if (!e || !a) continue;
			const r = slot.getBoundingClientRect();
			const left = slot.parentElement!.classList.contains('start');
			const x0 = (left ? r.right : r.left) - m.left;
			const y0 = r.top + r.height / 2 - m.top;
			const ax = s.left - m.left + (a[0] / 100) * s.width;
			const ay = s.top - m.top + (a[1] / 100) * s.height;
			const elbow = x0 + (left ? 1 : -1) * Math.min(24, Math.abs(ax - x0) / 3);
			leaders.push({ d: `M${x0.toFixed(1)},${y0.toFixed(1)} H${elbow.toFixed(1)} L${ax.toFixed(1)},${ay.toFixed(1)}`, color: this.#color(e) });
		}
		const key = (l: Leader[]) => l.map((x) => x.d + x.color).join('|');
		if (key(leaders) !== key(this.leaders)) this.leaders = leaders;
	};

	/** Category color when lit, the line color otherwise. */
	#color(e: ThemeElement) {
		const w = this.#widgets.get(e.id) as (HTMLElement & { category?: string }) | undefined;
		return this.lit[e.id] && w?.category ? `var(--eria-cat-${w.category}, var(--eria-accent))` : 'var(--eria-line, GrayText)';
	}

	#widgetOf(e: ThemeElement): HTMLElement | undefined {
		if (!e.spec) return undefined;
		const kept = this.#widgets.get(e.id);
		const props = e.spec.props;
		if (kept?.localName === e.spec.tag) {
			Object.assign(kept, props);
			return kept;
		}
		const drawn = widget({ ...e, spec: { ...e.spec, props } });
		if (drawn) this.#widgets.set(e.id, drawn);
		return drawn;
	}

	#emit(element: string, cell: Anchor) {
		this.dispatchEvent(new CustomEvent('eria-place', { detail: { element, cell }, bubbles: true, composed: true }));
	}

	#name(id: string | null) {
		return this.elements.find((e) => e.id === id)?.name ?? '';
	}

	#pick(id: string) {
		this.selected = this.selected === id ? null : id;
		this.status = this.selected ? t('chosenRoom', { name: this.#name(id) }) : '';
	}

	#place(id: string, a: Anchor) {
		const cell: Anchor = [round(a[0]), round(a[1])];
		this.#emit(id, cell);
		this.status = t('anchored', { name: this.#name(id), x: Math.round(cell[0]), y: Math.round(cell[1]) });
	}

	#drop = (ev: MouseEvent) => {
		const id = this.selected;
		if (!id) return;
		const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
		// Keyboard activation has no pointer: the center, or where it already is.
		const a: Anchor =
			ev.detail === 0
				? (anchorOf(this.elements.find((e) => e.id === id)?.options?.cell) ?? [50, 50])
				: [((ev.clientX - r.left) / r.width) * 100, ((ev.clientY - r.top) / r.height) * 100];
		this.#place(id, a);
	};

	#nudge = (ev: KeyboardEvent) => {
		const id = this.selected;
		const steps: Record<string, Anchor> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
		const step = steps[ev.key];
		if (!id || !step) return;
		ev.preventDefault();
		const a = anchorOf(this.elements.find((e) => e.id === id)?.options?.cell) ?? [50, 50];
		const k = ev.shiftKey ? 5 : 1;
		this.#place(id, [a[0] + step[0] * k, a[1] + step[1] * k]);
	};

	#back() {
		const id = String(this.options?.back ?? '') || this.pages.find((p) => p.id !== this.page?.id)?.id;
		return this.pages.find((p) => p.id === id);
	}

	#go = (e: Event, page: string) => {
		e.preventDefault();
		this.dispatchEvent(new CustomEvent('eria-navigate', { detail: { page }, bubbles: true, composed: true }));
	};

	#account() {
		const s = this.session;
		const signedIn = s?.signedIn ?? false;
		const initial = (s?.name ?? '').trim().charAt(0).toUpperCase();
		return html`<button
			class="acct ${signedIn ? '' : 'guest'}"
			@click=${() => this.dispatchEvent(new CustomEvent(signedIn ? 'eria-signout' : 'eria-signin', { bubbles: true, composed: true }))}
		>
			<span class="mini" aria-hidden="true">${hexFrame()}<span class="glyph">${signedIn ? initial : nothing}</span></span>
			<span class="acct-text">
				${signedIn ? html`<b>${s!.name}</b><span>${t('signOut')}</span>` : html`<b>${t('login')}</b><span>${t('fullAccess')}</span>`}
			</span>
		</button>`;
	}

	#slot(e: ThemeElement, n: number) {
		const drawn = this.#widgetOf(e);
		const body =
			drawn ??
			html`<div class="cell gone">
				${hexFrame()}
				<div class="hit"><span class="label">${e.name}</span><span class="state">${e.reason === 'missing' ? t('missing') : t('unshown')}</span></div>
			</div>`;
		const anchored = anchorOf(e.options?.cell) !== null;
		return html`<div class="slot" data-id=${e.id} style="--c:${this.#color(e)}">
			${anchored && n ? html`<span class="n" aria-hidden="true">${n}</span>` : nothing}
			${this.editing
				? html`<div class="moving" inert>${body}</div>
						<button class="pick" aria-pressed=${this.selected === e.id ? 'true' : 'false'} @click=${() => this.#pick(e.id)}>
							<span class="vh">${t('move', { name: e.name })}</span>
						</button>`
				: body}
		</div>`;
	}

	#scene(found: { id: string; room: Room }, numbered: ThemeElement[]) {
		const { id, room } = found;
		const title = this.page?.title ?? '';
		const byLayer = new Map(this.elements.filter((e) => e.options?.layer).map((e) => [String(e.options.layer), e.id]));
		const selected = this.selected;
		return html`<div class="scene" style="--ratio:${room.width} / ${room.height}">
			<img src=${fileUrl(id, room.base)} alt=${t('roomAlt', { title })} draggable="false" />
			${room.layers.map((l) => {
				const owner = byLayer.get(l.id);
				const on = owner !== undefined && this.lit[owner] !== undefined && this.lit[owner] === (l.when === 'on');
				return html`<img class="layer ${on ? 'on' : ''}" src=${fileUrl(id, l.file)} alt="" draggable="false" style=${l.blend ? `mix-blend-mode:${l.blend}` : ''} />`;
			})}
			${numbered.map((e, i) => {
				const a = anchorOf(e.options?.cell)!;
				return html`<span class="mark" aria-hidden="true" style="left:${a[0]}%;top:${a[1]}%;--c:${this.#color(e)}"><span class="n">${i + 1}</span></span>`;
			})}
			${this.editing
				? html`<button
						class="drop"
						aria-label=${selected ? t('dropHere', { name: this.#name(selected) }) : t('dropNone')}
						aria-disabled=${selected ? 'false' : 'true'}
						aria-describedby="room-hint"
						@click=${this.#drop}
						@keydown=${this.#nudge}
					></button>`
				: nothing}
		</div>`;
	}

	protected render() {
		const found = this.#room;
		const title = this.page?.title ?? '';
		const back = this.#back();
		const plan = found?.room.plan ? fileUrl(found.id, found.room.plan) : undefined;
		const floor = String(this.options?.floor ?? '');
		const { start, end } = this.#sides;
		const numbered = [...start, ...end].filter((e) => anchorOf(e.options?.cell));
		const num = (e: ThemeElement) => numbered.indexOf(e) + 1;
		const bar = this.elements.filter((e) => this.#zone(e) === 'bar');
		const n = Math.max(1, start.length, end.length + (this.editing ? 1 : 0));
		return html`<div class="page"><header class="panel">
				${back
					? html`<div class="mini cell">
							${hexFrame()}
							<a class="hit" href="/page/${back.id}" aria-label=${t('backTo', { title: back.title })} @click=${(e: Event) => this.#go(e, back.id)}>
								<hex-icon class="glyph back" name="arrow" style="rotate:180deg"></hex-icon>
							</a>
						</div>`
					: nothing}
				<div class="titles">
					<h1>${title}</h1>
					${floor ? html`<p class="floor">${floor}</p>` : nothing}
				</div>
				${plan ? html`<img class="plan" src=${plan} alt=${t('planAlt', { title })} />` : nothing}
				<div class="barw">${bar.map((e) => this.#slot(e, 0))}</div>
				${this.#account()}
				${this.editing ? html`<p class="hintbar" id="room-hint">${t('roomHint')}</p>` : nothing}
			</header>
			<main style="--n:${n}">
				<div class="col start">${start.map((e) => this.#slot(e, num(e)))}</div>
				${found ? this.#scene(found, numbered) : html`<p class="none">${t('noRoom')}</p>`}
				<div class="col end">
					${end.map((e) => this.#slot(e, num(e)))}
					${this.editing
						? html`<button
								class="free"
								@click=${() => this.dispatchEvent(new CustomEvent('eria-add', { detail: { cell: null }, bubbles: true, composed: true }))}
							>
								${hexFrame()}<span class="hint" aria-hidden="true">+</span><span class="vh">${t('addElement')}</span>
							</button>`
						: nothing}
				</div>
				<svg class="leaders" aria-hidden="true">
					${this.leaders.map((l) => svg`<path d=${l.d} style="stroke:${l.color}"></path>`)}
				</svg>
			</main>
			<div class="foot">${this.notices.length && !this.editing ? html`<hex-notices .notices=${this.notices}></hex-notices>` : nothing}</div></div>
			<p class="vh" role="status">${this.status}</p>`;
	}
}
