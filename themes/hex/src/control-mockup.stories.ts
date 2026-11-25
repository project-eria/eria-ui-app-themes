// MOCKUP ONLY: the « control hexagon » board (2026-11-25), to discuss before any widget changes.
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import './index';
import './control-mockup';
import type { ControlKind, ControlMode, ControlState, RadialOption, Unavailable } from './control-mockup';

interface Args {
	kind: ControlKind;
	state: ControlState;
	label: string;
	icon: string;
	target: number;
	real: number;
	mode: ControlMode;
	until: string;
	reason: Unavailable;
	color: string;
	signal: 'actif' | 'neutre';
}

const COLORS = ['yellow', 'white', 'blue', 'violet', 'green', 'cyan'];
const KINDS: Record<ControlKind, { label: string; icon: string }> = {
	bool: { label: 'Plafonnier', icon: 'light' },
	number: { label: 'Lampadaire', icon: 'light' },
	guarded: { label: 'Portail', icon: 'door' }
};

/** Fixed places: the same option is always at the same neighbour. */
const RADIAL: RadialOption[] = [
	{ at: 'ul', label: 'Minuterie', icon: 'timer-outline' },
	{ at: 'ur', label: '100 %', icon: 'brightness-7' },
	{ at: 'l', label: 'Éteindre', icon: 'power' },
	{ at: 'r', label: 'Auto', icon: 'robot-outline' },
	{ at: 'll', label: 'Détails', icon: 'information-outline' }, // the full-screen detail, always here
	{ at: 'lr', label: '30 %', icon: 'brightness-5' }
];

const hexagon = (a: Args, radial: RadialOption[] = []) =>
	html`<hex-control-mockup
		style="--cat: var(--eria-active-${a.color})"
		signal=${a.signal}
		kind=${a.kind}
		state=${a.state}
		label=${a.label}
		icon=${a.icon}
		unit=${a.kind === 'number' ? '%' : ''}
		.target=${a.target}
		.real=${a.real}
		mode=${a.mode}
		until=${a.until}
		reason=${a.reason}
		.radial=${radial}
	></hex-control-mockup>`;

const stage = (content: unknown) =>
	html`<div style="display:grid;place-items:center;min-block-size:28rem;padding:8rem 6rem;background:var(--eria-hex-backdrop, var(--eria-bg))">${content}</div>`;

const meta: Meta<Args> = {
	title: 'Hex/Maquettes/Hexagone de contrôle',
	args: { kind: 'number', state: 'effective', label: 'Lampadaire', icon: 'light', target: 70, real: 70, mode: '', until: '', reason: 'offline', color: 'yellow', signal: 'actif' },
	argTypes: {
		kind: { control: 'inline-radio', options: ['bool', 'number', 'guarded'] },
		state: { control: 'select', options: ['off', 'sent', 'received', 'transition', 'effective', 'failed', 'refused', 'unavailable'] },
		target: { control: { type: 'range', min: 0, max: 100, step: 5 } },
		real: { control: { type: 'range', min: 0, max: 100, step: 5 } },
		mode: { control: 'inline-radio', options: ['', 'manual', 'auto', 'ai'] },
		reason: { control: 'inline-radio', options: ['rights', 'offline', 'locked'] },
		color: { control: 'select', options: COLORS },
		signal: { control: 'inline-radio', options: ['actif', 'neutre'], name: 'Signaler (état allumé)' }
	},
	render: (a) => stage(hexagon(a))
};
export default meta;
type Story = StoryObj<Args>;

// --- one story per state ---

export const Eteint: Story = { args: { state: 'off', target: 0, real: 0 } };
export const CommandeEnvoyee: Story = { name: 'Commande envoyée', args: { state: 'sent', target: 70, real: 30 } };
export const Recue: Story = { name: 'Reçue', args: { state: 'received', target: 70, real: 30 } };
export const EnTransition: Story = { name: 'En transition', args: { state: 'transition', target: 70, real: 50 } };
export const Effectif: Story = { args: { state: 'effective', target: 70, real: 70 } };
export const EffectifNeutre: Story = { name: 'Effectif · Signaler Neutre', args: { state: 'effective', target: 70, real: 70, signal: 'neutre' } };
export const Echec: Story = { name: 'Échec · sans réponse', args: { state: 'failed', target: 70, real: 30 } };
export const Refuse: Story = { name: 'Échec · refusé', args: { state: 'refused', target: 70, real: 30 } };
export const IndisponibleDroits: Story = { name: 'Indisponible · droits', args: { state: 'unavailable', reason: 'rights' } };
export const IndisponibleHorsLigne: Story = { name: 'Indisponible · hors ligne', args: { state: 'unavailable', reason: 'offline' } };
export const IndisponibleVerrouille: Story = { name: 'Indisponible · verrouillé', args: { state: 'unavailable', reason: 'locked' } };

// --- mode of control ---

export const ModeManuel: Story = { name: 'Mode · Manuel', args: { mode: 'manual' } };
export const ModeAuto: Story = { name: 'Mode · Auto', args: { mode: 'auto' } };
export const ModeIATemporaire: Story = { name: 'Mode · IA jusqu’à 22 h', args: { mode: 'ai', until: '22 h' } };

// --- every state of the three variants, side by side ---

const STATES: [ControlState, string, number, number][] = [
	['off', 'Éteint', 0, 0],
	['sent', 'Envoyée', 70, 30],
	['received', 'Reçue', 70, 30],
	['transition', 'Transition', 70, 50],
	['effective', 'Effectif', 70, 70],
	['failed', 'Sans réponse', 70, 30],
	['refused', 'Refusé', 70, 30],
	['unavailable', 'Indisponible', 0, 0]
];

export const Planche: Story = {
	name: 'Planche · 3 variantes × 8 états',
	render: (a) =>
		html`<div style="display:grid;gap:1.5rem;padding:2rem;background:var(--eria-hex-backdrop, var(--eria-bg));color:var(--eria-ink);font-family:var(--eria-font)">
			${(['bool', 'number', 'guarded'] as ControlKind[]).map(
				(kind) =>
					html`<section>
						<h2 style="margin:0 0 0.75rem;font-size:1rem">${{ bool: 'Booléen (bascule)', number: 'Nombre borné (remplissage)', guarded: 'Action gardée' }[kind]}</h2>
						<div style="display:flex;flex-wrap:wrap;gap:1rem;--eria-hex-size:8rem">
							${STATES.map(([state, title, target, real]) => {
								const t = kind === 'number' ? target : target > 0 ? 100 : 0;
								const r = kind === 'number' ? real : state === 'effective' ? 100 : state === 'transition' ? 60 : 0;
								return html`<figure style="margin:0;display:grid;justify-items:center;gap:0.4rem">
									${hexagon({ ...a, ...KINDS[kind], kind, state, target: t, real: r, mode: state === 'effective' && kind === 'number' ? 'ai' : '', until: '22 h' })}
									<figcaption style="color:var(--eria-muted);font-size:0.85rem">${title}</figcaption>
								</figure>`;
							})}
						</div>
					</section>`
			)}
		</div>`
};

// --- gestures ---

export const MenuRadial: Story = {
	name: 'Geste · appui long (menu radial)',
	parameters: { docs: { description: { story: 'Appui long (ou clic droit, ou touche Menu / Maj+F10) : six options aux places fixes des voisins.' } } },
	render: (a) => stage(hexagon(a, RADIAL))
};

export const ActionGardee: Story = {
	name: 'Geste · action gardée (maintenir pour armer)',
	args: { kind: 'guarded', state: 'off', label: 'Portail', icon: 'door', target: 0, real: 0 },
	render: (a) => stage(hexagon(a))
};

// --- interactive: sent → received → transition → effective, or offline → failed ---

interface Sim {
	offline: boolean;
}

export const Interactif: StoryObj<Args & Sim> = {
	name: 'Interactif · envoyée → reçue → transition → effective',
	args: { kind: 'number', state: 'off', target: 0, real: 0, offline: false, mode: 'manual' },
	argTypes: { offline: { control: 'boolean', name: 'Appareil hors ligne' } },
	render: (a) => {
		let timers: number[] = [];
		const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
		const steps = (el: HTMLElement & Record<string, unknown>, target: number) => {
			timers.forEach(clearTimeout);
			timers = [];
			const from = el.real as number;
			Object.assign(el, { target, state: 'sent' });
			if (a.offline) return later(3000, () => (el.state = 'failed'));
			later(700, () => (el.state = 'received'));
			const n = 8;
			for (let i = 1; i <= n; i++)
				later(700 + 400 * i, () => Object.assign(el, { state: i < n ? 'transition' : 'effective', real: from + ((target - from) * i) / n }));
			if (target === 0) later(700 + 400 * n + 50, () => (el.state = 'off'));
		};
		const on = (e: CustomEvent<{ type: string; value?: number }>) => {
			const el = e.target as HTMLElement & Record<string, unknown>;
			const { type, value } = e.detail;
			if (type === 'drag') Object.assign(el, { target: value });
			else if (type === 'set') steps(el, value!);
			else if (type === 'toggle') steps(el, (el.target as number) > 0 && el.state !== 'off' ? 0 : a.kind === 'number' ? 70 : 100);
			else if (type === 'retry') steps(el, el.target as number);
			else if (type === 'option') {
				const pick = String(value);
				if (pick === 'Auto') Object.assign(el, { mode: 'auto', until: '' });
				else if (pick === 'Éteindre') steps(el, 0);
				else if (pick.endsWith('%')) steps(el, parseInt(pick, 10));
			}
		};
		return html`<div @mockup-control=${on}>
			${stage(hexagon(a, a.kind === 'guarded' ? [] : RADIAL))}
			<p style="margin:1rem;color:var(--eria-muted);font-family:var(--eria-font)">
				Appui : basculer · Glisser vers le haut ou le bas : valeur · Appui long ou clic droit : menu radial ·
				« Appareil hors ligne » dans les contrôles : la commande reste envoyée 3 s puis échoue ; toucher pour réessayer.
			</p>
		</div>`;
	}
};
