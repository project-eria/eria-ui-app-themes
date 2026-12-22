import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type ThemeElement } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, picture, toggle } from './mock-thing';

/**
 * Simple widgets (clock, readings, consumption), beside the nest or in the
 * bar of a room page. Each one has two shapes: "column" (tablet,
 * desktop) and "chip" (phone, under the nest); "auto" picks by screen width.
 */
const meta: Meta = { title: 'Hex/Simples' };
export default meta;

const fixed = new Date('2026-10-19T18:42:00');
const outdoor = () => mockThing('urn:eria:demo:meteo', { temperature: 14, sky: 'Éclaircies · vent 12 km/h' });
const indoor = () => mockThing('urn:eria:demo:salon', { temperature: 21.5, humidity: 48 });
const meter = () => mockThing('urn:eria:demo:compteur', { power: 1830 });
const history = [620, 540, 900, 1400, 1250, 980, 760, 1100, 2100, 1650, 1300, 1830];

export const Horloge: StoryObj = { render: () => html`<hex-clock .now=${fixed} shape="column"></hex-clock>` };
export const HorlogeReelle: StoryObj = { render: () => html`<hex-clock shape="column"></hex-clock>` };
export const Exterieur: StoryObj = {
	render: () =>
		html`<hex-reading unit="°" .thing=${outdoor()} property="temperature" sub-property="sky" label="Extérieur" icon="weather" digits="0" shape="column"></hex-reading>`
};
export const Interieur: StoryObj = {
	render: () =>
		html`<hex-reading unit="°" .thing=${indoor()} property="temperature" sub-property="humidity" sub="Humidité {value} %" label="Intérieur" align="end" shape="column"></hex-reading>`
};

/** A new reading arrives every 2 s: the bars shift and grow. */
export const Consommation: StoryObj = {
	render: () => {
		const thing = meter();
		const timer = setInterval(() => thing.set('power', Math.round(400 + Math.random() * 2200)), 2000);
		setTimeout(() => clearInterval(timer), 60_000);
		return html`<hex-power .thing=${thing} .history=${history} align="end" shape="column"></hex-power>`;
	}
};

/** Phone shape: compact chips under the nest. */
export const Puces: StoryObj = {
	render: () => html`<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;max-inline-size:22rem">
		<hex-clock .now=${fixed} shape="chip"></hex-clock>
		<hex-reading unit="°" .thing=${indoor()} property="temperature" label="Intérieur" shape="chip"></hex-reading>
		<hex-reading unit="°" .thing=${outdoor()} property="temperature" label="Extérieur" digits="0" shape="chip"></hex-reading>
		<hex-power .thing=${meter()} .history=${history} shape="chip"></hex-power>
	</div>`
};

const el = (id: string, name: string, tag: string, props: Record<string, unknown>, options: Record<string, unknown> = {}, linked?: Record<string, unknown>): ThemeElement => ({
	id,
	type: 'service',
	name,
	status: 'ok',
	options: { cell: null, category: '', icon: '', page: '', ...options },
	spec: { tag, props: { label: name, online: true, ...props, ...(linked ? { linked } : {}), options: { category: '', icon: '', ...options } } }
});

/** A Thing with a recorded day: a wave around each value, or what a meter counted. */
function recorded(id: string, values: Record<string, unknown>, kind: 'gauge' | 'counter' = 'gauge') {
	const thing = mockThing(id, values);
	thing.recorded = async () => Object.keys(values);
	thing.history = async (properties, from, to = Math.floor(Date.now() / 1000), maxPoints = 500) =>
		properties.map((property) => ({
			property,
			kind,
			columns: [],
			points: Array.from({ length: maxPoints }, (_, i) => {
				const v = Number(values[property]);
				const wave = 1 + 0.08 * Math.sin((i / maxPoints) * 2 * Math.PI - 2);
				const time = from + ((to - from) * i) / maxPoints;
				return kind === 'counter' ? [time, v, 142 / maxPoints] : [time, v * wave - 0.1, v * wave + 0.1, v * wave];
			})
		}));
	return thing;
}

const degrees = { type: 'number', unit: '°C' };
const litres = { type: 'number', unit: 'l' };

/** One of each widget, as the page keeps them: `cell` is the column and the place in it. */
const beside = (frame: (type: string) => string): ThemeElement[] => {
	const at = (side: string, n: number, type: string, more = {}) => ({ cell: [side, n], frame: frame(type), touch: '', ...more });
	const outside = recorded('urn:eria:demo:meteo', { temperature: 14, humidity: 71, windAngle: 315, windStrength: 3.4 });
	return [
		{ ...el('clock', 'Horloge', 'hex-clock', { now: fixed }, at('left', 0, 'clock')), type: 'app' },
		el('outside', 'Extérieur', 'hex-reading', { thing: outside, property: 'temperature', schema: degrees }, at('left', 1, 'reading'), {
			second: { thing: outside, property: 'humidity', schema: { type: 'number', unit: '%' }, label: 'Humidité' }
		}),
		el('wind', 'Météo', 'hex-wind', { thing: outside, schemas: { windStrength: { unit: 'm/s' }, windAngle: { unit: '°' } } }, at('left', 2, 'wind')),
		el('garden', 'Jardin', 'hex-side-camera', { thing: mockThing('urn:eria:demo:camera', { latest: picture(210) }) }, at('left', 3, 'camera')),
		el('salon-t', 'Salon', 'hex-spark', { thing: recorded('urn:eria:demo:salon', { temperature: 21.5 }), property: 'temperature', schema: degrees }, at('right', 0, 'spark')),
		el('power', 'Linky', 'hex-power', { thing: recorded('urn:eria:demo:tic', { papp: 1830 }), property: 'papp', schema: { type: 'integer', unit: 'VA' } }, at('right', 1, 'power', { touch: 'energie' })),
		el('water', 'Eau froide', 'hex-water', { thing: recorded('urn:eria:demo:froide', { liters: 81230 }, 'counter'), property: 'liters', schema: litres }, at('right', 2, 'water'), {
			hot: { thing: recorded('urn:eria:demo:chaude', { liters: 23010 }, 'counter'), property: 'liters', schema: litres, label: 'Index' }
		})
	];
};
const nest = (): ThemeElement[] => [
	el('salon', 'Salon', 'hex-light', { thing: mockThing('urn:a', { on: true }, { toggle }) }, { cell: [1, 0] }),
	el('cuisine', 'Cuisine', 'hex-light', { thing: mockThing('urn:b', { on: false }, { toggle }) }, { cell: [1, -1] }),
	el('volets', 'Volets', 'hex-shutter', { thing: mockThing('urn:d', { open: false }, {}) }, { cell: [-1, 0] }),
	el('bureau', 'Bureau', 'hex-light', { thing: mockThing('urn:e', { on: false }, { toggle }) }, { cell: [-2, 2] })
];
const page = { id: 'rdc', title: 'Rez-de-chaussée' };
const session = { signedIn: true, name: 'Cédric', level: 0 };
const frames = { sans: () => '', melange: (type: string) => (['camera', 'spark', 'water'].includes(type) ? 'on' : ''), avec: () => 'on' };
type Args = { cadre: keyof typeof frames };

/** The nest and its columns; chips under it on a phone or in portrait. */
export const AvecLeNid: StoryObj<Args> = {
	parameters: { layout: 'fullscreen' },
	args: { cadre: 'sans' },
	argTypes: { cadre: { control: 'inline-radio', options: Object.keys(frames) } },
	render: (a) =>
		html`<hex-nest data-hex-aspect="nuit" .page=${page} .pages=${[page, { id: 'energie', title: 'Énergie' }]} .elements=${[...nest(), ...beside(frames[a.cadre])]} .session=${session}></hex-nest>`
};

/** The page editor: the story keeps the places as the app would, and « Ajouter » adds a clock. */
export const AvecLeNidModification: StoryObj<Args> = {
	...AvecLeNid,
	render: (a) => {
		type Nest = HTMLElement & { elements: ThemeElement[] };
		const move = (e: Event) => {
			const { element, cell } = (e as CustomEvent<{ element: string; cell: unknown }>).detail;
			const at = e.currentTarget as Nest;
			at.elements = at.elements.map((x) => (x.id === element ? { ...x, options: { ...x.options, cell } } : x));
		};
		const add = (e: Event) => {
			const { cell, format } = (e as CustomEvent<{ cell: unknown; format?: string }>).detail;
			const at = e.currentTarget as Nest;
			if (format === 'rect') at.elements = [...at.elements, { ...el(crypto.randomUUID(), 'Horloge', 'hex-clock', { now: fixed }, { cell }), type: 'app' }];
		};
		return html`<hex-nest data-hex-aspect="nuit" editing .page=${page} .elements=${[...nest(), ...beside(frames[a.cadre])]} .session=${session} @eria-place=${move} @eria-add=${add}></hex-nest>`;
	}
};
