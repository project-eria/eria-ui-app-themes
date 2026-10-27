import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import './index';

interface Args {
	label: string;
	icon: string;
	href: string;
	current: boolean;
}

const meta: Meta<Args> = {
	title: 'Hex/Hexagones/Navigation',
	component: 'hex-nav',
	args: { label: 'Étage', icon: 'arrow', href: '#etage', current: false },
	argTypes: { icon: { control: 'select', options: ['arrow', 'home', 'light', 'heat', 'shutter', 'plus'] } },
	render: (a) => html`<hex-nav label=${a.label} icon=${a.icon} href=${a.href} ?current=${a.current}></hex-nav>`
};
export default meta;
type Story = StoryObj<Args>;

export const Lien: Story = {};
export const PageCourante: Story = { args: { label: 'Accueil', icon: 'home', current: true } };
export const NomLong: Story = { args: { label: 'Chambres et salle de bains' } };

/** Entrance screen: mostly navigation. */
export const Entree: Story = {
	render: () =>
		html`<div style="display:flex;gap:.75rem;--eria-hex-size:7.5rem">
			${['Rez-de-chaussée', 'Étage', 'Extérieur', 'Plus'].map(
				(l, i) => html`<hex-nav label=${l} href="#" icon=${i === 3 ? 'plus' : 'arrow'}></hex-nav>`
			)}
		</div>`
};
