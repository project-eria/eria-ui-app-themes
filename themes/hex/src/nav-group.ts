import { LitElement, css, html, nothing, svg } from '/_sdk/eria-widgets.js';
import { hexFrame, hexStyles } from './base';
import { HEX_POINTS, HEX_RATIO, HEX_VIEWBOX, axialToPixel, petalCells } from './geometry';
import { t } from './i18n';

/** A link of the group, title resolved by the app (THEMES.md, `navigation-group`). */
export type GroupLink = { page: string; title: string; icon?: string };

const GAP = 0.06; // same gap as the nest
const MARGIN = 8; // px kept free at the edges of the window

/**
 * Group of links (e.g. « Pièces » → « Cuisine », « Chambre 1 »), drawn as a
 * navigation hexagon. Activated, its pages unfold as hexagons around it in a
 * modal dialog: the rest of the page is dimmed and out of reach, Escape, a click
 * outside or the center hexagon (« Fermer ») folds them, and focus goes back to
 * the group (native <dialog>).
 */
export class HexNavGroup extends LitElement {
	static properties = {
		label: {},
		icon: {},
		links: { attribute: false },
		options: { attribute: false },
		open: { type: Boolean, reflect: true },
		_place: { state: true }
	};

	static styles = [
		hexStyles,
		css`
			.nav .frame polygon {
				stroke: var(--eria-nav, LinkText);
				stroke-width: 2px;
			}
			/* A second, inner outline: this hexagon holds others. */
			.nav .frame .inner {
				fill: none;
				stroke: color-mix(in oklab, var(--eria-nav, LinkText) 55%, transparent);
				stroke-width: 1px;
				stroke-dasharray: 3 3;
			}
			.nav .glyph {
				color: var(--eria-nav, LinkText);
			}
			.open .frame polygon:not(.inner) {
				fill: color-mix(in oklab, var(--eria-nav, LinkText) 14%, var(--eria-hex-surface, Canvas));
				stroke-width: 3px;
			}

			dialog {
				position: fixed;
				inset: 0;
				inline-size: 100%;
				block-size: 100%;
				max-inline-size: none;
				max-block-size: none;
				margin: 0;
				padding: 0;
				border: 0;
				background: transparent;
				color: var(--eria-ink, CanvasText);
				overflow: hidden;
			}
			/* The page stays visible behind, strongly blurred: its context, without competing with the petals. */
			dialog::backdrop {
				background: rgb(0 0 0 / 0.45);
				background: color-mix(in oklab, var(--eria-bg, Canvas) 55%, transparent);
				-webkit-backdrop-filter: blur(14px) saturate(0.8);
				backdrop-filter: blur(14px) saturate(0.8);
			}
			:host-context([data-contrast]) dialog::backdrop {
				background: color-mix(in oklab, var(--eria-bg, Canvas) 85%, transparent);
			}
			.petal {
				position: absolute;
				inline-size: var(--s);
				aspect-ratio: 100 / 115.47;
				container-type: inline-size;
				translate: -50% -50%;
			}
			.petal .cell {
				animation: none;
			}
			@media (prefers-reduced-motion: no-preference) {
				.petal {
					animation: unfold calc(260ms * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1) both;
					animation-delay: calc(var(--i, 0) * 30ms * var(--eria-motion-time, 1));
				}
				.petal.center {
					animation: none;
				}
			}
			@keyframes unfold {
				from {
					transform: translate(var(--fx), var(--fy)) scale(0.35);
					opacity: 0;
				}
			}
			.center .frame polygon {
				fill: color-mix(in oklab, var(--eria-nav, LinkText) 14%, var(--eria-hex-surface, Canvas));
				stroke: var(--eria-nav, LinkText);
				stroke-width: 3px;
			}
			.center .glyph {
				color: var(--eria-nav, LinkText);
			}
			@media (forced-colors: active) {
				.nav .frame polygon,
				.center .frame polygon {
					stroke: LinkText;
				}
				dialog::backdrop {
					background: Canvas;
				}
			}
		`
	];

	declare label: string;
	declare icon: string;
	/** Pages of the group, in order (given by the app). */
	declare links: GroupLink[];
	/** Element options given by the app: `icon`. */
	declare options: { icon?: string } | undefined;
	declare open: boolean;
	declare _place: { x: number; y: number; size: number } | null;

	constructor() {
		super();
		this.label = '';
		this.icon = 'home';
		this.links = [];
		this.open = false;
		this._place = null;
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
		return this.renderRoot.querySelector('dialog');
	}

	/** Center and petal size: on the group, moved and shrunk so that every petal stays in the window. */
	#measure = () => {
		if (!this.open) return;
		const box = this.renderRoot.querySelector('.cell')!.getBoundingClientRect();
		const cells = petalCells(this.links.length);
		// Extent of the flower around its center, in cell widths.
		let ux = 0.5;
		let uy = HEX_RATIO / 2;
		for (const [q, r] of cells) {
			const { x, y } = axialToPixel(q, r, 1, GAP);
			ux = Math.max(ux, Math.abs(x) + 0.5);
			uy = Math.max(uy, Math.abs(y) + HEX_RATIO / 2);
		}
		const w = innerWidth - 2 * MARGIN;
		const h = innerHeight - 2 * MARGIN;
		const size = Math.max(64, Math.min(box.width, w / (2 * ux), h / (2 * uy)));
		const clamp = (v: number, half: number, max: number) => (2 * half >= max ? max / 2 : Math.min(Math.max(v, half), max - half));
		this._place = {
			x: MARGIN + clamp(box.left + box.width / 2 - MARGIN, ux * size, w),
			y: MARGIN + clamp(box.top + box.height / 2 - MARGIN, uy * size, h),
			size
		};
	};

	#unfold = () => {
		if (!this.links.length) return;
		this.open = true;
		this.#measure();
	};

	#fold = () => {
		this.#dialog?.close();
	};

	#closed = () => {
		this.open = false;
		this.renderRoot.querySelector<HTMLElement>('.cell > .hit')?.focus();
	};

	/** A click on the dimmed page (the dialog itself, not a petal) folds the group. */
	#outside = (e: MouseEvent) => {
		if (e.target === e.currentTarget) this.#fold();
	};

	#go = (e: Event, page: string) => {
		e.preventDefault();
		this.dispatchEvent(new CustomEvent('eria-navigate', { detail: { page }, bubbles: true, composed: true }));
		this.#fold();
	};

	protected updated(changed: Map<string, unknown>) {
		const dialog = this.#dialog;
		if (changed.has('open') && dialog && this.open && !dialog.open) dialog.showModal();
	}

	#frame() {
		return html`<svg class="frame" viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">
			${svg`<polygon points=${HEX_POINTS} /><polygon class="inner" points=${HEX_POINTS} transform="translate(50 57.735) scale(.8) translate(-50 -57.735)" />`}
		</svg>`;
	}

	#flower() {
		const p = this._place;
		if (!this.open || !p) return nothing;
		const cells = petalCells(this.links.length);
		return html`${this.links.map((link, i) => {
				const { x, y } = axialToPixel(cells[i][0], cells[i][1], p.size, p.size * GAP);
				return html`<div
					class="petal"
					style="left:${p.x + x}px;top:${p.y + y}px;--s:${p.size}px;--fx:${-x}px;--fy:${-y}px;--i:${i}"
				>
					<div class="cell nav">
						${hexFrame()}
						<a class="hit" href="/page/${link.page}" ?autofocus=${i === 0} @click=${(e: Event) => this.#go(e, link.page)}>
							<hex-icon class="glyph" name=${link.icon || 'arrow'}></hex-icon>
							<span class="label">${link.title}</span>
						</a>
					</div>
				</div>`;
			})}
			<div class="petal center" style="left:${p.x}px;top:${p.y}px;--s:${p.size}px">
				<div class="cell">
					${hexFrame()}
					<button class="hit" @click=${this.#fold}>
						<hex-icon class="glyph" name=${this.options?.icon || this.icon || nothing}></hex-icon>
						<span class="label">${this.label}</span>
						<span class="state">${t('close')}</span>
					</button>
				</div>
			</div>`;
	}

	protected render() {
		const n = this.links.length;
		return html`<div class="cell nav ${this.open ? 'open' : ''}" part="cell">
				${this.#frame()}
				<button class="hit" aria-haspopup="dialog" aria-expanded=${this.open ? 'true' : 'false'} ?disabled=${n === 0} @click=${this.#unfold}>
					<hex-icon class="glyph" name=${this.options?.icon || this.icon || nothing}></hex-icon>
					<span class="label">${this.label}</span>
					<span class="state">${n === 0 ? t('groupEmpty') : n === 1 ? t('groupOne') : t('groupMany', { n })}</span>
				</button>
			</div>
			<dialog aria-label=${this.label} @close=${this.#closed} @click=${this.#outside}>${this.#flower()}</dialog>`;
	}
}
