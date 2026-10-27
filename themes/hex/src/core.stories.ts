import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import { expect, userEvent } from 'storybook/test';
import './index';
import type { HexMode } from './index';

interface Args {
	mode: HexMode;
	user: string;
}

/** Shows the events the page would handle (sign-in, preferences). */
const withEvents = (content: unknown) =>
	html`<div
		@eria-signin=${(e: Event) => ((e.currentTarget as HTMLElement).querySelector('output')!.value = 'eria-signin → écran de connexion')}
		@eria-signout=${(e: Event) => ((e.currentTarget as HTMLElement).querySelector('output')!.value = 'eria-signout → confirmation puis déconnexion')}
		style="display:grid;justify-items:center;gap:1rem;color:var(--eria-muted)"
	>
		${content}
		<output style="min-block-size:1.5em"></output>
	</div>`;

const meta: Meta<Args> = {
	title: 'Hex/Hexagones/Centre',
	component: 'hex-core',
	args: { mode: 'guest', user: 'Cédric' },
	argTypes: { mode: { control: 'inline-radio', options: ['guest', 'user', 'admin'] } },
	render: (a) =>
		withEvents(html`<hex-core style="--eria-hex-size:9.5rem" mode=${a.mode} user=${a.user}></hex-core>`)
};
export default meta;
type Story = StoryObj<Args>;

export const NonConnecte: Story = {
	play: async ({ canvasElement }) => {
		const el = canvasElement.querySelector('hex-core')!;
		await el.updateComplete;
		await userEvent.click(el.shadowRoot!.querySelector('button')!);
		await expect(canvasElement.querySelector('output')).toHaveTextContent('eria-signin');
	}
};
export const Connecte: Story = { args: { mode: 'user' } };

/** Mode change animation (750 ms): each click moves to the next mode. */
export const ChangementDeMode: Story = {
	render: (a) => {
		const modes: HexMode[] = ['guest', 'user'];
		const next = (e: Event) => {
			const core = (e.currentTarget as HTMLElement).parentElement!.querySelector('hex-core')!;
			core.mode = modes[(modes.indexOf(core.mode) + 1) % modes.length];
		};
		return withEvents(html`<hex-core style="--eria-hex-size:9.5rem" user=${a.user}></hex-core>
			<button @click=${next}>Mode suivant</button>`);
	}
};
