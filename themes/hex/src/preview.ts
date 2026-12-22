import { LitElement, css, html, nothing, widget, type PropertyValues, type ThemeElement } from '/_sdk/eria-widgets.js';
import { backdropStyles } from './backdrop';
import { dressSide, sideClass } from './side';

/**
 * Preview of a widget for the app's panels (THEMES.md, Preview: settings of an
 * element, « Ajouter »): the widget as the page types draw it, in its cell on
 * the Nuit backdrop, with the element's pending options; `compact` (the
 * « Ajouter » window shows many at once) is the cell alone, small. The app makes it
 * inert; it is decoration of the panel, the panel's fields carry the meaning.
 */
export class HexPreview extends LitElement {
	static properties = {
		element: { attribute: false },
		terminal: {},
		layout: {},
		compact: { type: Boolean, reflect: true }
	};

	static styles = [
		backdropStyles,
		css`
			:host {
				display: grid;
				place-items: center;
				position: relative;
				box-sizing: border-box;
				inline-size: 100%;
				min-block-size: 13rem;
				padding: 1.5rem;
				border-radius: var(--eria-radius, 0.625rem);
				overflow: hidden;
				color: var(--eria-ink, CanvasText);
				font-family: var(--eria-font, inherit);
			}
			::slotted(*),
			.cell > * {
				--eria-hex-size: 8.5rem;
			}
			/* Many at once: the cell alone, a little above the smallest the nest draws (5.5rem). */
			:host([compact]) {
				display: block;
				inline-size: auto;
				min-block-size: 0;
				padding: 0;
				background: none;
			}
			:host([compact])::before {
				display: none;
			}
			:host([compact]) .cell > * {
				--eria-hex-size: 6.5rem;
			}
			/* A widget of the columns beside the nest: their width. */
			.cell.side {
				inline-size: 13.625rem;
			}
		`
	];

	declare element: ThemeElement | undefined;
	declare terminal: string;
	declare layout: string;
	declare compact: boolean;

	#drawn: HTMLElement | undefined;

	connectedCallback() {
		super.connectedCallback();
		// The Nuit aspect applies here too, wherever the app puts the preview (aspects/nuit.css).
		this.setAttribute('data-hex-aspect', 'nuit');
	}

	/** Same widget across changes (no replayed entrance), with the fresh props. */
	protected willUpdate(changed: PropertyValues<this>) {
		if (!changed.has('element')) return;
		const e = this.element;
		if (e?.spec && this.#drawn?.localName === e.spec.tag) Object.assign(this.#drawn, e.spec.props);
		else this.#drawn = e ? widget(e) : undefined;
		if (e && this.#drawn && sideClass(e)) dressSide(this.#drawn, e, { shape: 'column', align: 'start' });
	}

	protected render() {
		return this.#drawn ? html`<div class=${this.element && sideClass(this.element) ? 'cell side' : 'cell'}>${this.#drawn}</div>` : nothing;
	}
}
