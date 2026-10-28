import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import './index';

/** Account (top left of the nest, end of a room's bar) and the logo of the nest's center. */
const meta: Meta = { title: 'Hex/Composants/Compte et logo' };
export default meta;

export const Connecte: StoryObj = {
	render: () => html`<hex-account .session=${{ signedIn: true, name: 'Cédric', level: 0 }}></hex-account>`
};
export const Invite: StoryObj = {
	render: () => html`<hex-account .session=${{ signedIn: false, name: '', level: 9 }}></hex-account>`
};
export const Logo: StoryObj = {
	render: () => html`<hex-logo style="--eria-hex-size:9rem"></hex-logo>`
};
