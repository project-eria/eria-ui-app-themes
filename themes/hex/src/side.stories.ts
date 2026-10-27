import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type ThemeElement } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, toggle } from './mock-thing';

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
		html`<hex-reading .thing=${outdoor()} property="temperature" sub-property="sky" label="Extérieur" icon="weather" digits="0" shape="column"></hex-reading>`
};
export const Interieur: StoryObj = {
	render: () =>
		html`<hex-reading .thing=${indoor()} property="temperature" sub-property="humidity" sub="Humidité {value} %" label="Intérieur" align="end" shape="column"></hex-reading>`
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
		<hex-reading .thing=${indoor()} property="temperature" label="Intérieur" shape="chip"></hex-reading>
		<hex-reading .thing=${outdoor()} property="temperature" label="Extérieur" digits="0" shape="chip"></hex-reading>
		<hex-power .thing=${meter()} .history=${history} shape="chip"></hex-power>
	</div>`
};

const el = (id: string, name: string, tag: string, props: Record<string, unknown>, options: Record<string, unknown> = {}): ThemeElement => ({
	id,
	type: 'service',
	name,
	status: 'ok',
	options: { cell: null, category: '', icon: '', page: '', ...options },
	spec: { tag, props: { label: name, online: true, ...props, options: { category: '', icon: '', ...options } } }
});

/**
 * Preview of the whole screen: the columns beside the nest (they never overlap
 * it), chips under it below 52rem. Placing the side indicators from the page
 * configuration is the nest's next step.
 */
export const AvecLeNid: StoryObj = {
	parameters: { layout: 'fullscreen' },
	render: () => html`<style>
			/* The page gives each part its own room: left column, nest, right column. */
			.screen {
				display: grid;
				grid-template-columns: auto minmax(0, 1fr) auto;
				align-items: center;
				min-block-size: 100svh;
				background: var(--eria-bg);
			}
			.side {
				display: grid;
				gap: 1.75rem;
				padding-inline: clamp(1rem, 3vw, 3rem);
			}
			.side.r {
				justify-items: end;
			}
			/* Phone and narrow tablet: the nest takes the width, the indicators become chips under it. */
			@media (max-width: 52rem) {
				.screen {
					display: flex;
					flex-wrap: wrap;
					justify-content: center;
					align-content: center;
					gap: 0.5rem;
					padding-block-end: 1.5rem;
				}
				.screen hex-nest {
					order: -1;
					flex: 1 0 100%;
					min-block-size: 75svh;
				}
				.side {
					display: contents;
				}
			}
		</style>
		<div class="screen">
			<div class="side l">
				<hex-clock .now=${fixed}></hex-clock>
				<hex-reading .thing=${outdoor()} property="temperature" sub-property="sky" label="Extérieur" icon="weather" digits="0"></hex-reading>
			</div>
			<hex-nest
				data-hex-aspect="nuit"
				.page=${{ id: 'rdc', title: 'Rez-de-chaussée' }}
				.elements=${[
					el('salon', 'Salon', 'hex-light', { thing: mockThing('urn:a', { on: true }, { toggle }) }, { cell: [1, 0] }),
					el('cuisine', 'Cuisine', 'hex-light', { thing: mockThing('urn:b', { on: false }, { toggle }) }, { cell: [1, -1] }),
					el('volets', 'Volets', 'hex-shutter', { thing: mockThing('urn:d', { open: false }, {}) }, { cell: [-1, 0] })
				]}
				.session=${{ signedIn: true, name: 'Cédric', level: 0 }}
			></hex-nest>
			<div class="side r">
				<hex-reading .thing=${indoor()} property="temperature" sub-property="humidity" sub="Humidité {value} %" label="Intérieur" align="end"></hex-reading>
				<hex-power .thing=${meter()} .history=${history} align="end"></hex-power>
			</div>
		</div>`
};
