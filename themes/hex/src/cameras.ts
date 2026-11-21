import { LitElement, css, getLocale, html, nothing, widget, type PropertyValues, type ThemeElement } from '/_sdk/eria-widgets.js';
import { backdropStyles } from './backdrop';
import type { HexCamera } from './camera';
import { t } from './i18n';
import './account';
import './toasts';

/** A detection takes the large view, unless the person chose a camera less than this ago (decided 2026-11-21). */
const KEEP_CHOICE_MS = 30_000;

type Handle = { observe(name: string, listener: (v: unknown) => void): () => void };

const clock = (d: Date | undefined) => (d ? d.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '');

/**
 * Mosaic of the cameras (layout « cameras », board « Mosaïque G »): a column of
 * double cells in a zigzag, and one camera large (16:9, small radius), its full
 * image (`latestMain`) replaced every second with « Pause » (SC 2.2.2).
 * A detection brings its camera into the large view (announced, the focus
 * stays where it is), unless the person chose one in the last 30 s; activating
 * a cell of the column puts it there (`aria-pressed`). Phone: the large view on
 * top, the cells under it. Only the page's cameras are drawn. Edit mode: each
 * cell opens the app's settings (`eria-settings`); « + » asks for a new element.
 */
export class HexCameras extends LitElement {
	static properties = {
		page: { attribute: false },
		elements: { attribute: false },
		session: { attribute: false },
		editing: { type: Boolean, reflect: true },
		chosen: { state: true },
		paused: { state: true },
		full: { state: true },
		fullAt: { state: true },
		detected: { state: true },
		status: { state: true }
	};

	static styles = [
		backdropStyles,
		css`
			:host {
				display: block;
				position: relative;
				box-sizing: border-box;
				min-block-size: 100svh;
				padding: max(1rem, env(safe-area-inset-top)) 1.5rem max(1.5rem, env(safe-area-inset-bottom));
				color: var(--eria-ink, CanvasText);
				font-family: var(--eria-font, system-ui, sans-serif);
				--eria-hex-size: clamp(5.5rem, 9vw, 7.5rem);
			}
			header {
				display: flex;
				align-items: center;
				gap: 1rem;
				margin-block-end: 1.5rem;
			}
			h1 {
				margin: 0;
				font-size: 1.75rem;
			}
			.layout {
				display: grid;
				grid-template-columns: auto minmax(0, 1fr);
				gap: 2rem;
				align-items: start;
			}
			/* The column: double cells in a zigzag (every other one shifted by half a cell). */
			.column {
				display: flex;
				flex-direction: column;
				margin: 0;
				padding: 0;
				list-style: none;
			}
			.column li + li {
				margin-block-start: calc(var(--eria-hex-size) * -0.23);
			}
			.column li:nth-child(even) {
				margin-inline-start: calc(var(--eria-hex-size) * 0.53);
			}
			.big {
				position: relative;
				margin: 0;
				inline-size: min(100%, calc((100svh - 9rem) * 16 / 9));
				aspect-ratio: 16 / 9;
				border-radius: 10px;
				overflow: hidden;
				background: var(--eria-hex-surface, Canvas);
				outline: 3px solid var(--eria-cat-secu, CanvasText);
				outline-offset: 0;
			}
			.big.detected {
				outline-width: 5px;
				outline-color: color-mix(in oklab, var(--eria-cat-secu), white 25%);
				filter: drop-shadow(0 0 1.2rem color-mix(in oklab, var(--eria-cat-secu) 85%, transparent));
			}
			.big img {
				display: block;
				inline-size: 100%;
				block-size: 100%;
				object-fit: cover;
			}
			.big .shade {
				position: absolute;
				inset: 0;
				background: linear-gradient(180deg, rgb(11 15 26 / 0) 62%, rgb(11 15 26 / 0.75) 100%);
			}
			.big figcaption {
				position: absolute;
				inset-inline: 1.5rem;
				inset-block-end: 1rem;
				display: flex;
				justify-content: space-between;
				align-items: baseline;
				gap: 1rem;
			}
			.big .name {
				font-size: 1.4rem;
				font-weight: 700;
			}
			.big .time {
				color: #c9d3da;
			}
			.big .tag {
				position: absolute;
				inset-block-start: 1rem;
				inset-inline-end: 1.5rem;
				padding: 0.2em 0.75em;
				border-radius: 999px;
				background: var(--eria-cat-secu, CanvasText);
				color: var(--eria-lit-ink, #11171c);
				font-weight: 700;
			}
			.big .waiting {
				position: absolute;
				inset: 0;
				display: grid;
				place-items: center;
				margin: 0;
				color: var(--eria-muted, GrayText);
			}
			.side {
				padding: 6px;
				display: grid;
				gap: 0.75rem;
				justify-items: start;
			}
			button.pause,
			button.add,
			button.settings {
				min-block-size: 2.75rem;
				padding: 0 1.25rem;
				border: 2px solid var(--eria-accent, ButtonText);
				border-radius: 10px;
				background: color-mix(in oklab, var(--eria-accent) 8%, transparent);
				color: var(--eria-ink, ButtonText);
				font: inherit;
				font-weight: 700;
				cursor: pointer;
			}
			button[aria-pressed='true'] {
				background: var(--eria-accent, Highlight);
				color: var(--eria-lit-ink, HighlightText);
			}
			button:focus-visible {
				outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
				outline-offset: 2px;
			}
			.edit-cell {
				display: grid;
				justify-items: center;
				gap: 0.25rem;
			}
			.inert {
				pointer-events: none;
			}
			.empty {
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
			@media (max-width: 47.99rem) {
				.layout {
					grid-template-columns: minmax(0, 1fr);
				}
				.side {
					order: -1;
				}
				.column {
					flex-direction: row;
					flex-wrap: wrap;
					gap: 0.75rem;
				}
				.column li + li,
				.column li:nth-child(even) {
					margin: 0;
				}
			}
			@media (forced-colors: active) {
				.big,
				.big.detected {
					outline-color: CanvasText;
					filter: none;
				}
				.big .tag {
					border: 1px solid CanvasText;
				}
			}
		`
	];

	declare page: { id: string; title: string } | undefined;
	declare elements: ThemeElement[];
	declare session: { signedIn: boolean; name: string; level: number } | undefined;
	declare editing: boolean;
	/** Id of the camera shown large. */
	declare chosen: string;
	declare paused: boolean;
	declare full: string;
	declare fullAt: Date | undefined;
	/** The kind of the detection marked on the large view, '' when none. */
	declare detected: string;
	declare status: string;

	#widgets = new Map<string, HexCamera>();
	#pickedAt = 0;
	#stopFull: (() => void) | undefined;
	#following = '';
	#timer: ReturnType<typeof setTimeout> | undefined;

	constructor() {
		super();
		this.elements = [];
		this.editing = false;
		this.chosen = '';
		this.paused = false;
		this.full = '';
		this.detected = '';
		this.status = '';
	}

	get #cameras() {
		return this.elements.filter((e) => e.spec?.tag === 'hex-camera');
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.#stopFull?.();
		this.#stopFull = undefined;
		this.#following = '';
		clearTimeout(this.#timer);
	}

	protected willUpdate(changed: PropertyValues<this>) {
		const cams = this.#cameras;
		if (changed.has('elements')) {
			const ids = new Set(cams.map((e) => e.id));
			for (const id of this.#widgets.keys()) if (!ids.has(id)) this.#widgets.delete(id);
		}
		if (!cams.some((e) => e.id === this.chosen)) this.chosen = cams[0]?.id ?? '';
	}

	protected updated() {
		// The large view follows the full image of the chosen camera, unless paused or editing.
		const want = this.paused || this.editing ? '' : this.chosen;
		if (want === this.#following) return;
		this.#stopFull?.();
		this.#stopFull = undefined;
		this.#following = want;
		this.full = '';
		this.fullAt = undefined;
		const thing = this.#cameras.find((e) => e.id === want)?.spec?.props.thing as Handle | undefined;
		if (thing)
			this.#stopFull = thing.observe('latestMain', (v) => {
				this.full = typeof v === 'string' ? v : '';
				this.fullAt = new Date();
			});
	}

	/** The widget of a camera, kept across renders, as a cell of the column. */
	#widgetOf(e: ThemeElement): HexCamera | undefined {
		let w = this.#widgets.get(e.id);
		if (w) Object.assign(w, e.spec!.props);
		else {
			w = widget(e) as HexCamera | undefined;
			if (w) this.#widgets.set(e.id, w);
		}
		if (w) {
			w.selectable = true;
			w.chosen = e.id === this.chosen;
		}
		return w;
	}

	#pick(id: string) {
		this.#pickedAt = Date.now();
		this.chosen = id;
		this.detected = '';
	}

	#onDetected(id: string, what: string) {
		const name = this.elements.find((e) => e.id === id)?.name ?? '';
		if (id !== this.chosen && Date.now() - this.#pickedAt < KEEP_CHOICE_MS) return; // the cell marks it itself
		const moved = id !== this.chosen;
		this.chosen = id;
		this.detected = what;
		// Announced in words; the focus stays where it is (SC 3.2.2: no change of context).
		this.status = moved ? `${t('camDetected', { name, what })}, ${t('camBig')}` : '';
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => (this.detected = ''), 2000);
	}

	#big() {
		const e = this.#cameras.find((x) => x.id === this.chosen);
		if (!e) return html`<p class="empty">${t('camNoImage')}</p>`;
		const w = this.#widgets.get(e.id);
		const latest = typeof (w?.values as Record<string, unknown> | undefined)?.latest === 'string' ? String(w!.values.latest) : '';
		const data = this.full || latest;
		const time = clock(this.fullAt);
		return html`<figure class="big ${this.detected ? 'detected' : ''}">
			${data
				? html`<img src="data:image/jpeg;base64,${data}" alt=${t('camAlt', { name: e.name, time })} />`
				: html`<p class="waiting">${t('camNoImage')}</p>`}
			<span class="shade" aria-hidden="true"></span>
			${this.detected ? html`<span class="tag" aria-hidden="true">${this.detected}</span>` : nothing}
			<figcaption><span class="name">${e.name}</span><span class="time">${this.paused ? t('camSubPaused', { time }) : time}</span></figcaption>
		</figure>`;
	}

	protected render() {
		const cams = this.#cameras;
		return html`<header>
				<hex-account .session=${this.session} ?inert=${this.editing}></hex-account>
				<h1>${this.page?.title || t('cameras')}</h1>
			</header>
			<div class="layout">
				<ul class="column" aria-label=${t('cameras')}>
					${cams.map((e) => {
						const w = this.#widgetOf(e);
						return html`<li
							@hex-pick=${() => this.#pick(e.id)}
							@hex-detected=${(ev: CustomEvent<{ what: string }>) => this.#onDetected(e.id, ev.detail.what)}
						>
							${this.editing
								? html`<div class="edit-cell">
										<div class="inert" inert>${w}</div>
										<button
											class="settings"
											@click=${() => this.dispatchEvent(new CustomEvent('eria-settings', { detail: { element: e.id }, bubbles: true, composed: true }))}
										>
											${t('settings')}<span class="vh"> ${e.name}</span>
										</button>
									</div>`
								: w}
						</li>`;
					})}
					${this.editing
						? html`<li>
								<button class="add" @click=${() => this.dispatchEvent(new CustomEvent('eria-add', { detail: { cell: null }, bubbles: true, composed: true }))}>
									+ <span class="vh">${t('camAdd')}</span>
								</button>
							</li>`
						: nothing}
				</ul>
				<div class="side">
					${this.#big()}
					${cams.length && !this.editing
						? html`<button class="pause" aria-pressed=${this.paused ? 'true' : 'false'} @click=${() => (this.paused = !this.paused)}>${t('camPause')}</button>`
						: nothing}
				</div>
			</div>
			<p class="vh" role="status">${this.status}</p>
			<hex-toasts></hex-toasts>`;
	}
}
