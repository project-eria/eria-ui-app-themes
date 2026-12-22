import { describe, expect, it } from 'vitest';
import { mostOften, sector } from './compass';

describe('wind directions', () => {
	it('goes round the north', () => {
		expect([0, 22, 23, 90, 225, 337, 338, 360].map(sector)).toEqual([0, 0, 1, 2, 5, 7, 0, 0]);
	});
	it('counts both sides of the north together', () => {
		expect(mostOften([180, 350, 10, 90])).toBe(0);
	});
});
