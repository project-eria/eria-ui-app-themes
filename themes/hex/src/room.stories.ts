import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type Notice, type ThemeElement } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, toggle } from './mock-thing';

/**
 * Page « Pièce » (layout `piece`): bar on top, the isometric render with the
 * hexagons around it, notifications at the bottom. Switch the Suspension, the
 * Lampadaire or the Volet: the render shows their layer. Demo images:
 * `rooms/salon`. « Modification »: choose an element, then touch the image;
 * the story moves its anchor as the app would (eria-place).
 */
const meta: Meta = { title: 'Hex/Pages/Pièce', parameters: { layout: 'fullscreen' } };
export default meta;

const el = (id: string, name: string, tag: string, props: Record<string, unknown>, options: Record<string, unknown> = {}): ThemeElement => ({
	id,
	type: 'service',
	name,
	status: 'ok',
	options: { cell: null, category: '', icon: '', zone: 'room', layer: '', ...options },
	spec: { tag, props: { label: name, online: true, ...props, options: { category: '', icon: '', ...options } } }
});

const shutterActions = {
	open: () => ({ position: 100, open: true }),
	close: () => ({ position: 0, open: false }),
	setPosition: (_v: unknown, input: unknown) => ({ position: input, open: (input as number) > 0 })
};
const history = [620, 540, 900, 1400, 1250, 980, 760, 1100, 2100, 1650, 1300, 1830];
const min = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const elements = (): ThemeElement[] => [
	el('susp', 'Suspension', 'hex-light', { thing: mockThing('urn:susp', { on: false }, { toggle }) }, { cell: [50, 36.7], layer: 'suspension' }),
	el('temp', 'Température', 'hex-switch', { thing: mockThing('urn:temp', { on: false }, {}), viewonly: true }, { cell: [28.4, 29.2], category: 'air', icon: 'air' }),
	el('rad', 'Radiateur', 'hex-switch', { thing: mockThing('urn:rad', { on: true }, { toggle }) }, { cell: [39.2, 30.8], category: 'heat', icon: 'heat' }),
	el('volet', 'Volet', 'hex-shutter', { thing: mockThing('urn:volet', { position: 100, open: true }, shutterActions), positionable: true }, { cell: [59.7, 21.7], layer: 'volet' }),
	el('lamp', 'Lampadaire', 'hex-light', { thing: mockThing('urn:lamp', { on: true }, { toggle }) }, { cell: [77.1, 37.5], layer: 'lampadaire' }),
	el('horloge', 'Horloge', 'hex-clock', {}, { zone: 'bar' }),
	el('ext', 'Extérieur', 'hex-reading', { thing: mockThing('urn:meteo', { temperature: 12.5 }), property: 'temperature', digits: 1 }, { zone: 'bar' }),
	el('conso', 'Consommation', 'hex-power', { thing: mockThing('urn:compteur', { power: 1830 }), history }, { zone: 'bar' })
];

const notices: Notice[] = [
	{ id: 'n1', source: 'house', severity: 'warning', title: 'Fenêtre de la chambre ouverte', body: 'Depuis 25 minutes, chauffage en marche.', at: min(25), read: false, audience: 'profile' },
	{ id: 'n2', source: 'admin', severity: 'info', title: 'Coupure d’eau jeudi', body: 'De 9 h à 12 h, travaux dans la rue.', at: min(90), read: false, audience: 'all' }
];
const pages = [
	{ id: 'accueil', title: 'Accueil' },
	{ id: 'salon', title: 'Salon' }
];
const session = { signedIn: true, name: 'Cédric', level: 0 };
const page = { id: 'salon', title: 'Salon' };
const options = { room: 'salon', floor: 'Rez-de-chaussée', back: '' };

export const Salon: StoryObj = {
	render: () =>
		html`<hex-room data-hex-aspect="nuit" .page=${page} .elements=${elements()} .options=${options} .pages=${pages} .session=${session} .notices=${notices}></hex-room>`
};

export const Invite: StoryObj = {
	render: () =>
		html`<hex-room
			data-hex-aspect="nuit"
			.page=${page}
			.elements=${elements()}
			.options=${options}
			.pages=${pages}
			.session=${{ signedIn: false, name: '', level: 9 }}
			.notices=${[]}
		></hex-room>`
};

/** Elements without an anchor yet: they fill the shorter side, without a line. */
export const SansEmplacement: StoryObj = {
	render: () =>
		html`<hex-room
			data-hex-aspect="nuit"
			.page=${page}
			.elements=${elements().map((e) => (e.id === 'lamp' || e.id === 'temp' ? { ...e, options: { ...e.options, cell: null } } : e))}
			.options=${options}
			.pages=${pages}
			.session=${session}
			.notices=${notices}
		></hex-room>`
};

export const Modification: StoryObj = {
	render: () => {
		const move = (e: Event) => {
			const { element, cell } = (e as CustomEvent<{ element: string; cell: [number, number] }>).detail;
			const room = e.currentTarget as HTMLElement & { elements: ThemeElement[] };
			room.elements = room.elements.map((x) => (x.id === element ? { ...x, options: { ...x.options, cell } } : x));
		};
		return html`<hex-room
			data-hex-aspect="nuit"
			editing
			.page=${page}
			.elements=${elements()}
			.options=${options}
			.pages=${pages}
			.session=${session}
			@eria-place=${move}
		></hex-room>`;
	}
};
