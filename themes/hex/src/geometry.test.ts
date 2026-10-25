import { describe, expect, it } from 'vitest';
import { HEX_RATIO, axialToPixel, petalCells, place, ring, ringOf, spiral } from './geometry';

describe('hex geometry', () => {
	it('uses the pointy-top ratio', () => {
		expect(HEX_RATIO).toBeCloseTo(1.1547, 4);
	});
	it('places neighbours one width apart', () => {
		expect(axialToPixel(1, 0, 100)).toEqual({ x: 100, y: 0 });
		const { x, y } = axialToPixel(0, 1, 100);
		expect(x).toBeCloseTo(50);
		expect(y).toBeCloseTo(86.6, 1);
		expect(Math.hypot(x, y)).toBeCloseTo(100);
	});
	it('adds the gap between cells', () => {
		expect(axialToPixel(-1, 0, 100, 8)).toEqual({ x: -108, y: 0 });
	});
});

describe('nest placement', () => {
	it('walks the rings in order, 6 then 12 cells, without the center', () => {
		const cells = spiral(2);
		expect(cells).toHaveLength(18);
		expect(cells.slice(0, 6).every((c) => ringOf(c) === 1)).toBe(true);
		expect(new Set(cells.map(String)).size).toBe(18);
		expect(cells.some(([q, r]) => q === 0 && r === 0)).toBe(false);
	});
	it('keeps chosen cells and fills the others in spiral order', () => {
		const placed = place([
			{ id: 'a', cell: [2, 0] },
			{ id: 'b' },
			{ id: 'c', cell: [0, 0] }, // the center belongs to the account
			{ id: 'd', cell: [2, 0] } // taken by a
		]);
		expect(placed.get('a')).toEqual([2, 0]);
		const first = spiral(1);
		expect(placed.get('b')).toEqual(first[0]);
		expect(placed.get('c')).toEqual(first[1]);
		expect(placed.get('d')).toEqual(first[2]);
	});
	it('grows outward when the rings are full', () => {
		const many = Array.from({ length: 30 }, (_, i) => ({ id: String(i) }));
		const cells = [...place(many).values()];
		expect(new Set(cells.map(String)).size).toBe(30);
		expect(Math.max(...cells.map(ringOf))).toBe(3);
	});
});

describe('petals of a group of links', () => {
	it('walks a ring clockwise from the top left', () => {
		expect(ring(1)).toEqual([[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]]);
		expect(ring(2)).toHaveLength(12);
		expect(ring(2).every((c) => ringOf(c) === 2)).toBe(true);
	});
	it('fills the first ring, then the next', () => {
		expect(petalCells(2)).toEqual([[-1, 0], [1, 0]]);
		expect(petalCells(6)).toEqual(ring(1));
		expect(petalCells(8).map(ringOf)).toEqual([1, 1, 1, 1, 1, 1, 2, 2]);
	});
});
