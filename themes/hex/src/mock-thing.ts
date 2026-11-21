// In-memory Thing for stories and tests: no network, actions change the values.
import type { ThingHandle } from './base';
type Listener = Parameters<ThingHandle['observe']>[1];

type Values = Record<string, unknown>;
export type MockAction = (values: Values, input?: unknown) => Values | Promise<Values>;

export interface MockThing extends ThingHandle {
	/** Changes a value as if the house did it (lamp switched at the wall). */
	set(property: string, value: unknown): void;
	/** Fires an event as if the house did (a camera's detection). */
	fire(event: string, data?: unknown): void;
}

export function mockThing(
	id: string,
	initial: Values,
	actions: Record<string, MockAction> = {},
	{ delay = 0 }: { delay?: number } = {}
): MockThing {
	const values: Values = { ...initial };
	const listeners = new Map<string, Set<Listener>>();
	const emit = (p: string) => listeners.get(p)?.forEach((l) => l(values[p]));
	const events = new Map<string, Set<Listener>>();
	return {
		id,
		read: async (p) => values[p],
		subscribe: (e, l) => {
			const set = events.get(e) ?? new Set<Listener>();
			events.set(e, set);
			set.add(l);
			return () => {
				set.delete(l);
			};
		},
		write: async (p, v) => {
			values[p] = v;
			emit(p);
		},
		invoke: async (action, input) => {
			const run = actions[action];
			if (!run) throw new Error(`Unknown action: ${action}`);
			if (delay) await new Promise((r) => setTimeout(r, delay));
			const next = await run(values, input);
			Object.assign(values, next);
			Object.keys(next).forEach(emit);
		},
		observe: (p, l) => {
			const set = listeners.get(p) ?? new Set<Listener>();
			listeners.set(p, set);
			set.add(l);
			if (p in values) l(values[p]);
			return () => {
				set.delete(l);
			};
		},
		set: (p, v) => {
			values[p] = v;
			emit(p);
		},
		fire: (e, data) => events.get(e)?.forEach((l) => l(data))
	};
}

export const toggle: MockAction = (v) => ({ on: !v.on });
export const failing =
	(message: string): MockAction =>
	() => {
		throw new Error(message);
	};
