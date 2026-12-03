import { describe, expect, it } from 'vitest';
import { range } from './period';

const DAY = 86400;
const at = (s: string) => new Date(s); // local time (TZ=Europe/Paris in the script)

describe('history ranges', () => {
	it('24 h slides with the clock, 15 min for a gauge and hours for a counter', () => {
		const w = range('day', 0, at('2026-12-03T14:20:00'));
		expect(w.to - w.from).toBe(DAY);
		expect(w.maxPoints).toBe(24);
		expect(w.gauge).toBe(96);
	});
	it('7 days are whole local days up to now, asked so that buckets round to one day', () => {
		const w = range('week', 0, at('2026-12-03T14:20:00'));
		expect(new Date(w.from * 1000)).toEqual(at('2026-11-27T00:00:00'));
		expect(new Date(w.end * 1000)).toEqual(at('2026-12-04T00:00:00'));
		const width = Math.ceil((w.to - w.from) / w.maxPoints);
		expect(Math.round(width / DAY)).toBe(1);
	});
	it('a past week is complete and ends where the next one starts', () => {
		const now = at('2026-12-03T14:20:00');
		expect(range('week', 1, now).end).toBe(range('week', 0, now).from);
		expect(range('week', 1, now).maxPoints).toBe(7);
	});
	it('a span over the change of hour still rounds to whole days and weeks', () => {
		const w = range('month', 0, at('2026-11-10T00:30:00')); // from 12 Oct, over 25 Oct
		expect(Math.round(Math.ceil((w.to - w.from) / w.maxPoints) / DAY)).toBe(1);
		const y = range('year', 0, at('2026-12-03T14:20:00'));
		expect(Math.round(Math.ceil((y.to - y.from) / y.maxPoints) / DAY)).toBe(7);
	});
});
