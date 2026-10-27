import { LitElement, css, html, nothing, svg } from '/_sdk/eria-widgets.js';
import { hexFrame, hexStyles } from './base';
import { HEX_POINTS, HEX_VIEWBOX } from './geometry';
import { flowerPlace, petalOffset, petalStyles } from './petals';
import { t } from './i18n';

/** A link of the group, title resolved by the app (THEMES.md, `navigation-group`). */
export type GroupLink = { page: string; title: string; icon?: string };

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
		petalStyles,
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
		this._place = flowerPlace(this.renderRoot.querySelector('.cell')!.getBoundingClientRect(), this.links.length);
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
		return html`${this.links.map((link, i) => {
				const { x, y } = petalOffset(i, this.links.length, p);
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
