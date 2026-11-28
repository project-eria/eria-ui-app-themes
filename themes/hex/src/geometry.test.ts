import { describe, expect, it } from 'vitest';
import { HEX_RATIO, axialToPixel, roundedPath, roundedShape, fit, petalCells, place, placeByRules, ring, ringOf, spiral } from './geometry';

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

describe('double cells', () => {
	it('takes the chosen cell and its right neighbour', () => {
		const placed = place([
			{ id: 'cam', cell: [1, 0], cells: 2 },
			{ id: 'a', cell: [2, 0] }
		]);
		expect(placed.get('cam')).toEqual([1, 0]);
		// [2, 0] is the camera's second cell: « a » goes elsewhere.
		expect(placed.get('a')).not.toEqual([2, 0]);
		expect(placed.get('a')).not.toEqual([1, 0]);
	});
	it('ends on the chosen cell when its right neighbour is taken, never on the center', () => {
		expect(fit([1, 0], 2, new Set(['0,0', '2,0']))).toBeNull();
		expect(fit([2, -1], 2, new Set(['0,0', '3,-1']))).toEqual([1, -1]);
		expect(fit([-1, 0], 2, new Set(['0,0']))).toEqual([-2, 0]);
	});
	it('places doubles that chose nothing on two free cells of a row', () => {
		const placed = place([{ id: 'cam', cells: 2 }, { id: 'a' }, { id: 'b' }]);
		const [q, r] = placed.get('cam')!;
		const used = [...placed.entries()].filter(([id]) => id !== 'cam').map(([, c]) => String(c));
		expect(used).not.toContain(`${q},${r}`);
		expect(used).not.toContain(`${q + 1},${r}`);
		expect([`${q},${r}`, `${q + 1},${r}`]).not.toContain('0,0');
	});
});

describe('rounded corners', () => {
	it('starts after the first corner and curves through each vertex', () => {
		expect(roundedPath('0,0 10,0 10,10', 2)).toBe('M2,0 L8,0 Q10,0 10,2 L10,8 Q10,10 8.59,8.59 L1.41,1.41 Q0,0 2,0 Z');
	});
	it('caps the radius at half the shortest edge', () => {
		expect(roundedPath('0,0 4,0 4,4 0,4', 10)).toBe('M2,0 L2,0 Q4,0 4,2 L4,2 Q4,4 2,4 L2,4 Q0,4 0,2 L0,2 Q0,0 2,0 Z');
	});
	it('gives the same outline as a CSS shape, in % of the box', () => {
		expect(roundedShape('0,0 10,0 10,20', 2, 10, 20)).toBe(
			'shape(from 20% 0%, line to 80% 0%, curve to 100% 10% with 100% 0%, line to 100% 90%, curve to 91.06% 91.06% with 100% 100%, line to 8.94% 8.94%, curve to 20% 0% with 0% 0%, close)'
		);
	});
});

describe('placement by rules (CONTEXT-PAGES-DESIGN §2.3)', () => {
	// The worked example of the design: ring 1 = HG [0,-1], HD [1,-1], D [1,0], BD [0,1], BG [-1,1], G [-1,0].
	const list = [
		{ id: 'alarme' },
		{ id: 'chauffage' },
		{ id: 'volets', rules: ['morning', 'evening', 'guests'] },
		{ id: 'cuisine', rules: ['morning'] },
		{ id: 'ambiance', rules: ['evening', 'guests'] },
		{ id: 'meteo', rules: ['morning'] },
		{ id: 'scene', rules: ['evening'] },
		{ id: 'cameras', rules: ['away'] },
		{ id: 'portail', rules: ['away'] },
		{ id: 'simulation', rules: ['away'] },
		{ id: 'media', rules: ['evening'] },
		{ id: 'veilleuse', rules: ['night'] },
		{ id: 'eteindre', rules: ['night'] }
	];
	it('shares cells between elements never shown together, the same cells in every context', () => {
		const placed = placeByRules(list);
		const at = (id: string) => String(placed.get(id));
		const first = spiral(1).map(String).filter((c) => c !== '0,0'); // ring 1, in the nest's order
		expect([at('alarme'), at('chauffage'), at('volets')]).toEqual(first.slice(0, 3)); // fixed first, then by list order
		// Never shown together: they share (the design's table).
		expect(at('ambiance')).toBe(at('cuisine')); // evening / morning
		expect(at('scene')).toBe(at('meteo'));
		expect(at('cameras')).toBe(at('volets')); // away / morning-evening-guests
		expect(at('portail')).toBe(at('cuisine'));
		expect(at('simulation')).toBe(at('meteo'));
		expect(at('veilleuse')).toBe(at('volets')); // night
		expect(at('eteindre')).toBe(at('cuisine'));
		expect(at('media')).toBe(first[5]); // the evening has 6 elements: the whole ring
		// Shown together: never on the same cell, under any rule.
		for (const rule of ['default', 'morning', 'evening', 'guests', 'away', 'night']) {
			const cells = list.filter((e) => !e.rules || e.rules.includes(rule)).map((e) => at(e.id));
			expect(new Set(cells).size).toBe(cells.length);
		}
	});
	it('keeps a pin, unless an element shown with it holds the cell', () => {
		const at = placeByRules([
			{ id: 'a', cell: [1, 0] },
			{ id: 'b', rules: ['away'], cell: [1, 0] }, // fixed « a » is shown with it: moves
			{ id: 'c', rules: ['incident'], cell: [1, 0] } // Incident shows only its own: shares
		]);
		expect([String(at.get('a')), String(at.get('c'))]).toEqual(['1,0', '1,0']);
		expect(String(at.get('b'))).not.toBe('1,0');
	});

	it('places the elements without a cell in the zone only, from the ring the page sets', () => {
		const elements = [{ id: 'pinned', cell: [1, 0] }, { id: 'a' }, { id: 'b' }, { id: 'c', cells: 2 }];
		for (const placed of [place(elements, 2), placeByRules(elements, 2)]) {
			expect(placed.get('pinned')).toEqual([1, 0]); // a chosen cell stays, even before the zone
			for (const id of ['a', 'b']) expect(ringOf(placed.get(id)!)).toBe(2);
			const [q, r] = placed.get('c')!;
			expect([ringOf([q, r]), ringOf([q + 1, r])].every((k) => k >= 2)).toBe(true);
		}
		// Without a zone: from ring 1, as before.
		expect(ringOf(placeByRules([{ id: 'a' }]).get('a')!)).toBe(1);
	});
});
