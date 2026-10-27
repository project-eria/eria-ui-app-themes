import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import { openDetail } from './detail-play';
import './index';
import { mockThing, toggle, type MockAction } from './mock-thing';

interface Args {
	label: string;
	on: boolean;
	brightness: number;
	dimmable: boolean;
	rooms: boolean;
	viewonly: boolean;
}

const fade: MockAction = (_v, input) => ({ brightness: input, on: true });

const meta: Meta<Args> = {
	title: 'Hex/Hexagones/Lumière',
	component: 'hex-light',
	args: { label: 'Lumières', on: true, brightness: 60, dimmable: true, rooms: true, viewonly: false },
	render: (a) => {
		const thing = mockThing('urn:eria:demo:lights', { on: a.on, brightness: a.brightness }, { toggle, fade }, { delay: 120 });
		const members = a.rooms
			? [
					['Séjour', true],
					['Entrée', false],
					['Cuisine', true]
				].map(([label, on]) => ({ label: label as string, thing: mockThing(`urn:eria:demo:${label}`, { on }, { toggle }) }))
			: [];
		return html`<hex-light
			.thing=${thing}
			.members=${members}
			label=${a.label}
			details
			?dimmable=${a.dimmable}
			?viewonly=${a.viewonly}
		></hex-light>`;
	}
};
export default meta;
type Story = StoryObj<Args>;

export const Tuile: Story = {};
/** Full-screen detail: brightness, rooms, Turn on / Turn off. */
export const Detail: Story = { play: ({ canvasElement }) => openDetail(canvasElement, 'hex-light') };
export const DetailEteinte: Story = { args: { on: false }, play: ({ canvasElement }) => openDetail(canvasElement, 'hex-light') };
export const DetailSansVariateur: Story = {
	args: { dimmable: false, rooms: false, label: 'Applique' },
	play: ({ canvasElement }) => openDetail(canvasElement, 'hex-light')
};
