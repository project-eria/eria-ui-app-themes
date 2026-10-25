// Geometry of the Hex theme (pointy-top hexagons, PLAN §5.6).

/** Height of a hexagon for a width of 1: H = W × 2/√3 ≈ 1.1547. */
export const HEX_RATIO = 2 / Math.sqrt(3);

/** Outline drawn in a 100 × 115.47 viewBox, inset by 1.2 so the stroke stays inside. */
export const HEX_VIEWBOX = '0 0 100 115.47';
export const HEX_POINTS = '50,1.2 98.8,29.4 98.8,86.1 50,114.3 1.2,86.1 1.2,29.4';

/** Same outline as a CSS polygon, used as the hit area (clip-path) of the controls. */
export const HEX_CLIP = 'polygon(50% 1.04%, 98.8% 25.46%, 98.8% 74.56%, 50% 98.96%, 1.2% 74.56%, 1.2% 25.46%)';

/** Center of the axial cell (q, r), in units of the hex width, relative to the cell (0, 0). */
export function axialToPixel(q: number, r: number, width = 1, gap = 0): { x: number; y: number } {
	const step = width + gap;
	return { x: step * (q + r / 2), y: step * HEX_RATIO * 0.75 * r };
}

/** An axial cell [q, r]; [0, 0] is the center of the nest. */
export type Cell = [number, number];

/** Ring of a cell: its distance to the center, in hexagons. */
export const ringOf = ([q, r]: Cell): number => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;

const DIRECTIONS: Cell[] = [
	[1, 0],
	[1, -1],
	[0, -1],
	[-1, 0],
	[-1, 1],
	[0, 1]
];

/** Every cell from ring 1 to `rings`, ring by ring, each ring clockwise from the right:
 * the reading order of the nest, and the order free cells are filled in. */
export function spiral(rings: number): Cell[] {
	const cells: Cell[] = [];
	for (let k = 1; k <= rings; k++) {
		// Start k steps toward the bottom-left, then walk the six sides.
		let cell: Cell = [-k, k];
		for (const [dq, dr] of DIRECTIONS) {
			for (let i = 0; i < k; i++) {
				cells.push(cell);
				cell = [cell[0] + dq, cell[1] + dr];
			}
		}
	}
	// Rotate each ring so it starts on the right of the center (the first ring reads like a clock).
	return cells.sort((a, b) => ringOf(a) - ringOf(b) || angle(a) - angle(b));
}

/** Angle of a cell around the center, from the top, clockwise (0 to 2π). */
function angle([q, r]: Cell): number {
	const { x, y } = axialToPixel(q, r);
	return (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
}

const key = ([q, r]: Cell) => `${q},${r}`;

/**
 * Cells of the elements of a page: the one each element chose (PLAN §5.6),
 * unless it is the center or already taken; the others fill the free cells in
 * spiral order. Returns the cell of every element, by id.
 */
export function place(elements: { id: string; cell?: unknown }[]): Map<string, Cell> {
	const placed = new Map<string, Cell>();
	const taken = new Set([key([0, 0])]);
	const valid = (c: unknown): c is Cell => Array.isArray(c) && c.length === 2 && c.every(Number.isInteger);
	for (const e of elements) {
		if (valid(e.cell) && !taken.has(key(e.cell))) {
			placed.set(e.id, e.cell);
			taken.add(key(e.cell));
		}
	}
	const rest = elements.filter((e) => !placed.has(e.id));
	const free = spiral(Math.max(1, Math.ceil(Math.sqrt((elements.length + 1) / 3)) + 1)).filter((c) => !taken.has(key(c)));
	for (const e of rest) {
		let c = free.shift();
		// More elements than the rings planned: grow outward.
		for (let k = 2; !c; k++) c = spiral(k).find((x) => !taken.has(key(x)));
		placed.set(e.id, c);
		taken.add(key(c));
	}
	return placed;
}

/** Number of rings a set of cells reaches. */
export const ringsOf = (cells: Iterable<Cell>): number => Math.max(1, ...[...cells].map(ringOf));

/** Cells of ring `k` around [0, 0], clockwise from the top left. */
export function ring(k: number): Cell[] {
	const steps: Cell[] = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
	const cells: Cell[] = [];
	let cell: Cell = [0, -k];
	for (const [dq, dr] of steps)
		for (let i = 0; i < k; i++) {
			cells.push(cell);
			cell = [cell[0] + dq, cell[1] + dr];
		}
	return cells;
}

/** As many cells as links, ring after ring; the last ring, when not full, spread evenly around. */
export function petalCells(n: number): Cell[] {
	const cells: Cell[] = [];
	for (let k = 1; cells.length < n; k++) {
		const all = ring(k);
		const left = n - cells.length;
		// Two of a ring: side by side (left, right) rather than on a diagonal.
		const from = left === 2 ? all.length - k : 0;
		cells.push(...(left >= all.length ? all : Array.from({ length: left }, (_, i) => all[(from + Math.floor((i * all.length) / left)) % all.length])));
	}
	return cells;
}
