import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type HistorySeries } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing } from './mock-thing';

/** A Thing whose properties service-history records: a counter (Wh index) and gauges. */
function recordedThing(id: string, values: Record<string, unknown>, kinds: Record<string, 'gauge' | 'counter'>) {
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
				else {
					const avg = 5 + 2.5 * wave;
					points.push([t, avg - 0.4, avg + 0.4, avg]);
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
