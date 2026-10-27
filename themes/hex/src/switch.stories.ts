import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CATEGORIES, type HexCategory } from './index';
import { failing, mockThing, toggle } from './mock-thing';

interface Args {
	label: string;
	category: HexCategory;
	icon: string;
	on: boolean;
	viewonly: boolean;
	online: boolean;
	fail: boolean;
	details: boolean;
}

const ICONS = ['light', 'heat', 'air', 'shutter', 'door', 'alarm', 'energy', 'mood', 'home'];

/** Shows the `eria-error` events like a page does (persistent role="alert"). */
const withErrors = (content: unknown) =>
	html`<div
		@eria-error=${(e: CustomEvent<{ label: string; message: string }>) => {
			const out = (e.currentTarget as HTMLElement).querySelector('[role=alert]')!;
			out.textContent = `${e.detail.label} : ${e.detail.message}`;
		}}
		style="display:grid;justify-items:center;gap:1rem"
	>
		${content}
		<p role="alert" style="margin:0;min-block-size:1.5em;color:var(--eria-danger)"></p>
	</div>`;

const meta: Meta<Args> = {
	title: 'Hex/Hexagones/Interrupteur',
	component: 'hex-switch',
	args: { label: 'Plafonnier', category: 'light', icon: 'light', on: false, viewonly: false, online: true, fail: false, details: false },
	argTypes: {
		category: { control: 'select', options: [...CATEGORIES] },
		icon: { control: 'select', options: ICONS }
	},
	render: (a) => {
		const thing = mockThing('urn:eria:demo:switch', { on: a.on }, { toggle: a.fail ? failing('Passerelle KNX injoignable') : toggle }, { delay: 120 });
		return withErrors(html`<hex-switch
			.thing=${thing}
			label=${a.label}
			category=${a.category}
			icon=${a.icon}
			?viewonly=${a.viewonly}
			.online=${a.online}
			?details=${a.details}
		></hex-switch>`);
	}
};
export default meta;
type Story = StoryObj<Args>;

export const Eteint: Story = {};

export const Allume: Story = { args: { on: true } };

/** Activation toggles the state, through the `toggle` action. */
export const Basculer: Story = {
	play: async ({ canvasElement }) => {
		const el = canvasElement.querySelector('hex-switch')!;
		await el.updateComplete;
		const button = el.shadowRoot!.querySelector('button')!;
		await expect(button).toHaveAttribute('role', 'switch');
		await expect(button).toHaveAttribute('aria-checked', 'false');
		await userEvent.click(button);
		await waitFor(() => expect(button).toHaveAttribute('aria-checked', 'true'));
	}
};

/** Guest profile: disabled, not dimmed, padlock. */
export const LectureSeule: Story = { args: { viewonly: true, on: true, label: 'Chaudière', category: 'heat', icon: 'heat' } };

export const HorsLigne: Story = { args: { online: false } };

/** The failure becomes an `eria-error` event; the page shows it. */
export const EchecCommande: Story = {
	args: { fail: true },
	play: async ({ canvasElement }) => {
		const el = canvasElement.querySelector('hex-switch')!;
		await el.updateComplete;
		await userEvent.click(el.shadowRoot!.querySelector('button')!);
		await waitFor(() => expect(canvasElement.querySelector('[role=alert]')).toHaveTextContent('injoignable'));
	}
};

/** Names are never truncated: they wrap. */
export const NomLong: Story = { args: { label: 'Applique du couloir de l’étage', on: true } };

const sample: Record<HexCategory, [string, string]> = {
	light: ['Plafonnier', 'light'],
	heat: ['Chaudière', 'heat'],
	air: ['VMC', 'air'],
	open: ['Volets', 'shutter'],
	secu: ['Alarme', 'alarm'],
	energy: ['Prise four', 'energy'],
	mood: ['Ambiance', 'mood']
};

/** Every category, off then on. */
export const Categories: Story = {
	render: () =>
		html`<div style="display:grid;grid-template-columns:repeat(7,auto);gap:.75rem;--eria-hex-size:7rem">
			${[false, true].map((on) =>
				CATEGORIES.map(
					(c) =>
						html`<hex-switch
							.thing=${mockThing(`urn:eria:demo:${c}`, { on }, { toggle })}
							label=${sample[c][0]}
							category=${c}
							icon=${sample[c][1]}
						></hex-switch>`
				)
			)}
		</div>`
};

/** "Details" button (no long-press): opens the generic full-screen detail. */
export const AvecDetails: Story = {
	args: { details: true, on: true },
	play: async ({ canvasElement }) => {
		const el = canvasElement.querySelector('hex-switch')!;
		await el.updateComplete;
		const handle = el.shadowRoot!.querySelector<HTMLButtonElement>('.handle')!;
		await expect(handle).toHaveAccessibleName(/Plafonnier/);
		await userEvent.click(handle);
		await expect(el.shadowRoot!.querySelector('dialog')).toHaveAttribute('open');
	}
};
