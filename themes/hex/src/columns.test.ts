import { describe, expect, it } from 'vitest';
import { columnsOf, isSideCell, moveSide } from './columns';

describe('columns beside the nest', () => {
	const columns = { left: ['a', 'b', 'c'], right: ['d'] };
	it('tells a column place from a cell of the nest', () => {
		expect([['left', 0], ['right', 3], [1, 0], null, ['top', 1]].map(isSideCell)).toEqual([true, true, false, false, false]);
	});
	it('orders each column by place', () => {
		expect(columnsOf([{ id: 'b', cell: ['left', 1] }, { id: 'd', cell: ['right', 0] }, { id: 'a', cell: ['left', 0] }])).toEqual({ left: ['a', 'b'], right: ['d'] });
	});
	it('moves up, down and across, and stays put at the ends', () => {
		expect(moveSide(columns, 'b', 'up').left).toEqual(['b', 'a', 'c']);
		expect(moveSide(columns, 'b', 'down').left).toEqual(['a', 'c', 'b']);
		expect(moveSide(columns, 'a', 'other')).toEqual({ left: ['b', 'c'], right: ['d', 'a'] });
		expect(moveSide(columns, 'a', 'up')).toEqual(columns);
	});
	it('goes past the elements of other contexts', () => {
		expect(moveSide(columns, 'c', 'up', (id) => id !== 'b').left).toEqual(['c', 'a', 'b']);
	});
});
