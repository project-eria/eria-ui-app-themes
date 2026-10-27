import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type ThemeElement } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, toggle } from './mock-thing';
import type { GroupLink } from './nav-group';

/**
 * Group of links (THEMES.md, `navigation-group`): activate it, its pages unfold
 * around it; Escape, a click outside or the center hexagon fold them. A page
 * chosen is reported below (in the app, `eria-navigate` opens it).
 */
interface Args {
	label: string;
	icon: string;
	count: number;
}

const ROOMS = ['Cuisine', 'Chambre 1', 'Chambre 2', 'Salon', 'Salle de bains', 'Bureau', 'Buanderie', 'Garage', 'Cellier', 'Chambre d’amis', 'Entrée', 'Grenier'];
const links = (n: number): GroupLink[] => ROOMS.slice(0, n).map((title) => ({ page: title.toLowerCase().replace(/\W+/g, '-'), title }));

const report = (e: Event) => {
	const out = document.getElementById('chosen');
	if (out) out.textContent = `Page demandée : ${(e as CustomEvent<{ page: string }>).detail.page}`;
};

const meta: Meta<Args> = {
	title: 'Hex/Hexagones/Groupe de liens',
	component: 'hex-nav-group',
	parameters: { layout: 'centered' },
	args: { label: 'Pièces', icon: 'home', count: 4 },
	argTypes: {
		icon: { control: 'select', options: ['home', 'arrow', 'light', 'heat', 'shutter', 'plus'] },
		count: { control: { type: 'range', min: 0, max: 12 } }
	},
	render: (a) =>
		html`<div @eria-navigate=${report} style="display:grid;justify-items:center;gap:1rem">
			<hex-nav-group label=${a.label} icon=${a.icon} .links=${links(a.count)}></hex-nav-group>
			<p id="chosen" role="status" style="margin:0;min-block-size:1.5em"></p>
		</div>`
};
export default meta;
type Story = StoryObj<Args>;

export const Pieces: Story = {};
export const DeuxPages: Story = { args: { count: 2 } };
/** More than six pages: a second ring. */
export const DeuxAnneaux: Story = { args: { count: 10 } };
export const Vide: Story = { args: { count: 0 } };

const el = (id: string, name: string, tag: string, props: Record<string, unknown>, options: Record<string, unknown> = {}): ThemeElement => ({
	id,
	type: 'service',
	name,
	status: 'ok',
	options: { cell: null, category: '', icon: '', page: '', ...options },
	spec: { tag, props: { label: name, online: true, ...props, options: { category: '', icon: '', ...options } } }
});

/** In the nest, near its edge: the flower moves to stay in the window. */
export const DansLeNid: StoryObj = {
	parameters: { layout: 'fullscreen' },
	render: () => {
		const elements: ThemeElement[] = [
			el('salon', 'Salon', 'hex-light', { thing: mockThing('urn:a', { on: true }, { toggle }) }, { cell: [1, 0] }),
			el('volets', 'Volets', 'hex-shutter', { thing: mockThing('urn:d', { open: false }, {}) }, { cell: [-1, 0] }),
			{ ...el('pieces', 'Pièces', 'hex-nav-group', { links: links(5) }, { cell: [0, -1], icon: 'home' }), type: 'app' },
			{ ...el('exterieur', 'Extérieur', 'hex-nav-group', { links: links(8).slice(3) }, { cell: [2, 1], icon: 'arrow' }), type: 'app' },
			{ ...el('etage', 'Étage', 'hex-nav', {}, { page: 'etage', cell: [-1, 1] }), type: 'app' }
		];
		return html`<div @eria-navigate=${report}>
			<hex-nest data-hex-aspect="nuit" .page=${{ id: 'rdc', title: 'Rez-de-chaussée' }} .elements=${elements} .session=${{ signedIn: true, name: 'Cédric', level: 0 }}></hex-nest>
			<p id="chosen" role="status" style="position:fixed;bottom:.5rem;left:.5rem;margin:0;color:var(--eria-ink)"></p>
		</div>`;
	}
};
