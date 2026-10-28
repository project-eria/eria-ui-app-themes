import { LitElement, css, html, nothing } from '/_sdk/eria-widgets.js';
import { hexFrame, hexStyles } from './base';
import { t } from './i18n';
import './icon';

/** The person signed in on the terminal (the app's `session`). */
export type HexSession = { signedIn: boolean; name: string; level: number };

/**
 * Account: a small hexagon (initial of the name, or a padlock) and its text,
 * « Cédric · Se déconnecter » or « Se connecter · Accès complet ». A native
 * button whose name is its visible text; it fires `eria-signout` (the app
 * confirms first) or `eria-signin` (the app opens its sign-in screen).
 * Top left of the nest, at the end of a room's bar.
 */
export class HexAccount extends LitElement {
	static properties = { session: { attribute: false } };

	static styles = [
		hexStyles,
		css`
			:host {
				display: inline-block;
				inline-size: auto;
				aspect-ratio: auto;
				container-type: normal;
			}
			.text {
				white-space: nowrap;
			}
			button {
				appearance: none;
				display: flex;
				align-items: center;
				gap: 0.6rem;
				margin: 0;
				padding: 0;
				border: 0;
				background: none;
				color: inherit;
				font: inherit;
				cursor: pointer;
				text-align: start;
			}
			.mini {
				position: relative;
				inline-size: 3rem;
				aspect-ratio: 100 / 115.47;
				flex-shrink: 0;
			}
			.mini .frame polygon {
				stroke: var(--eria-accent, LinkText);
				stroke-width: 2px;
				fill: color-mix(in oklab, var(--eria-accent, LinkText) 14%, var(--eria-hex-surface, Canvas));
			}
			.guest .mini .frame polygon {
				stroke: var(--eria-hex-edge, GrayText);
				stroke-dasharray: 4 4;
				fill: var(--eria-hex-surface, Canvas);
			}
			.mini .glyph {
				position: absolute;
				inset: 0;
				display: grid;
				place-items: center;
				font-size: 1.1rem;
				font-weight: 700;
				color: var(--eria-accent, LinkText);
			}
			.guest .mini .glyph {
				color: var(--eria-muted, GrayText);
			}
			button:focus-visible {
				outline: none;
			}
			button:focus-visible .mini .frame polygon {
				stroke: var(--eria-focus, Highlight);
				stroke-width: calc(var(--eria-focus-width, 3px) * 1.5);
				stroke-dasharray: none;
			}
			.text {
				display: flex;
				flex-direction: column;
			}
			.text b {
				font-weight: 700;
			}
			.text span {
				font-size: 0.875rem;
				color: var(--eria-muted, GrayText);
			}
			@media (forced-colors: active) {
				.mini .frame polygon {
					stroke: ButtonText;
				}
			}
		`
	];

	declare session: HexSession | undefined;

	render() {
		const s = this.session;
		const signedIn = s?.signedIn ?? false;
		const initial = (s?.name ?? '').trim().charAt(0).toUpperCase();
		return html`<button
			class=${signedIn ? '' : 'guest'}
			@click=${() => this.dispatchEvent(new CustomEvent(signedIn ? 'eria-signout' : 'eria-signin', { bubbles: true, composed: true }))}
		>
			<span class="mini" aria-hidden="true"
				>${hexFrame()}<span class="glyph">${signedIn ? initial : html`<hex-icon name="lock"></hex-icon>`}</span></span
			>
			<span class="text">
				${signedIn ? html`<b>${s!.name}</b><span>${t('signOut')}</span>` : html`<b>${t('login')}</b><span>${t('fullAccess')}</span>`}
			</span>
		</button>`;
	}
}
