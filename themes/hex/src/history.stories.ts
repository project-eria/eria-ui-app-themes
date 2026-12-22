import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type HistorySeries } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing } from './mock-thing';

/** A Thing whose properties service-history records: a counter (Wh index) and gauges. */
function recordedThing(id: string, values: Record<string, unknown>, kinds: Record<string, NonNullable<HistorySeries['kind']>>, scale: Record<string, number> = {}) {
	const thing = mockThing(id, values);
	thing.recorded = async () => Object.keys(kinds);
	thing.history = async (properties, from, to = Math.floor(Date.now() / 1000), maxPoints = 500) =>
		properties.map((property): HistorySeries => {
			// Like service-history: from a day up, whole days.
			const width = Math.max(1, Math.ceil((to - from) / maxPoints));
			const step = width >= 86400 ? Math.round(width / 86400) * 86400 : width;
			const points: number[][] = [];
			for (let t = from, i = 0; t < to; t += step, i++) {
				const wave = Math.sin((t / 86400) * 2 * Math.PI - 2);
				if (kinds[property] === 'counter') points.push([t, 117_000_000 + i * 400 * (step / 3600), 400 * (step / 3600) * (1 + 0.3 * wave)]);
				// A wind around the north, that turns with the hours.
				else if (kinds[property] === 'angle') points.push([t, (360 + 50 * wave + 25 * Math.sin(i * 2.4)) % 360]);
				else {
					const k = scale[property] ?? 1;
					const avg = (5 + 2.5 * wave) * k;
					points.push([t, avg - 0.4 * k, avg + 0.4 * k, avg]);
				}
			}
			return { property, kind: kinds[property], columns: [], points };
		});
	return thing;
}

const meta: Meta = { title: 'Hex/Détails/Historique' };
export default meta;

/** A reading (temperature): the value opens its detail, with the chart of the last days. */
export const Temperature: StoryObj = {
	render: () =>
		html`<hex-value
			label="Température extérieure"
			property="temperature"
			category="air"
			icon="air"
			.schema=${{ type: 'number', unit: '°C', readOnly: true }}
			.thing=${recordedThing('urn:eria:story:meteo', { temperature: 5.6 }, { temperature: 'gauge' })}
		></hex-value>`
};

/** A counter (Linky index in Wh): consumption per day as bars, today dashed. */
export const Consumption: StoryObj = {
	render: () =>
		html`<hex-value
			label="Linky"
			property="indexBase"
			category="energy"
			icon="energy"
			.schema=${{ type: 'number', unit: 'Wh', readOnly: true }}
			.thing=${recordedThing('urn:eria:story:tic', { indexBase: 117_524_000 }, { indexBase: 'counter' })}
		></hex-value>`
};

/** A direction (wind): points on a compass axis, never a line across the north. */
export const Vent: StoryObj = {
	render: () =>
		html`<hex-value
			label="Direction du vent"
			property="windAngle"
			category="air"
			icon="air"
			.schema=${{ type: 'integer', unit: '°', readOnly: true }}
			.thing=${recordedThing('urn:eria:story:vent', { windAngle: 350 }, { windAngle: 'angle' })}
		></hex-value>`
};

/** A side reading (mockup « Bord de page »): with a recorded value it opens its detail, on « 24 h ». */
export const Lecture: StoryObj = {
	render: () =>
		html`<hex-reading
			label="Intérieur"
			property="temperature"
			sub-property="humidity"
			sub="Humidité {value} %"
			shape="column"
			.schemas=${{ temperature: { type: 'number', unit: '°C' }, humidity: { type: 'number', unit: '%', title: 'Humidité' } }}
			.thing=${recordedThing('urn:eria:story:inside', { temperature: 21.5, humidity: 48 }, { temperature: 'gauge', humidity: 'gauge' }, { temperature: 4.2, humidity: 9 })}
		></hex-reading>`
};

/** The house's power: its detail offers the power (VA) and the meter's index as « Énergie ». */
export const Puissance: StoryObj = {
	render: () =>
		html`<hex-power
			property="papp"
			energy="indexBase"
			shape="column"
			.history=${[420, 610, 380, 520, 760, 1100, 930, 640, 470, 560, 850, 960]}
			.schemas=${{ papp: { type: 'number', unit: 'VA' } }}
			.thing=${recordedThing('urn:eria:story:tic', { papp: 960, indexBase: 117_524_000 }, { papp: 'gauge', indexBase: 'counter' }, { papp: 140 })}
		></hex-power>`
};
