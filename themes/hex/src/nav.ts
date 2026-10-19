import { LitElement, css, html, nothing } from '/_sdk/eria-widgets.js';
import { hexFrame, hexStyles } from './base';

/**
 * Link to another page, drawn as a hexagon. One fixed color (`--eria-nav`)
 * whatever the categories, a plain outline and no animation: an entrance
 * screen can be made mostly of these.
 */
export class HexNav extends LitElement {
	static properties = {
		href: {},
		options: { attribute: false },
		label: {},
		icon: {},
		current: { type: Boolean, reflect: true }
	};

	static styles = [
		hexStyles,
		css`
			.nav .frame polygon {
				stroke: var(--eria-nav, LinkText);
				stroke-width: 2px;
			}
			.nav .glyph {
				color: var(--eria-nav, LinkText);
			}
			.current .frame polygon {
				fill: color-mix(in oklab, var(--eria-nav, LinkText) 14%, var(--eria-hex-surface, Canvas));
				stroke-width: 3px;
			}
			@media (forced-colors: active) {
				.nav .frame polygon {
					stroke: LinkText;
				}
			}
		`
	];

	declare href: string;
	/** Element options given by the app: `page` = id of the page to open. */
	declare options: { page?: string; icon?: string } | undefined;
	declare label: string;
	declare icon: string;
	/** Link to the page being shown. */
	declare current: boolean;

	constructor() {
		super();
		this.href = '';
		this.label = '';
		this.icon = 'arrow';
		this.current = false;
	}

	#href() {
		return this.options?.page ? `/page/${this.options.page}` : this.href;
	}

	/** In the app, the page asks the app to open it (THEMES.md, eria-navigate). */
	#open = (e: Event) => {
		if (!this.options?.page) return;
		e.preventDefault();
		this.dispatchEvent(new CustomEvent('eria-navigate', { detail: { page: this.options.page }, bubbles: true, composed: true }));
	};

	protected render() {
		return html`<div class="cell nav ${this.current ? 'current' : ''}" part="cell">
			${hexFrame()}
			<a class="hit" href=${this.#href()} aria-current=${this.current ? 'page' : nothing} @click=${this.#open}>
				<hex-icon class="glyph" name=${this.options?.icon || this.icon || nothing}></hex-icon>
				<span class="label">${this.label}</span>
			</a>
		</div>`;
	}
}
