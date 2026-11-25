import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, toggle } from './mock-thing';

/**
 * « Signaler » (DESIGN.md, dark cockpit): the aspect of each state, set by the element's
 * options (`signal<State>`, `reason`, `threshold`), as the app gives them. Toggle a cell to
 * see the other state's aspect.
 */
const meta: Meta = { title: 'Hex/Hexagones/Signaler', parameters: { layout: 'padded' } };
export default meta;

const celsius = { type: 'number', unit: '°C' } as const;

export const Aspects: StoryObj = {
	render: () => html`<div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-start">
		<hex-light .thing=${mockThing('urn:s1', { on: true }, { toggle })} label="Plafonnier"></hex-light>
		<hex-light .thing=${mockThing('urn:s2', { on: true }, { toggle })} label="Veilleuse" .options=${{ signalOn: 'neutral' }}></hex-light>
		<hex-switch .thing=${mockThing('urn:s3', { on: true }, { toggle })} label="Chaudière" icon="heat" .options=${{ signalOn: 'blue' }}></hex-switch>
		<hex-switch
			.thing=${mockThing('urn:s4', { on: false }, { toggle })}
			label="Alarme"
			icon="alarm"
			.options=${{ signalOff: 'attention', reason: 'Alarme coupée' }}
		></hex-switch>
		<hex-shutter
			.thing=${mockThing('urn:s5', { open: true }, {})}
			label="Fenêtre de toit"
			.options=${{ signalOpen: 'attention', signalMid: 'attention', reason: 'Fenêtre ouverte' }}
		></hex-shutter>
		<hex-value
			.thing=${mockThing('urn:s6', { temperature: -9 })}
			property="temperature"
			.schema=${celsius}
			label="Congélateur"
			icon="snowflake"
			.options=${{ threshold: '-12', signalAbove: 'attention', reason: 'Trop chaud' }}
		></hex-value>
		<hex-switch
			viewonly
			.thing=${mockThing('urn:s7', { on: true }, { toggle })}
			label="Arrosage"
			icon="air"
			.options=${{ signalOn: 'attention', reason: 'Arrosage en cours' }}
		></hex-switch>
	</div>`
};
