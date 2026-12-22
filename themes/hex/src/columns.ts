// The columns beside the nest: who is where, and what a move changes. Pure, tested without the SDK.

export type Side = 'left' | 'right';
export const SIDES: Side[] = ['left', 'right'];
/** The `cell` of an element of a column: its side and its place from the top. */
export type SideCell = [Side, number];
export type Columns = Record<Side, string[]>;

export const isSideCell = (c: unknown): c is SideCell => Array.isArray(c) && c.length === 2 && SIDES.includes(c[0]) && Number.isInteger(c[1]);

/** The elements of each column, from the top; equal places keep the page's order. */
export function columnsOf(elements: { id: string; cell: SideCell }[]): Columns {
	const column = (side: Side) =>
		elements
			.filter((e) => e.cell[0] === side)
			.sort((a, b) => a.cell[1] - b.cell[1])
			.map((e) => e.id);
	return { left: column('left'), right: column('right') };
}

/**
 * Moves an element up, down (past the next one *shown*: a column may hold elements of other
 * contexts) or to the end of the other column; gives the new columns.
 */
export function moveSide(columns: Columns, id: string, act: 'up' | 'down' | 'other', shown: (id: string) => boolean = () => true): Columns {
	const side = SIDES.find((s) => columns[s].includes(id));
	if (!side) return columns;
	const list = columns[side].filter((x) => x !== id);
	if (act === 'other') {
		const to = side === 'left' ? 'right' : 'left';
		return { [side]: list, [to]: [...columns[to], id] } as Columns;
	}
	const seen = columns[side].filter((x) => x === id || shown(x));
	const next = seen[seen.indexOf(id) + (act === 'up' ? -1 : 1)];
	if (!next) return columns;
	list.splice(list.indexOf(next) + (act === 'up' ? 0 : 1), 0, id);
	return { ...columns, [side]: list };
}
