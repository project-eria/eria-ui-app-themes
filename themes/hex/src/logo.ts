import { LitElement, css, html } from '/_sdk/eria-widgets.js';
import { hexStyles } from './base';
import logoUrl from '../logo/logo-nuit.svg?url';

/**
 * Center of the nest: the ERIA logo, night version (`logo/logo-nuit.svg`,
 * copied from the brand repository). Decorative: no control, hidden from
 * assistive technologies (the page has its title); the account moved to the
 * top left of the nest (hex-account).
 */
export class HexLogo extends LitElement {
	static styles = [
		hexStyles,
		css`
			/* No outline: the logo alone, as large as the cell. */
			img {
				position: absolute;
				inset: -6%;
				inline-size: 112%;
				block-size: 112%;
				object-fit: contain;
				filter: drop-shadow(0 0 0.6rem rgb(74 156 255 / 0.35));
			}
			:host-context([data-contrast]) img {
				filter: none;
			}
		`
	];

	render() {
		return html`<div class="cell logo" part="cell" aria-hidden="true"><img src=${logoUrl} alt="" draggable="false" /></div>`;
	}
}
