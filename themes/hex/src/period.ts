// Time ranges of the « Historique » (history.ts), apart so that they are tested without the SDK.
export type Period = 'day' | 'week' | 'month' | 'year';
const DAY = 86400;
/** Days shown per period (« 24 h » is a sliding day, the others whole local days). */
const SPAN: Record<Period, number> = { day: 1, week: 7, month: 30, year: 364 };

/** Midnight (local time) that starts the day of `d`, in unix seconds. */
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 1000;

/** The time range shown: `back` periods before the current one. */
export function range(period: Period, back: number, now = new Date()): { from: number; to: number; end: number; maxPoints: number; gauge?: number } {
	const nowS = Math.floor(now.getTime() / 1000);
	if (period === 'day') {
		const end = nowS - back * DAY;
		// 15 min for a gauge (raw samples), hours for a counter (consumption per hour).
		return { from: end - DAY, to: end, end, maxPoints: 24, gauge: 96 };
	}
	const today = new Date(now);
	today.setDate(today.getDate() + 1 - back * SPAN[period]);
	const end = midnight(today);
	const start = new Date(today);
	start.setDate(start.getDate() - SPAN[period]);
	const from = midnight(start);
	const to = Math.min(end, nowS);
	// service-history rounds a bucket to whole local days from 1 day up: asking for floor(range /
	// bucket) points gives a width between 1 and n/(n−1) buckets, which it rounds to 1 (DST too).
	const bucket = period === 'year' ? 7 * DAY : DAY;
	return { from, to, end, maxPoints: Math.max(1, Math.floor((to - from) / bucket)) };
}
