import { css } from '/_sdk/eria-widgets.js';

/** Look shared by Hex's full-screen panels (« Ajouter », « Réglages »): a native
 * modal dialog on the Nuit ground, its header, round close button and footer. */
export const panelStyles = css`
		dialog {
			box-sizing: border-box;
			inset: 0;
			inline-size: 100%;
			block-size: 100%;
			max-inline-size: none;
			max-block-size: none;
			margin: 0;
			padding: 0;
			border: 0;
			color: var(--eria-ink, CanvasText);
			font-family: var(--eria-font, inherit);
			background: radial-gradient(ellipse 70% 60% at 45% 50%, #14263d 0%, #0a1424 50%, #04070d 100%);
		}
		dialog[open] {
			display: grid;
			grid-template: auto 1fr auto / 15rem 1fr;
			animation: fade 0.2s ease-out;
		}
		@keyframes fade {
			from {
				opacity: 0;
			}
		}
		dialog.still[open] {
			animation: none;
		}
		button,
		input {
			font: inherit;
			color: inherit;
		}
		:focus-visible {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: 3px;
		}
		.vh {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		header {
			grid-column: 1 / -1;
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 1rem 1.5rem;
			padding: 1.75rem 2.5rem 1rem;
		}
		header > div {
			margin-inline-end: auto;
		}
		h2 {
			margin: 0;
			font-size: 1.625rem;
			font-weight: 700;
		}
		h2:focus {
			outline: none;
		}
		.where,
		.muted {
			color: var(--eria-muted, GrayText);
		}
		.search {
			display: flex;
			align-items: center;
			gap: 0.625rem;
			inline-size: min(24rem, 100%);
			min-block-size: 2.75rem;
			box-sizing: border-box;
			padding: 0 1rem;
			border: 1.5px solid var(--eria-line, GrayText);
			border-radius: 1.375rem;
			background: color-mix(in oklab, var(--eria-surface, Canvas) 85%, transparent);
		}
		.search:focus-within {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: 3px;
		}
		.search input {
			flex: 1;
			min-inline-size: 0;
			border: 0;
			outline: none;
			background: transparent;
		}
		.round {
			inline-size: 2.75rem;
			block-size: 2.75rem;
			border: 1.5px solid var(--eria-line, GrayText);
			border-radius: 50%;
			background: transparent;
			font-size: 1.25rem;
			cursor: pointer;
		}

		footer {
			grid-column: 1 / -1;
			padding: 0.875rem 2.5rem 1.25rem;
			border-block-start: 1px solid color-mix(in oklab, var(--eria-line, GrayText) 50%, transparent);
		}
`;
