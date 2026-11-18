import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type Addable, type AddableDevice, type ThemeElement } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, toggle } from './mock-thing';
import type { HexAdd } from './add';

/**
 * Hex's « Ajouter » panel (PLAN lot 23, Hex variant), as the nest opens it on a
 * free cell in edit mode, fed with the app's `addable`. Choose a card: its
 * functions unfold under its row, with the hexagon it would give.
 */
const meta: Meta = { title: 'Hex/Pages/Ajouter', parameters: { layout: 'fullscreen' } };
export default meta;

const element = (id: string, name: string, tag: string, props: Record<string, unknown>): ThemeElement => ({
	id,
	type: 'service',
	name,
	status: 'ok',
	options: {},
	spec: { tag, props: { label: name, online: true, options: { category: '', icon: '' }, ...props } }
});

const light = (id: string, name: string, on: boolean, state: string, onPage = false): AddableDevice => {
	const thing = mockThing(`urn:${id}`, { on, brightness: 60 }, { toggle });
	return {
		id,
		name,
		family: 'light',
		kind: 'Lumière à variateur',
		online: true,
		onPage,
		state,
		active: on,
		functions: [
			{ id: 'whole', name: 'L’appareil entier', hint: 'Le widget complet de l’appareil', element: element(id, name, 'hex-light', { thing }) },
			{ id: 'p:on', name: 'Allumée ou éteinte', hint: 'Un interrupteur', element: element(`${id}-on`, `${name} – Allumée`, 'hex-switch', { thing }) },
			{ id: 'a:toggle', name: 'Allumer / éteindre', hint: 'Un bouton', element: element(`${id}-t`, name, 'hex-light', { thing }) }
		]
	};
};

const shutter = (id: string, name: string, state: string, online = true): AddableDevice => ({
	id,
	name,
	family: 'open',
	kind: 'Volet roulant',
	online,
	onPage: false,
	state,
	active: online && state !== '',
	functions: [{ id: 'whole', name: 'L’appareil entier', hint: 'Le widget complet de l’appareil', element: element(id, name, 'hex-shutter', { thing: mockThing(`urn:${id}`, { open: true }, {}), online }) }]
});

const devices: AddableDevice[] = [
	light('cuisine', 'Cuisine', false, 'Éteinte'),
	light('salon', 'Salon', true, 'Allumée à 60 %', true),
	light('entree', 'Entrée', false, 'Éteinte'),
	light('bureau', 'Bureau', true, 'Allumée'),
	light('chambre', 'Chambre 1', false, 'Éteinte'),
	shutter('volet-sud', 'Volet sud', 'Ouvert à 40 %'),
	shutter('garage', 'Garage', '', false),
	{
		id: 'pages',
		name: 'Liens vers les pages',
		family: 'pages',
		kind: 'Navigation',
		online: true,
		onPage: false,
		state: '',
		active: false,
		functions: [
			{ id: 'group', name: 'Groupe de liens', hint: 'Plusieurs pages sous un nom', element: { ...element('g', 'Pièces', 'hex-nav-group', { links: [] }), type: 'app' } },
			{ id: 'page:etage', name: 'Lien vers « Étage »', hint: '', element: { ...element('n', 'Étage', 'hex-nav', {}), type: 'app' } }
		]
	}
];

const addable: Addable = {
	devices,
	families: [
		{ id: 'light', name: 'Lumières', count: 5 },
		{ id: 'open', name: 'Volets et portes', count: 2 },
		{ id: 'pages', name: 'Pages', count: 1 }
	],
	hidden: 2
};

export const Panneau: StoryObj = {
	render: () =>
		html`<div data-hex-aspect="nuit" style="min-block-size:100svh;background:var(--eria-bg)">
			<hex-add .addable=${addable} .pageTitle=${'Rez-de-chaussée'}></hex-add>
			<button style="margin:2rem" @click=${(e: Event) => ((e.currentTarget as HTMLElement).previousElementSibling as HexAdd).show([2, -1])}>Ouvrir</button>
		</div>`,
	play: async ({ canvasElement }) => {
		const panel = canvasElement.querySelector<HexAdd>('hex-add')!;
		await panel.show([2, -1]);
	}
};

export const DansLeNid: StoryObj = {
	render: () =>
		html`<hex-nest
			data-hex-aspect="nuit"
			editing
			.page=${{ id: 'rdc', title: 'Rez-de-chaussée' }}
			.elements=${[]}
			.session=${{ signedIn: true, name: 'Cédric', level: 0 }}
			.addable=${addable}
			@eria-add=${(e: CustomEvent) => console.log('eria-add', e.detail)}
		></hex-nest>`
};
