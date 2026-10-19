import { LitElement, css, html } from '/_sdk/eria-widgets.js';

// One SVG file per icon (../icons/<name>.svg). The build inlines them in the
// theme's module, so the theme is one file served by eria-ui-server.
const files = import.meta.glob<string>('../icons/*.svg', { query: '?url', import: 'default', eager: true });
const icons = new Map(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));

/** Names of the icons shipped with the theme. */
export const iconNames = [...icons.keys()].sort();

/**
 * Decorative icon painted in the current color through a CSS mask, so it
 * follows every aspect. Always hidden from assistive technologies: the control
 * next to it carries the name.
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
			background: currentColor;
			mask: var(--icon) center / contain no-repeat;
		}
		:host(:not([name])),
		:host([name='']) {
			visibility: hidden;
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
		this.style.setProperty('--icon', url ? `url("${url}")` : 'none');
	}

	protected render() {
		return html``;
	}
}
