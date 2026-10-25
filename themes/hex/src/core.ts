import { LitElement, css, html, nothing, type PropertyValues, motion } from '/_sdk/eria-widgets.js';
import { hexFrame, hexStyles } from './base';
import { t } from './i18n';
import './icon';

export type HexMode = 'guest' | 'user';

/**
 * Center of the nest: the account (PLAN §5.6). Signed out, a padlock "Sign in"
 * with a marching dashed outline and a pulse; signed in, the avatar and the
 * name, lit with the accent, "Sign out". Activation fires `eria-signin` or
 * `eria-signout` (THEMES.md): the app opens its sign-in screen, or asks for
 * confirmation and signs out. Administration lives in the app's own menu.
 */
export class HexCore extends LitElement {
	static properties = {
		mode: { reflect: true },
		user: {}
	};

	static styles = [
		hexStyles,
		css`
			:host {
				--core: var(--eria-accent, var(--eria-nav, CanvasText));
			}
			.core .frame polygon {
				stroke: var(--core);
				stroke-width: 2.4px;
			}
			.lit .frame polygon {
				fill: color-mix(in oklab, var(--core) 10%, var(--eria-hex-surface, Canvas));
			}
			.lit .frame {
				filter: var(--eria-hex-core-glow, drop-shadow(0 0 0.2rem var(--core)));
			}
			.glyph {
				color: var(--core);
			}
			/* Signed out: plain edge, dashed. */
			.guest .frame polygon {
				stroke: var(--eria-hex-edge-ro, GrayText);
				stroke-width: 1.5px;
				stroke-dasharray: 5 4;
			}
			/* The focus ring stays solid. */
			.cell:has(.hit:focus-visible) .frame polygon {
				stroke: var(--eria-focus, Highlight);
				stroke-width: calc(var(--eria-focus-width, 3px) * 1.5);
				stroke-dasharray: none;
			}
			.guest .glyph {
				color: var(--eria-ink, CanvasText);
			}
			.pulse {
				position: absolute;
				inset: 0;
				inline-size: 100%;
				block-size: 100%;
				overflow: visible;
				pointer-events: none;
				opacity: 0;
			}
			.pulse polygon {
				fill: none;
				stroke: var(--eria-hex-edge-ro, GrayText);
				stroke-width: 1.2px;
				vector-effect: non-scaling-stroke;
			}
			.avatar {
				box-sizing: border-box;
				display: grid;
				place-items: center;
				inline-size: clamp(2rem, 32cqi, 3.4rem);
				aspect-ratio: 1;
				border: 2px solid var(--core);
				border-radius: 50%;
				font-size: clamp(0.9rem, 14cqi, 1.5rem);
				font-weight: 600;
			}
			@media (prefers-reduced-motion: no-preference) {
				.guest .frame polygon {
					animation: eria-core-march calc(4.2s * var(--eria-motion-time, 1)) linear var(--eria-hex-loops, 1);
					animation-play-state: var(--eria-motion-ambient, running);
				}
				.guest .pulse {
					animation: eria-core-pulse calc(2.8s * var(--eria-motion-time, 1)) ease-out var(--eria-hex-loops, 1);
					animation-play-state: var(--eria-motion-ambient, running);
				}
				.lit .frame {
					animation: eria-core-breathe calc(3.8s * var(--eria-motion-time, 1)) ease-in-out var(--eria-hex-loops, 1);
					animation-play-state: var(--eria-motion-ambient, running);
				}
				.frame polygon {
					transition:
						stroke calc(0.75s * var(--eria-motion-time, 1)) ease,
						fill calc(0.75s * var(--eria-motion-time, 1)) ease;
				}
			}
			/* Three marches of one dash period (9) in one 4.2 s play. */
			@keyframes eria-core-march {
				to {
					stroke-dashoffset: -27;
				}
			}
			@keyframes eria-core-pulse {
				from {
					scale: 1;
					opacity: 0.7;
				}
				to {
					scale: 1.38;
					opacity: 0;
				}
			}
			@keyframes eria-core-breathe {
				0%,
				100% {
					filter: var(--eria-hex-core-glow, drop-shadow(0 0 0.2rem var(--core)));
				}
				50% {
					filter: var(--eria-hex-core-glow-strong, drop-shadow(0 0 0.95rem var(--core)));
				}
			}
			@media (forced-colors: active) {
				.core .frame polygon {
					stroke: CanvasText;
				}
			}
		`
	];

	declare mode: HexMode;
	/** Name of the signed-in user (its first letter fills the avatar). */
	declare user: string;

	constructor() {
		super();
		this.mode = 'guest';
		this.user = '';
	}

	/** Mode change: the cell turns a sixth of a turn and pulses, 750 ms. */
	protected updated(changed: PropertyValues<this>) {
		if (!changed.has('mode') || changed.get('mode') === undefined) return;
		if (motion() === 'none') return;
		this.renderRoot.querySelector('.cell')?.animate(
			[
				{ rotate: '0deg', scale: 1 },
				{ rotate: '30deg', scale: 1.08, offset: 0.5 },
				{ rotate: '60deg', scale: 1 }
			],
			{ duration: 750, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }
		);
	}

	#activate() {
		const type = this.mode === 'guest' ? 'eria-signin' : 'eria-signout';
		this.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true }));
	}

	protected render() {
		const guest = this.mode === 'guest';
		const label = guest ? t('login') : this.user;
		const sub = guest ? t('fullAccess') : t('signOut');
		const initial = [...this.user.trim()][0]?.toLocaleUpperCase() ?? '';
		return html`<div class="cell core ${this.mode} ${guest ? '' : 'lit'}" part="cell">
			${guest
				? html`<svg class="pulse" viewBox="0 0 100 115.47" aria-hidden="true">
						<polygon points="50,1.2 98.8,29.4 98.8,86.1 50,114.3 1.2,86.1 1.2,29.4" />
					</svg>`
				: nothing}
			${hexFrame()}
			<button class="hit" @click=${() => this.#activate()}>
				${guest
					? html`<hex-icon class="glyph" name="lock"></hex-icon>`
					: html`<span class="avatar" aria-hidden="true">${initial}</span>`}
				<span class="label">${label}</span>
				<span class="state">${sub}</span>
			</button>
		</div>`;
	}
}
