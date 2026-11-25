import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import { openDetail } from './detail-play';
import './index';
import { mockThing, travel, type MockAction } from './mock-thing';

interface Args {
	label: string;
	position: number;
	positionable: boolean;
	viewonly: boolean;
}

const actions: Record<string, MockAction> = {
	open: () => ({ position: 100, open: true }),
	close: () => ({ position: 0, open: false }),
	stop: () => ({}),
	setPosition: (_v, input) => ({ position: input, open: (input as number) > 0 })
};

const meta: Meta<Args> = {
	title: 'Hex/Hexagones/Volets',
	component: 'hex-shutter',
	args: { label: 'Volets', position: 40, positionable: true, viewonly: false },
	render: (a) =>
		html`<hex-shutter
			.thing=${mockThing('urn:eria:demo:shutters', { position: a.position, open: a.position > 0 }, actions, { delay: 120 })}
			label=${a.label}
			details
			?positionable=${a.positionable}
			?viewonly=${a.viewonly}
		></hex-shutter>`
};
export default meta;
type Story = StoryObj<Args>;

export const Tuile: Story = {};
/** Full-screen detail: opening, Open / Half way / Stop / Close. */
export const Detail: Story = { play: ({ canvasElement }) => openDetail(canvasElement, 'hex-shutter') };
/** Control hexagon: the shutter travels (≈ 3 s); the outline and the dashed line show the set
 * point until the position gets there. Touch it, or use the detail's slider. */
export const EnMouvement: Story = {
	name: 'En mouvement (consigne)',
	render: (a) =>
		html`<hex-shutter
			.thing=${mockThing(
				'urn:eria:demo:shutters',
				{ position: a.position, open: a.position > 0 },
				{
					open: travel('position', () => 100),
					close: travel('position', () => 0),
					stop: () => ({}),
					setPosition: travel('position', (input) => Number(input))
				},
				{ delay: 600 }
			)}
			label=${a.label}
			details
			positionable
		></hex-shutter>`
};
/** Guarded action (the element asks for a confirmation): hold 1.2 s (orange ring), releasing early
 * sends nothing, then « Envoi dans 5 s · Annuler »; by keyboard, a confirmation then the same delay. */
export const ActionGardee: Story = {
	name: 'Action gardée',
	args: { label: 'Portail', position: 0 },
	render: (a) =>
		html`<hex-shutter
			.thing=${mockThing('urn:eria:demo:gate', { position: a.position, open: a.position > 0 }, actions, { delay: 120 })}
			label=${a.label}
			details
			confirm
		></hex-shutter>`
};
export const DetailSansPosition: Story = {
	args: { positionable: false, position: 0, label: 'Porte-fenêtre' },
	play: ({ canvasElement }) => openDetail(canvasElement, 'hex-shutter')
};
