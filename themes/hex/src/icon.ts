import { LitElement, css, html, nothing } from '/_sdk/eria-widgets.js';
import { createElement, icons as lucideIcons } from 'lucide';

// One SVG file per icon (../icons/<name>.svg). The build inlines them in the
// theme's module, so the theme is one file served by eria-ui-server.
const files = import.meta.glob<string>('../icons/*.svg', { query: '?url', import: 'default', eager: true });
const icons = new Map(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));

/** Names of the icons drawn for the theme. */
export const iconNames = [...icons.keys()].sort();

/** « AArrowDown » → « a-arrow-down », « Columns2 » → « columns-2 »: the names of lucide.dev. */
const kebab = (pascal: string) =>
	pascal
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
		.replace(/([a-zA-Z])([0-9])/g, '$1-$2')
		.toLowerCase();

/** The whole Lucide catalogue (https://lucide.dev/icons), by its English names. */
const lucide = new Map(Object.entries(lucideIcons).map(([name, node]) => [kebab(name), node]));
export const lucideNames = [...lucide.keys()].sort();

/**
 * Decorative icon in the current color, so it follows every aspect: one of
 * the theme's own drawings (painted through a CSS mask), else a Lucide icon of
 * that name. Always hidden from assistive technologies: the control next to
 * it carries the name.
 */
export class HexIcon extends LitElement {
	static properties = { name: { reflect: true } };
	declare name: string;

	static styles = css`
		:host {
			display: inline-block;
			inline-size: 1.5em;
			block-size: 1.5em;
			flex: none;
		}
		:host([data-drawn]) {
			background: currentColor;
			mask: var(--icon) center / contain no-repeat;
		}
		:host(:not([name])),
		:host([name='']) {
			visibility: hidden;
		}
		svg {
			display: block;
			inline-size: 100%;
			block-size: 100%;
		}
	`;

	constructor() {
		super();
		this.name = '';
	}

	connectedCallback() {
		super.connectedCallback();
		this.setAttribute('aria-hidden', 'true');
	}

	protected willUpdate() {
		const url = icons.get(this.name);
		this.toggleAttribute('data-drawn', !!url);
		this.style.setProperty('--icon', url ? `url("${url}")` : 'none');
	}

	protected render() {
		const node = icons.has(this.name) ? undefined : lucide.get(this.name);
		return node ? html`${createElement(node, { 'stroke-width': 1.75 })}` : nothing;
	}
}
