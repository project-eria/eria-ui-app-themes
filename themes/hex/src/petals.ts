import { css } from '/_sdk/eria-widgets.js';
import { HEX_RATIO, axialToPixel, petalCells } from './geometry';

// Petals: hexagons unfolding around a hexagon in a native modal <dialog>
// (group of links, choice). The page behind is blurred and out of reach.

export const GAP = 0.06; // same gap as the nest
const MARGIN = 8; // px kept free at the edges of the window

/** Center and petal size of a flower of `n` petals. */
export type FlowerPlace = { x: number; y: number; size: number };

/** On the hexagon (`box`), moved and shrunk so that every petal stays in the window. */
export function flowerPlace(box: DOMRect, n: number): FlowerPlace {
	// Extent of the flower around its center, in cell widths.
	let ux = 0.5;
	let uy = HEX_RATIO / 2;
	for (const [q, r] of petalCells(n)) {
		const { x, y } = axialToPixel(q, r, 1, GAP);
		ux = Math.max(ux, Math.abs(x) + 0.5);
		uy = Math.max(uy, Math.abs(y) + HEX_RATIO / 2);
	}
	const w = innerWidth - 2 * MARGIN;
	const h = innerHeight - 2 * MARGIN;
	const size = Math.max(64, Math.min(box.width, w / (2 * ux), h / (2 * uy)));
	const clamp = (v: number, half: number, max: number) => (2 * half >= max ? max / 2 : Math.min(Math.max(v, half), max - half));
	return {
		x: MARGIN + clamp(box.left + box.width / 2 - MARGIN, ux * size, w),
		y: MARGIN + clamp(box.top + box.height / 2 - MARGIN, uy * size, h),
		size
	};
}

/** Offset of petal `i` of `n` from the center, in px. */
export function petalOffset(i: number, n: number, place: FlowerPlace): { x: number; y: number } {
	const [q, r] = petalCells(n)[i];
	return axialToPixel(q, r, place.size, place.size * GAP);
}

/** Dialog, blurred backdrop, petals and their unfolding. */
export const petalStyles = css`
	dialog {
		position: fixed;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		max-inline-size: none;
		max-block-size: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--eria-ink, CanvasText);
		overflow: hidden;
	}
	/* The page stays visible behind, strongly blurred: its context, without competing with the petals. */
	dialog::backdrop {
		background: rgb(0 0 0 / 0.45);
		background: var(--eria-hex-veil, color-mix(in oklab, var(--eria-bg, Canvas) 55%, transparent));
		-webkit-backdrop-filter: var(--eria-hex-veil-glass, blur(14px) saturate(0.8));
		backdrop-filter: var(--eria-hex-veil-glass, blur(14px) saturate(0.8));
	}
	:host-context([data-contrast]) dialog::backdrop {
		background: color-mix(in oklab, var(--eria-bg, Canvas) 85%, transparent);
	}
	.petal {
		position: absolute;
		inline-size: var(--s);
		aspect-ratio: 100 / 115.47;
		container-type: inline-size;
		translate: -50% -50%;
	}
	.petal .cell {
		animation: none;
	}
	@media (prefers-reduced-motion: no-preference) {
		.petal {
			animation: unfold calc(260ms * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1) both;
			animation-delay: calc(var(--i, 0) * 30ms * var(--eria-motion-time, 1));
		}
		.petal.center {
			animation: none;
		}
	}
	@keyframes unfold {
		from {
			transform: translate(var(--fx), var(--fy)) scale(0.35);
			opacity: 0;
		}
	}
`;
