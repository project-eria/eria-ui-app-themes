// In-memory Thing for stories and tests: no network, actions change the values.
import type { ThingHandle } from './base';
type Listener = Parameters<ThingHandle['observe']>[1];

type Values = Record<string, unknown>;
/** What an action may do besides returning the new values: move like a real device. */
export interface MockHouse {
	set(property: string, value: unknown): void;
	/** The set point eria-ui-server would push (undefined: cleared). */
	setpoint(property: string, value: unknown): void;
}
export type MockAction = (values: Values, input?: unknown, house?: MockHouse) => Values | Promise<Values>;

export interface MockThing extends ThingHandle {
	/** Changes a value as if the house did it (lamp switched at the wall). */
	set(property: string, value: unknown): void;
	/** Fires an event as if the house did (a camera's detection). */
	fire(event: string, data?: unknown): void;
	/** A set point as eria-ui-server pushes it (another terminal's command); undefined clears it. */
	setpoint(property: string, value: unknown): void;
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
	const setpoints: Values = {};
	const setpointListeners = new Map<string, Set<Listener>>();
	const house: MockHouse = {
		set: (p, v) => {
			values[p] = v;
			emit(p);
		},
		setpoint: (p, v) => {
			if (v === undefined) delete setpoints[p];
			else setpoints[p] = v;
			setpointListeners.get(p)?.forEach((l) => l(v));
		}
	};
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
			const next = await run(values, input, house);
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
		observeSetpoint: (p, l) => {
			const set = setpointListeners.get(p) ?? new Set<Listener>();
			setpointListeners.set(p, set);
			set.add(l);
			l(setpoints[p]);
			return () => {
				set.delete(l);
			};
		},
		set: house.set,
		setpoint: house.setpoint,
		fire: (e, data) => events.get(e)?.forEach((l) => l(data))
	};
}

/**
 * An action that moves a number like a real device: the set point at once, then the property
 * step by step (every `every` ms, `steps` steps) until it gets there, and the set point cleared.
 */
export const travel =
	(property: string, target: (input: unknown, values: Values) => number, { steps = 8, every = 400 } = {}): MockAction =>
	(values, input, house) => {
		const from = Number(values[property] ?? 0);
		const to = target(input, values);
		house!.setpoint(property, to);
		for (let i = 1; i <= steps; i++)
			setTimeout(() => {
				house!.set(property, Math.round(from + ((to - from) * i) / steps));
				if (i === steps) house!.setpoint(property, undefined);
			}, every * i);
		return {};
	};

export const toggle: MockAction = (v) => ({ on: !v.on });
export const failing =
	(message: string): MockAction =>
	() => {
		throw new Error(message);
	};

/** A fake camera picture (JPEG, base64 without its prefix): a sky, a ground, the time. */
export function picture(hue: number, width = 640, label = ''): string {
	const c = document.createElement('canvas');
	c.width = width;
	c.height = Math.round((width * 9) / 16);
	const g = c.getContext('2d')!;
	const sky = g.createLinearGradient(0, 0, 0, c.height);
	sky.addColorStop(0, `hsl(${hue} 30% 45%)`);
	sky.addColorStop(1, `hsl(${hue} 25% 15%)`);
	g.fillStyle = sky;
	g.fillRect(0, 0, c.width, c.height);
	g.fillStyle = `hsl(${hue + 40} 25% 25%)`;
	g.fillRect(0, c.height * 0.62, c.width, c.height);
	g.fillStyle = 'rgb(255 255 255 / 0.85)';
	g.font = `${Math.round(width / 22)}px system-ui`;
	g.fillText(`${label} ${new Date().toLocaleTimeString()}`, width * 0.04, width * 0.07);
	return c.toDataURL('image/jpeg', 0.8).split(',')[1];
}
