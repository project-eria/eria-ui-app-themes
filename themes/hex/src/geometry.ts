// Geometry of the Hex theme (pointy-top hexagons, PLAN §5.6).

/** Height of a hexagon for a width of 1: H = W × 2/√3 ≈ 1.1547. */
export const HEX_RATIO = 2 / Math.sqrt(3);

/** Outline drawn in a 100 × 115.47 viewBox, inset by 1.2 so the stroke stays inside. */
export const HEX_VIEWBOX = '0 0 100 115.47';
export const HEX_POINTS = '50,1.2 98.8,29.4 98.8,86.1 50,114.3 1.2,86.1 1.2,29.4';

type Point = [number, number];
/** A rounded corner: where the curve leaves the incoming edge, the vertex (control point), where it joins the next edge. */
type Corner = { from: Point; vertex: Point; to: Point };

/**
 * Rounded corners of a polygon (« x,y x,y … »): each vertex is cut `radius` units along both
 * of its edges (capped at half the shorter one, so neighbouring curves never overlap).
 */
function corners(points: string, radius: number): Corner[] {
	const pts = points
		.trim()
		.split(/\s+/)
		.map((p) => p.split(',').map(Number) as Point);
	const n = pts.length;
	const cut = ([x, y]: Point, [tx, ty]: Point): Point => {
		const len = Math.hypot(tx - x, ty - y);
		const t = Math.min(radius, len / 2) / len;
		return [x + (tx - x) * t, y + (ty - y) * t];
	};
	return pts.map((p, i) => ({ from: cut(p, pts[(i + n - 1) % n]), vertex: p, to: cut(p, pts[(i + 1) % n]) }));
}

const r2 = (v: number) => +v.toFixed(2);

/**
 * SVG path of a polygon with rounded corners (quadratic curves through each vertex).
 * It starts where the first corner's curve ends, on the edge towards the second vertex,
 * and closes with the first corner: dash patterns count from there (see base.ts, badges).
 */
export function roundedPath(points: string, radius: number): string {
	const c = corners(points, radius);
	const pt = ([x, y]: Point) => `${r2(x)},${r2(y)}`;
	const rest = [...c.slice(1), c[0]].map((k) => `L${pt(k.from)} Q${pt(k.vertex)} ${pt(k.to)}`);
	return `M${pt(c[0].to)} ${rest.join(' ')} Z`;
}

/** The same rounded outline as a CSS `shape()`, in % of a `width` × `height` box (for clip-path). */
export function roundedShape(points: string, radius: number, width: number, height: number): string {
	const c = corners(points, radius);
	const pc = ([x, y]: Point) => `${r2((x / width) * 100)}% ${r2((y / height) * 100)}%`;
	const rest = [...c.slice(1), c[0]].map((k) => `line to ${pc(k.from)}, curve to ${pc(k.to)} with ${pc(k.vertex)}`);
	return `shape(from ${pc(c[0].to)}, ${rest.join(', ')}, close)`;
}

/** Corner radius of every hexagon, in viewBox units (= % of a cell's width). Cédric, 2026-11-25. */
export const HEX_RADIUS = 8;
/** The cell's outline with its rounded corners. */
export const HEX_PATH = roundedPath(HEX_POINTS, HEX_RADIUS);

/**
 * Same outline as a CSS polygon, used as the hit area (clip-path) of the controls; sharp
 * corners, the fallback where `shape()` is unknown. HEX_SHAPE follows it with the rounded one.
 */
export const HEX_CLIP = 'polygon(50% 1.04%, 98.8% 25.46%, 98.8% 74.56%, 50% 98.96%, 1.2% 74.56%, 1.2% 25.46%)';
export const HEX_SHAPE = roundedShape(HEX_POINTS, HEX_RADIUS, 100, 115.47);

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

/** Cells an element covers: its anchor, plus its right-hand neighbour of the same row when double (PLAN §5.6, case double). */
export const coveredCells = ([q, r]: Cell, cells = 1): Cell[] => (cells === 2 ? [[q, r], [q + 1, r]] : [[q, r]]);

/**
 * Where an element of `cells` cells can go at `cell`, among the `taken` ones:
 * that cell (with its right neighbour when double), else for a double the pair
 * ending there (its left neighbour as anchor); null when neither is free.
 * The center is always taken.
 */
export function fit(cell: Cell, cells: number, taken: Set<string>): Cell | null {
	const free = (anchor: Cell) => coveredCells(anchor, cells).every((c) => !taken.has(key(c)) && key(c) !== '0,0');
	if (free(cell)) return cell;
	const left: Cell = [cell[0] - 1, cell[1]];
	return cells === 2 && free(left) ? left : null;
}

/** An anchor found for an element placed by itself, when every cell it covers is in the zone
 * (from ring `from`); else null, to look further. */
const inZone = (anchor: Cell | null, cells = 1, from = 1): Cell | null =>
	anchor && coveredCells(anchor, cells).every((c) => ringOf(c) >= from) ? anchor : null;

/**
 * Anchors of the elements of a page: the cell each element chose (PLAN §5.6),
 * unless it is the center or already taken (a double element also takes its
 * right neighbour, or the pair ending there); the others fill the free cells
 * in spiral order from ring `from` (the page's zone of the elements placed by themselves).
 * Returns the anchor of every element, by id.
 */
export function place(elements: { id: string; cell?: unknown; cells?: number }[], from = 1): Map<string, Cell> {
	const placed = new Map<string, Cell>();
	const taken = new Set([key([0, 0])]);
	const valid = (c: unknown): c is Cell => Array.isArray(c) && c.length === 2 && c.every(Number.isInteger);
	const take = (id: string, anchor: Cell, cells: number) => {
		placed.set(id, anchor);
		for (const c of coveredCells(anchor, cells)) taken.add(key(c));
	};
	for (const e of elements) {
		const anchor = valid(e.cell) ? fit(e.cell, e.cells ?? 1, taken) : null;
		if (anchor) take(e.id, anchor, e.cells ?? 1);
	}
	let rings = Math.max(from, Math.ceil(Math.sqrt((elements.length + 1) / 3)) + 1);
	for (const e of elements.filter((x) => !placed.has(x.id))) {
		let anchor: Cell | null = null;
		// More elements than the rings planned: grow outward.
		for (; !anchor; rings++) {
			for (const c of spiral(rings)) if ((anchor = inZone(fit(c, e.cells ?? 1, taken), e.cells, from))) break;
			if (anchor) break;
		}
		take(e.id, anchor, e.cells ?? 1);
	}
	return placed;
}

/** An element as the placement by rules sees it: its pinned cell, its size, the rules it appears in. */
export interface Placeable {
	id: string;
	cell?: unknown;
	cells?: number;
	/** The page's rules it appears under (CONTEXT-PAGES-DESIGN §2.2); absent: fixed (every rule but Incident). */
	rules?: string[];
}

/** Shown under `rule`: a fixed element under every rule but Incident, which shows only its own. */
export const inRule = (e: Placeable, rule: string): boolean =>
	rule === 'incident' ? !!e.rules?.includes('incident') : !e.rules || e.rules.includes(rule);

/**
 * Places a page's elements for **every rule at once** (CONTEXT-PAGES-DESIGN §2.3): the same
 * cells in every context. Two elements never shown under the same rule may share a cell. Pinned
 * ones (`cell`) first, when no element shown with them holds it; then the others in list order,
 * the fixed ones first, each in the first cell of the spiral from ring `from` (the page's zone)
 * no element shown with it holds.
 */
export function placeByRules(elements: Placeable[], from = 1): Map<string, Cell> {
	const rules = ['default', 'incident', ...new Set(elements.flatMap((e) => e.rules ?? []))];
	const together = (a: Placeable, b: Placeable) => rules.some((r) => inRule(a, r) && inRule(b, r));
	const placed = new Map<string, Cell>();
	const holders = new Map<string, Placeable[]>(); // cell → the elements on it
	const valid = (c: unknown): c is Cell => Array.isArray(c) && c.length === 2 && c.every(Number.isInteger);
	const fits = (e: Placeable, anchor: Cell) =>
		coveredCells(anchor, e.cells ?? 1).every((c) => key(c) !== '0,0' && !(holders.get(key(c)) ?? []).some((h) => together(h, e)));
	const take = (e: Placeable, anchor: Cell) => {
		placed.set(e.id, anchor);
		for (const c of coveredCells(anchor, e.cells ?? 1)) holders.set(key(c), [...(holders.get(key(c)) ?? []), e]);
	};
	const anchorAt = (e: Placeable, c: Cell): Cell | null => {
		if (fits(e, c)) return c;
		const left: Cell = [c[0] - 1, c[1]];
		return (e.cells ?? 1) === 2 && fits(e, left) ? left : null;
	};
	for (const e of elements) {
		const anchor = valid(e.cell) ? anchorAt(e, e.cell) : null;
		if (anchor) take(e, anchor);
	}
	for (const e of elements.filter((x) => !placed.has(x.id))) {
		let anchor: Cell | null = null;
		for (let rings = from; !anchor; rings++) for (const c of spiral(rings)) if ((anchor = inZone(anchorAt(e, c), e.cells, from))) break;
		take(e, anchor);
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
