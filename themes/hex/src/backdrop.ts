import { css } from '/_sdk/eria-widgets.js';

/**
 * Backdrop of every Hex page type (aspect Nuit, 2026-10-25): a night-blue
 * gradient lit at the center (`--eria-hex-backdrop`) and a faint grid of
 * hexagons fading towards the edges (`--eria-hex-grid`). Decoration only:
 * every contrast is measured against its lightest point (REPORT.md). High
 * contrast replaces both with a flat background.
 */
export const backdropStyles = css`
	:host {
		background: var(--eria-hex-backdrop, var(--eria-bg, Canvas));
		background-color: var(--eria-bg, Canvas);
		isolation: isolate;
	}
	:host::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		pointer-events: none;
		background-image: var(--eria-hex-grid, none);
		-webkit-mask-image: radial-gradient(ellipse 70% 65% at 50% 50%, #000 15%, transparent 80%);
		mask-image: radial-gradient(ellipse 70% 65% at 50% 50%, #000 15%, transparent 80%);
	}
	@media (forced-colors: active) {
		:host {
			background: Canvas;
		}
		:host::before {
			display: none;
		}
	}
`;
