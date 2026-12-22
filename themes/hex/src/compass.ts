// Directions in degrees from the north, in words, apart so that they are tested without the SDK.

/** Which of the eight winds an angle belongs to: 0 for the north, clockwise. */
export const sector = (angle: number) => ((Math.round(angle / 45) % 8) + 8) % 8;

/** The wind most often seen among the angles (the first one seen when equal). */
export function mostOften(angles: number[]): number {
	const seen = new Map<number, number>();
	for (const a of angles) seen.set(sector(a), (seen.get(sector(a)) ?? 0) + 1);
	return [...seen].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}
