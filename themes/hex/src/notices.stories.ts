import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type Notice, type ThemeElement } from '/_sdk/eria-widgets.js';
import { expect, userEvent, waitFor } from 'storybook/test';
import './index';
import { mockThing, toggle } from './mock-thing';

/**
 * Notifications (mockup « barre de notifications »): the app gives the
 * notices; the bar shows one at a time, the panel lists them all. Closing the
 * panel fires `eria-notices-read {ids}`; the story marks them read as the app would.
 */
const meta: Meta = { title: 'Hex/Composants/Notifications' };
export default meta;

const min = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const sample = (): Notice[] => [
	{ id: 'n1', source: 'house', severity: 'alert', title: 'Porte du garage ouverte', body: 'Ouverte depuis 20 minutes.', at: min(3), read: false, audience: 'profile', thing: 'urn:garage' },
	{ id: 'n2', source: 'admin', severity: 'info', title: 'Coupure d’eau jeudi', body: 'De 9 h à 12 h, travaux dans la rue.', at: min(90), read: false, audience: 'all' },
	{ id: 'n3', source: 'system', severity: 'warning', title: 'Capteur de la cave hors ligne', body: 'Plus de nouvelles depuis 2 heures.', at: min(130), read: true, audience: 'profile' },
	{ id: 'n4', source: 'house', severity: 'info', title: 'Filtre de la VMC', body: 'À remplacer dans 12 jours.', at: min(60 * 26), read: true, audience: 'profile' }
];

/** Plays the app: a read event marks the notices read and gives the list back. */
const bar = (notices: Notice[]) =>
	html`<div
		style="inline-size:min(40rem,90vw)"
		@eria-notices-read=${(e: CustomEvent<{ ids: string[] }>) => {
			const el = (e.currentTarget as HTMLElement).querySelector('hex-notices')!;
			el.notices = el.notices.map((n) => (e.detail.ids.includes(n.id) ? { ...n, read: true } : n));
		}}
	>
		<hex-notices .notices=${notices}></hex-notices>
	</div>`;

/** Unread first; a new one every 6 s when motion is "Toutes" (held while hovered or focused). */
export const Barre: StoryObj = { render: () => bar(sample()) };

export const ToutLu: StoryObj = { render: () => bar(sample().map((n) => ({ ...n, read: true }))) };

export const Vide: StoryObj = { render: () => bar([]) };

/** The panel: open it, then close it — the unread ones become read. */
export const Panneau: StoryObj = {
	render: () => bar(sample()),
	play: async ({ canvasElement }) => {
		const el = canvasElement.querySelector('hex-notices')!;
		await el.updateComplete;
		const button = el.shadowRoot!.querySelector<HTMLButtonElement>('.bar')!;
		await expect(button).toHaveAccessibleName(/^Notifications, 2/);
		await userEvent.click(button);
		await expect(el.shadowRoot!.querySelector('dialog')).toHaveAttribute('open');
	}
};

/** A new alert arrives: it comes first in the bar and is announced once (polite status). */
export const NouvelleAlerte: StoryObj = {
	render: () => html`${bar(sample().map((n) => ({ ...n, read: true })))}
		<button
			style="margin-block-start:1rem"
			@click=${(e: Event) => {
				const el = (e.currentTarget as HTMLElement).parentElement!.querySelector('hex-notices')!;
				el.notices = [
					{ id: `a${Date.now()}`, source: 'house', severity: 'alert', title: 'Fumée détectée au salon', body: 'Détecteur du salon.', at: new Date().toISOString(), read: false, audience: 'all' },
					...el.notices
				];
			}}
		>
			Simuler une alerte
		</button>`,
	play: async ({ canvasElement }) => {
		const el = canvasElement.querySelector('hex-notices')!;
		await el.updateComplete;
		await userEvent.click(canvasElement.querySelector('button:not([class])')!);
		await waitFor(() => expect(el.shadowRoot!.querySelector('[role=status]')).toHaveTextContent(/Fumée/));
	}
};

const el = (id: string, name: string, tag: string, props: Record<string, unknown>, options: Record<string, unknown> = {}): ThemeElement => ({
	id,
	type: 'service',
	name,
	status: 'ok',
	options: { cell: null, category: '', icon: '', page: '', ...options },
	spec: { tag, props: { label: name, online: true, ...props, options: { category: '', icon: '', ...options } } }
});

/** In the nest: the bar under it, the nest kept clear of it. */
export const DansLeNid: StoryObj = {
	parameters: { layout: 'fullscreen' },
	render: () => html`<hex-nest
		data-hex-aspect="nuit"
		.page=${{ id: 'rdc', title: 'Rez-de-chaussée' }}
		.elements=${[
			el('salon', 'Salon', 'hex-light', { thing: mockThing('urn:a', { on: true }, { toggle }) }, { cell: [1, 0] }),
			el('cuisine', 'Cuisine', 'hex-light', { thing: mockThing('urn:b', { on: false }, { toggle }) }, { cell: [1, -1] }),
			el('volets', 'Volets', 'hex-shutter', { thing: mockThing('urn:d', { open: false }, {}) }, { cell: [-1, 0] })
		]}
		.session=${{ signedIn: true, name: 'Cédric', level: 0 }}
		.notices=${sample()}
		@eria-notices-read=${(e: CustomEvent<{ ids: string[] }>) => {
			const nest = e.currentTarget as HTMLElement & { notices: Notice[] };
			nest.notices = nest.notices.map((n) => (e.detail.ids.includes(n.id) ? { ...n, read: true } : n));
		}}
	></hex-nest>`
};
