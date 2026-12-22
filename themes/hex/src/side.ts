// Indicators beside the nest (clock, readings, consumption). Two shapes:
// a column block (tablet, desktop) and a compact chip (phone, under the nest),
// chosen by `shape` — "auto" follows the screen width.
import {
	EriaWidget,
	css,
	getLocale,
	html,
	type CSSResultGroup,
	type HistorySeries,
	type ReactiveController,
	type ReactiveControllerHost,
	type TemplateResult,
	type ThemeElement
} from '/_sdk/eria-widgets.js';
import type { ThingHandle } from './base';
import { detailDialog, type Readout } from './detail';

export type SideShape = 'auto' | 'column' | 'chip';
export type SideAlign = 'start' | 'end';

/**
 * Below this width the columns would squeeze the nest (two columns of ~15rem
 * plus a nest of at least ~22rem): "auto" indicators become chips.
 */
export const NARROW = '(max-width: 52rem)';

/** Re-renders its host when the screen crosses the phone width. */
export class NarrowController implements ReactiveController {
	#mq = matchMedia(NARROW);
	#host: ReactiveControllerHost;
	#change = () => this.#host.requestUpdate();

	constructor(host: ReactiveControllerHost) {
		this.#host = host;
		host.addController(this);
	}
	hostConnected() {
		this.#mq.addEventListener('change', this.#change);
	}
	hostDisconnected() {
		this.#mq.removeEventListener('change', this.#change);
	}
	/** Chip or column for this shape, now. */
	isChip(shape: SideShape) {
		return shape === 'chip' || (shape === 'auto' && this.#mq.matches);
	}
}

/** After the caption: says that touching the widget opens something. */
export const chevron = () => html`<svg class="more" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>`;

/** The widget as a link to a page (its « Au toucher » setting): the app opens it (THEMES.md, eria-navigate). */
export function pageLink(host: HTMLElement, page: string, content: TemplateResult): TemplateResult {
	const open = (e: Event) => {
		e.preventDefault();
		host.dispatchEvent(new CustomEvent('eria-navigate', { detail: { page }, bubbles: true, composed: true }));
	};
	return html`<a class="open" href="/page/${page}" @click=${open}>${content}</a>`;
}

/** A value of another device chosen in the settings (theme.json, options of kind `property`). */
export interface Linked {
	thing: ThingHandle;
	property: string;
	schema?: Partial<Property>;
	label: string;
}

/** What the page tells a widget of its columns, besides the app's props. */
export const sideProperties = {
	shape: { reflect: true },
	align: { reflect: true },
	framed: { type: Boolean, reflect: true },
	page: {}
};

/** A widget beside the nest that shows values of a Thing. */
export abstract class HexSide extends EriaWidget {
	/** Drawn in the columns beside the nest (read by hex-nest and hex-preview). */
	static side = true;
	static properties = { ...EriaWidget.properties, ...sideProperties, options: { attribute: false }, linked: { attribute: false } };
	static styles: CSSResultGroup = [];

	declare shape: SideShape;
	declare align: SideAlign;
	/** Surface and outline behind the widget (« Cadre »). */
	declare framed: boolean;
	/** Id of the page it opens, '' for its own detail. */
	declare page: string;
	declare linked: Record<string, Linked> | undefined;

	protected narrow = new NarrowController(this);
	protected detail = new SideDetail(this);

	constructor() {
		super();
		this.shape = 'auto';
		this.align = 'start';
		this.framed = false;
		this.page = '';
	}

	/** Its chip on a phone, its column block elsewhere, and its detail. */
	protected renderSide(chip: () => TemplateResult, column: () => TemplateResult, detail: TemplateResult) {
		const shape = this.narrow.isChip(this.shape)
			? html`<span class="chip">${chip()}${this.detail.chevron()}</span>`
			: html`<span class="col">${column()}</span>`;
		return html`${this.detail.wrap(shape)}${detail}`;
	}

	protected caption() {
		return html`<span class="cap">${this.label}${this.detail.chevron()}</span>`;
	}
}

/**
 * The detail of a side reading (mockup « Bord de page »): once one of its
 * properties is recorded, the reading becomes a button, with a chevron after
 * its caption, that opens its value large and its « Historique » on « 24 h ».
 * With a page chosen, it is a link to that page instead.
 */
export class SideDetail implements ReactiveController {
	/** One of the properties is recorded: there is something to open. */
	shown = false;
	#host: HexSide;

	constructor(host: HexSide) {
		this.#host = host;
		host.addController(this);
	}
	hostConnected() {}

	/** The reading, as a button when it has a history. */
	wrap(content: TemplateResult): TemplateResult {
		if (this.#host.page) return pageLink(this.#host, this.#host.page, content);
		if (!this.shown) return content;
		return html`<button class="open" aria-haspopup="dialog" @click=${() => this.#host.renderRoot.querySelector('dialog')?.showModal()}>
			${content}
		</button>`;
	}

	/** After the caption: says there is a detail or a page behind. */
	chevron() {
		return this.shown || this.#host.page ? chevron() : '';
	}

	/** The dialog, always rendered: its « Historique » finds out what is recorded. */
	dialog(readout: Readout, properties: string[], schemas: EriaWidget['schemas']): TemplateResult {
		const h = this.#host;
		const shown = (e: Event) => {
			this.shown = (e.target as Element).hasAttribute('shown');
			h.requestUpdate();
		};
		return detailDialog(
			h.label,
			readout,
			html`<hex-history .thing=${h.thing} .properties=${properties} .schemas=${schemas} .period=${'day'} @shown=${shown}></hex-history>`
		);
	}
}

/** How often the recorded values shown beside the nest are read again. */
const REFRESH_MS = 5 * 60_000;

/** The recorded values a side widget draws itself (curve, bars, litres of the day), read again every 5 minutes. */
export class SidePast implements ReactiveController {
	/** One per source; undefined: not recorded, not allowed, or not answered yet. */
	series: (HistorySeries | undefined)[] = [];
	#host: HexSide;
	#sources: () => { thing?: ThingHandle; property?: string }[];
	#span: () => { from: number; maxPoints: number };
	#asked: unknown[] = [];
	#load = 0;
	#timer?: ReturnType<typeof setInterval>;

	constructor(host: HexSide, sources: () => { thing?: ThingHandle; property?: string }[], span: () => { from: number; maxPoints: number }) {
		this.#host = host;
		this.#sources = sources;
		this.#span = span;
		host.addController(this);
	}
	hostConnected() {
		this.#timer = setInterval(() => void this.#read(), REFRESH_MS);
	}
	hostDisconnected() {
		clearInterval(this.#timer);
	}
	hostUpdated() {
		const asked = this.#sources().flatMap((s) => [s.thing, s.property]);
		if (asked.length === this.#asked.length && asked.every((x, i) => x === this.#asked[i])) return;
		this.#asked = asked;
		this.series = [];
		void this.#read();
	}

	async #read() {
		const load = ++this.#load;
		const { from, maxPoints } = this.#span();
		const series = await Promise.all(
			this.#sources().map(async ({ thing, property }, i) => {
				try {
					const [s] = (property && (await thing?.history?.([property], from, undefined, maxPoints))) || [];
					return s?.refused ? undefined : s;
				} catch {
					return this.series[i]; // no answer this time: the last known one stays
				}
			})
		);
		if (load !== this.#load) return;
		this.series = series;
		this.#host.requestUpdate();
	}
}

/** Follows the value chosen in the settings under `key` (a reading's second line). */
export class SideLinked implements ReactiveController {
	value: unknown;
	#host: HexSide;
	#key: string;
	#followed?: Linked;
	#stop?: () => void;

	constructor(host: HexSide, key: string) {
		this.#host = host;
		this.#key = key;
		host.addController(this);
	}
	hostDisconnected() {
		this.#stop?.();
		this.#followed = undefined;
	}
	hostConnected() {
		if (this.#host.hasUpdated) this.hostUpdated();
	}
	hostUpdated() {
		const l = this.#host.linked?.[this.#key];
		if (l?.thing === this.#followed?.thing && l?.property === this.#followed?.property) return;
		this.#stop?.();
		this.#followed = l;
		this.value = undefined;
		this.#stop = l?.thing.observe(l.property, (v) => {
			this.value = v;
			this.#host.requestUpdate();
		});
	}
}

/** The class of an element's widget, when it is one of the columns'. */
export const sideClass = (e: ThemeElement) => {
	const c = customElements.get(e.spec?.tag ?? '') as { side?: boolean; across?: boolean; caption?: () => string } | undefined;
	return c?.side ? c : undefined;
};

/** Gives a widget its look in a column, from its element's settings. */
export function dressSide(drawn: HTMLElement, e: ThemeElement, look: { shape: SideShape; align: SideAlign; pages?: { id: string }[] }) {
	const { frame, touch, go } = e.options as { frame?: string; touch?: string; go?: string };
	const page = touch || go || '';
	Object.assign(drawn, {
		shape: look.shape,
		align: look.align,
		framed: frame === 'on',
		// A page deleted since: the widget opens its detail again.
		page: look.pages?.some((p) => p.id === page) ? page : '',
		label: e.label || sideClass(e)?.caption?.() || e.name
	});
}

/** Number in the app's language: "21,5" in French. */
export function formatNumber(value: number, digits = 1): string {
	return new Intl.NumberFormat(getLocale(), { maximumFractionDigits: digits }).format(value);
}

/** Value + unit: no space before a bare "°" (21,5°); "°C", "%" and the others get one, as the app's values. */
export function withUnit(text: string, unit: string): string {
	if (!unit) return text;
	if (unit === '°') return `${text}${unit}`;
	return `${text} ${unit}`;
}

type Property = EriaWidget['schema'];

/** A value and its unit as the columns show it: « 14° », « 71 % ». */
export const reading = (value: unknown, schema: Partial<Property> | undefined, digits = 1): string =>
	typeof value === 'number' ? withUnit(formatNumber(value, digits), (schema?.unit ?? '').replace(/^°[CF]$/, '°')) : '–';

export const sideStyles = css`
	:host {
		display: block;
		color: var(--eria-ink, CanvasText);
		font-family: var(--eria-font, inherit);
	}
	:host([hidden]) {
		display: none;
	}
	.col {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		text-align: start;
	}
	:host([align='end']) .col {
		align-items: flex-end;
		text-align: end;
	}
	/* « Cadre »: a surface and a thin outline; a chip has its own. */
	:host([framed]) .col {
		padding: 0.75rem 0.875rem;
		border: 1.5px solid var(--eria-hex-edge, GrayText);
		border-radius: 0.875rem;
		background: var(--eria-hex-surface, Canvas);
	}
	.cap {
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--eria-muted, GrayText);
	}
	.big {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-size: clamp(2rem, 4vw, 2.6rem);
		font-weight: 500;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	:host([align='end']) .big {
		justify-content: flex-end;
	}
	.big hex-icon {
		font-size: 1.4rem;
		color: var(--eria-muted, GrayText);
	}
	.muted {
		color: var(--eria-muted, GrayText);
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		box-sizing: border-box;
		min-block-size: 2.75rem;
		padding: 0.25rem 0.9rem;
		border: 1px solid var(--eria-hex-edge, GrayText);
		border-radius: 999px;
		background: var(--eria-hex-surface, Canvas);
		font-size: 0.9rem;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.chip .lbl {
		color: var(--eria-muted, GrayText);
	}
	/* A reading with a history: the whole block opens its detail. */
	.open {
		all: unset;
		display: block;
		box-sizing: border-box;
		inline-size: 100%;
		cursor: pointer;
		border-radius: 0.75rem;
	}
	.open:focus-visible {
		outline: 3px solid var(--eria-ink, Highlight);
		outline-offset: 4px;
	}
	.more {
		inline-size: 1em;
		block-size: 1em;
		margin-inline-start: 0.2em;
		vertical-align: -0.15em;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.vh {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	/* Entrance: fades up after the nest, staggered by --eria-hex-index (set by the page). */
	@media (prefers-reduced-motion: no-preference) {
		.col,
		.chip {
			animation: eria-side-in calc(0.7s * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc((0.35s + var(--eria-hex-index, 0) * 0.15s) * var(--eria-motion-time, 1));
		}
	}
	@keyframes eria-side-in {
		from {
			opacity: 0;
			translate: 0 0.9rem;
		}
	}
`;
