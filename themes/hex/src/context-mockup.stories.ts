// MOCKUP ONLY: the « pages chosen by the context » board (2026-11-26), to discuss before any change.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import './index';
import './context-mockup';
import type { Context, Person, Terminal } from './context-mockup';

interface Args {
	context: Context;
	terminal: Terminal;
	present: 'personne' | 'cedric' | 'cedric-voix' | 'cedric-marie';
	open: string;
}

const CEDRIC: Person = { id: 'cedric', name: 'Cédric', trust: 'phone' };
const MARIE: Person = { id: 'marie', name: 'Marie', trust: 'avatar' };
const people = (a: Args): Person[] =>
	a.present === 'cedric'
		? [{ ...CEDRIC, trust: a.terminal === 'phone' ? 'phone' : 'proximity' }]
		: a.present === 'cedric-voix'
			? [{ ...CEDRIC, trust: 'voice' }]
			: a.present === 'cedric-marie'
				? [CEDRIC, MARIE]
				: [];

const meta: Meta<Args> = {
	title: 'Hex/Maquettes/Pages par contexte',
	parameters: { layout: 'fullscreen' },
	args: { context: 'soiree', terminal: 'room', present: 'personne', open: '' },
	argTypes: {
		context: { control: 'select', options: ['matin', 'absence', 'soiree', 'nuit', 'invite', 'incident'] },
		terminal: { control: 'inline-radio', options: ['phone', 'room', 'shared', 'task'] },
		present: { control: 'inline-radio', options: ['personne', 'cedric', 'cedric-voix', 'cedric-marie'] },
		open: { control: 'inline-radio', options: ['', 'cedric', 'marie'] }
	},
	render: (a) =>
		html`<hex-context-mockup context=${a.context} terminal=${a.terminal} .people=${people(a)} open=${a.open}></hex-context-mockup>`
};
export default meta;
type Story = StoryObj<Args>;

// --- the contexts (common page, nobody known) ---
export const Matin: Story = { args: { context: 'matin' } };
export const Absence: Story = { name: 'Absence (téléphone)', args: { context: 'absence', terminal: 'phone' } };
export const AbsenceTerminalFixe: Story = { name: 'Absence (terminal fixe en veille)', args: { context: 'absence', terminal: 'room' } };
export const Soiree: Story = { name: 'Soirée', args: { context: 'soiree' } };
export const Nuit: Story = { args: { context: 'nuit' } };
export const Invite: Story = { name: 'Invité', args: { context: 'invite' } };
export const Incident: Story = { args: { context: 'incident', present: 'cedric' } };

// --- the personal layer, by terminal ---
export const PersoTelephone: Story = { name: 'Perso · téléphone (tout, en clair)', args: { terminal: 'phone', present: 'cedric' } };
export const PersoPiece: Story = { name: 'Perso · terminal de pièce (proximité)', args: { terminal: 'room', present: 'cedric' } };
export const PersoVoix: Story = { name: 'Perso · reconnu à la voix (raccourcis seuls)', args: { terminal: 'room', present: 'cedric-voix' } };
export const PersoCommun: Story = { name: 'Perso · terminal commun (avatars)', args: { terminal: 'shared', present: 'cedric-marie' } };
export const PersoCommunOuvert: Story = { name: 'Perso · terminal commun, volet de Cédric ouvert', args: { terminal: 'shared', present: 'cedric-marie', open: 'cedric' } };
export const PersoTache: Story = { name: 'Perso · terminal de tâche (ses réglages)', args: { context: 'matin', terminal: 'task', present: 'cedric' } };
export const PlusieursPersonnes: Story = { name: 'Discrétion · deux personnes (commun seul)', args: { terminal: 'room', present: 'cedric-marie' } };

// --- interactive: the context changes, someone comes and goes, the screen is touched ---
type Mockup = HTMLElement & { context: Context; people: Person[]; pending: Context | '' };
let touchedUntil = 0;
const mockupNear = (e: Event) => (e.currentTarget as Element).closest('.board')!.querySelector('hex-context-mockup') as Mockup;

/** Rule: never while the screen is touched; at rest (4 s without a touch), with a visible transition. */
function switchTo(el: Mockup, context: Context) {
	if (Date.now() < touchedUntil) {
		el.pending = context;
		setTimeout(() => switchTo(el, context), touchedUntil - Date.now() + 50);
		return;
	}
	el.pending = '';
	el.shadowRoot!.querySelector('.nest')?.animate([{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 600 });
	setTimeout(() => (el.context = context), 300);
}

const button = (label: string, run: (el: Mockup) => void) =>
	html`<button
		style="min-block-size:2.75rem;padding:0 1rem;border-radius:999px;border:1.5px solid currentColor;background:none;color:inherit;font:inherit"
		@click=${(e: Event) => run(mockupNear(e))}
	>
		${label}
	</button>`;

export const Interactif: Story = {
	name: 'Interactif · contexte, présence, toucher',
	render: () =>
		html`<div class="board" style="display:grid;gap:0.75rem;color:var(--eria-ink);font-family:var(--eria-font)">
			<div style="display:flex;flex-wrap:wrap;gap:0.5rem;padding:0.5rem">
				${(['matin', 'soiree', 'nuit', 'absence', 'invite', 'incident'] as Context[]).map((c) => button(c, (el) => switchTo(el, c)))}
				${button('Cédric approche', (el) => (el.people = [{ ...CEDRIC, trust: 'proximity' }]))}
				${button('Marie arrive aussi', (el) => (el.people = [{ ...CEDRIC, trust: 'proximity' }, MARIE]))}
				${button('Personne', (el) => (el.people = []))}
			</div>
			<div @pointerdown=${() => (touchedUntil = Date.now() + 4000)}>
				<hex-context-mockup context="soiree" terminal="room" .people=${[]}></hex-context-mockup>
			</div>
			<p style="margin:0 0.5rem;color:var(--eria-muted)">
				Touchez la page, puis changez de contexte : la bascule attend 4 s de repos. « Cédric approche » ajoute son calque à droite ;
				« Marie arrive aussi » revient à la page commune.
			</p>
		</div>`
};
