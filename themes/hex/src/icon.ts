import { LitElement, css, html, nothing, svg } from '/_sdk/eria-widgets.js';
import * as mdi from '@mdi/js';

// One SVG file per icon (../icons/<name>.svg). The build inlines them in the
// theme's module, so the theme is one file served by eria-ui-server.
const files = import.meta.glob<string>('../icons/*.svg', { query: '?url', import: 'default', eager: true });
const icons = new Map(Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));

/** Names of the icons drawn for the theme. */
export const iconNames = [...icons.keys()].sort();

/** « mdiCeilingLight » → « ceiling-light », « mdiNumeric1Box » → « numeric-1-box »: the names of pictogrammers.com. */
const kebab = (camel: string) =>
	camel
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
		.replace(/([a-zA-Z])([0-9])/g, '$1-$2')
		.toLowerCase();

/** The whole Material Design Icons catalogue (https://pictogrammers.com/library/mdi/),
 * made for home automation (Home Assistant's `mdi:` icons), by its English names. */
const catalog = new Map(
	Object.entries(mdi)
		.filter(([name]) => name.startsWith('mdi'))
		.map(([name, path]) => [kebab(name.slice(3)), path as string])
);
export const catalogNames = [...catalog.keys()].sort();

/** The theme's own icon names (elements' `icon` option, the devices' defaults),
 * drawn with their Material Design equivalent. */
const aliases: Record<string, string> = {
	light: 'lightbulb',
	heat: 'thermometer',
	air: 'fan',
	shutter: 'window-shutter',
	door: 'door',
	lock: 'lock',
	alarm: 'shield-home',
	energy: 'lightning-bolt',
	mood: 'weather-night',
	home: 'home',
	arrow: 'arrow-right'
};

/**
 * Decorative icon in the current color, so it follows every aspect: one of
 * the theme's own drawings (painted through a CSS mask), else a Material
 * Design icon of that name. Always hidden from assistive technologies: the control next to
 * it carries the name.
 */
export class HexIcon extends LitElement {
	static properties = { name: { reflect: true } };
	/** Every name an element's icon may take, for the app's icon picker (THEMES.md, `icons`):
	 * the theme's own names first, then the Material Design catalogue. */
	static names = [...Object.keys(aliases), ...catalogNames];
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
		const path = icons.has(this.name) ? undefined : catalog.get(aliases[this.name] ?? this.name);
		return path ? html`<svg viewBox="0 0 24 24">${svg`<path fill="currentColor" d=${path} />`}</svg>` : nothing;
	}
}
