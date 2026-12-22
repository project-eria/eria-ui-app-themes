import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import type { ThemeElement } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, picture, type MockThing } from './mock-thing';

/** A camera Thing whose images change every second, like gateway-reolink while observed. */
function camera(name: string, hue: number): MockThing {
	const thing = mockThing(`urn:cam:${name}`, { latest: picture(hue, 640, name), latestMain: picture(hue, 1920, `${name} 4K`) });
	setInterval(() => {
		thing.set('latest', picture(hue, 640, name));
		thing.set('latestMain', picture(hue, 1920, `${name} 4K`));
	}, 1000);
	return thing;
}

const meta: Meta = {
	title: 'Hex/Hexagones/Caméra',
	component: 'hex-camera',
	parameters: { layout: 'fullscreen' }
};
export default meta;

/** One widget on the Nuit ground, at a nest's cell size. */
const ground = [
	(story: () => unknown) =>
		html`<div data-hex-aspect="nuit" style="padding:2rem;background:var(--eria-bg);--eria-hex-size:10rem;--eria-hex-gap:0.6rem">${story()}</div>`
];

export const Calme: StoryObj = {
	decorators: ground,
	render: () => html`<hex-camera .thing=${camera('Entrée', 220)} label="Entrée"></hex-camera>`
};

export const Detection: StoryObj = {
	decorators: ground,
	render: () => {
		const thing = camera('Entrée', 220);
		setTimeout(() => thing.fire('alarm', 'PeopleDetect'), 500);
		return html`<hex-camera .thing=${thing} label="Entrée"></hex-camera>
			<button style="margin-top:1rem" @click=${() => thing.fire('alarm', 'VehicleDetect')}>Simuler une détection (véhicule)</button>`;
	}
};

export const HorsLigne: StoryObj = {
	decorators: ground,
	render: () => html`<hex-camera .thing=${camera('Sud', 40)} label="Sud" .online=${false}></hex-camera>`
};

export const AccesRefuse: StoryObj = {
	name: 'Accès refusé',
	decorators: ground,
	render: () => html`<hex-camera .thing=${camera('Caméra entrée', 220)} label="Caméra entrée" .can=${{ read: [], write: [], invoke: [] }}></hex-camera>`
};

export const EnAttente: StoryObj = {
	name: 'En attente d’image',
	decorators: ground,
	render: () => html`<hex-camera .thing=${mockThing('urn:cam:x', {})} label="Caméra entrée"></hex-camera>`
};

export const CaseSimple: StoryObj = {
	decorators: ground,
	name: 'Case simple (page Pièce)',
	render: () => html`<hex-camera .thing=${camera('Salle à manger', 320)} label="Salle à manger" single></hex-camera>`
};

const cams: [string, number][] = [
	['Entrée', 220],
	['Jardin', 140],
	['Sud', 40],
	['Portail', 250],
	['Salle à manger', 320]
];
const elements = (): ThemeElement[] =>
	cams.map(([name, hue], i) => ({
		id: `c${i}`,
		type: 'service',
		name,
		status: 'ok',
		options: {},
		spec: { tag: 'hex-camera', props: { thing: camera(name, hue), label: name, online: true, schemas: {} } }
	}));

export const Mosaique: StoryObj = {
	name: 'Mosaïque (page)',
	render: () => {
		const els = elements();
		setTimeout(() => (els[3].spec!.props.thing as MockThing).fire('alarm', 'PeopleDetect'), 1500);
		return html`<hex-cameras data-hex-aspect="nuit" .page=${{ id: 'cams', title: 'Caméras' }} .elements=${els}
			.session=${{ signedIn: true, name: 'Cédric', level: 0 }}></hex-cameras>`;
	}
};

export const DansLeNid: StoryObj = {
	name: 'Dans le nid',
	render: () => {
		const els: ThemeElement[] = [
			...elements().slice(0, 1).map((e) => ({ ...e, options: { cell: [1, 0] } })),
			{ id: 'l', type: 'app', name: 'navigation', status: 'ok', options: { page: 'x', cell: [-1, 0] }, spec: { tag: 'hex-nav', props: { label: 'Pièces', options: { page: 'x' } } } }
		];
		return html`<hex-nest data-hex-aspect="nuit" .page=${{ id: 'rdc', title: 'Accueil' }} .elements=${els}
			.session=${{ signedIn: true, name: 'Cédric', level: 0 }}></hex-nest>`;
	}
};
