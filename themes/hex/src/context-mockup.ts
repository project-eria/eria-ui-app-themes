// MOCKUP ONLY (board « Pages choisies par le contexte », 2026-11-26): not exported by the theme,
// never shipped; drawn for Storybook to discuss before any page or server change.
//   One grid (the nest: centre + 2 rings, 19 cells); a context changes what the cells hold,
//   never the grid; a control keeps its cell in every context; the personal layer sits on
//   three fixed cells of the right, only when the terminal knows who is there.
import { LitElement, css, html, nothing, svg, unsafeCSS } from '/_sdk/eria-widgets.js';
import { HEX_CLIP, HEX_PATH, HEX_SHAPE, HEX_VIEWBOX, axialToPixel, type Cell } from './geometry';

export type Context = 'matin' | 'absence' | 'soiree' | 'nuit' | 'invite' | 'incident';
export type Terminal = 'phone' | 'room' | 'shared' | 'task';
export type Trust = 'phone' | 'proximity' | 'avatar' | 'voice';

export interface Person {
	id: string;
	name: string;
	/** How the terminal knows it is them, from the surest to the handiest. */
	trust: Trust;
}

interface Slot {
	icon: string;
	label: string;
	state?: string;
	/** lit: Actif; locked: visible, padlock (guest); alert: red; dim: shown but out of play. */
	look?: 'lit' | 'locked' | 'alert' | 'dim';
}

// --- The cells: every control has its own, whatever the context (rule « positions stables »). ---
const C: Record<string, Cell> = {
	lights: [0, -1],
	shutters: [1, -1],
	heating: [1, 0],
	scene: [0, 1],
	alarm: [-1, 1],
	cameras: [-1, 0],
	weather: [0, -2],
	agenda: [1, -2],
	media: [2, -2],
	intercom: [0, 2],
	energy: [-1, 2],
	vmc: [-2, 2],
	gate: [-2, 1],
	presence: [-2, 0],
	free: [-1, -1]
};
/** The personal layer: three fixed cells on the right (shortcut, place, information). */
const P: Cell[] = [
	[2, -1],
	[2, 0],
	[1, 1]
];
const key = ([q, r]: Cell) => `${q},${r}`;
const ALL: Cell[] = [[0, 0], ...[[0, -1], [1, -1], [1, 0], [0, 1], [-1, 1], [-1, 0]], ...[[0, -2], [1, -2], [2, -2], [2, -1], [2, 0], [1, 1], [0, 2], [-1, 2], [-2, 2], [-2, 1], [-2, 0], [-1, -1]]] as Cell[];

const CONTEXTS: Record<Context, { name: string; why: string; slots: Record<string, Slot> }> = {
	matin: {
		name: 'Matin',
		why: 'heure : 6 h 30 – 9 h',
		slots: {
			lights: { icon: 'lightbulb-group', label: 'Cuisine', state: 'Allumée', look: 'lit' },
			shutters: { icon: 'window-shutter-open', label: 'Volets', state: 'Ouvrir tout' },
			heating: { icon: 'radiator', label: 'Salle de bain', state: '22 °', look: 'lit' },
			weather: { icon: 'weather-partly-cloudy', label: 'Météo', state: '8 ° · averses' },
			agenda: { icon: 'calendar', label: 'Agenda', state: '3 aujourd’hui' }
		}
	},
	absence: {
		name: 'Absence',
		why: 'contexte « Absents » (manager-contexts)',
		slots: {
			alarm: { icon: 'shield-home', label: 'Alarme', state: 'Armée', look: 'lit' },
			cameras: { icon: 'cctv', label: 'Caméras', state: '4 actives' },
			gate: { icon: 'gate', label: 'Portail', state: 'Fermé' },
			presence: { icon: 'home-account', label: 'Simulation', state: 'Présence simulée', look: 'lit' },
			energy: { icon: 'lightning-bolt', label: 'Énergie', state: '0,4 kW' },
			vmc: { icon: 'fan', label: 'VMC', state: 'Réduite' }
		}
	},
	soiree: {
		name: 'Soirée',
		why: 'heure : 19 h – 23 h',
		slots: {
			lights: { icon: 'lamps', label: 'Ambiance', state: 'Douce 40 %', look: 'lit' },
			shutters: { icon: 'window-shutter', label: 'Volets', state: 'Fermés' },
			heating: { icon: 'radiator', label: 'Chauffage', state: '20 °' },
			scene: { icon: 'palette', label: 'Scène', state: 'Cinéma' },
			media: { icon: 'television', label: 'Média', state: 'Salon' },
			intercom: { icon: 'doorbell', label: 'Interphone' }
		}
	},
	nuit: {
		name: 'Nuit',
		why: 'contexte « Nuit »',
		slots: {
			lights: { icon: 'power', label: 'Tout éteindre' },
			heating: { icon: 'weather-night', label: 'Veilleuse', state: 'Couloir' },
			alarm: { icon: 'shield-lock', label: 'Périmètre', state: 'Armé', look: 'lit' }
		}
	},
	invite: {
		name: 'Invité',
		why: 'contexte « Invités »',
		slots: {
			lights: { icon: 'lamps', label: 'Ambiance', state: 'Douce 40 %', look: 'lit' },
			shutters: { icon: 'window-shutter', label: 'Volets', state: 'Fermés' },
			heating: { icon: 'radiator', label: 'Chauffage', state: '20 °' },
			scene: { icon: 'palette', label: 'Scène', state: 'Cinéma' },
			media: { icon: 'television', label: 'Média', state: 'Salon' },
			alarm: { icon: 'shield-home', label: 'Alarme', state: 'Désarmée', look: 'locked' },
			cameras: { icon: 'cctv', label: 'Caméras', look: 'locked' },
			gate: { icon: 'gate', label: 'Portail', state: 'Fermé', look: 'locked' }
		}
	},
	incident: {
		name: 'Incident',
		why: 'alerte du serveur (priorité absolue)',
		slots: {
			lights: { icon: 'volume-off', label: 'Couper la sirène' },
			shutters: { icon: 'cctv', label: 'Voir la caméra', state: 'Salon' },
			heating: { icon: 'phone-alert', label: 'Prévenir', state: 'Voisin, 17' },
			scene: { icon: 'check-circle-outline', label: 'Fausse alerte' }
		}
	}
};

/** The personal layer of a person, as far as this terminal may show it (trust, terminal, discretion). */
function personal(p: Person, terminal: Terminal, shared: boolean): Slot[] {
	const firstName = p.name;
	const shortcut: Slot = { icon: 'star-outline', label: 'Lecture', state: 'Sa scène' };
	const place: Slot = { icon: 'bed-outline', label: 'Sa chambre', state: '19 °' };
	if (terminal === 'task') return [{ icon: 'radiator', label: 'Son réglage', state: '23 ° · 6 h 45' }];
	// Shared screen: counts, never contents (« 2 messages »).
	const info: Slot =
		shared || terminal === 'room'
			? { icon: 'message-text-outline', label: '2 messages', state: terminal === 'room' ? 'Toucher pour lire' : `Pour ${firstName}` }
			: { icon: 'message-text-outline', label: 'Marie : « Je rentre tard »', state: '+ 1 message' };
	if (terminal === 'room' && p.trust === 'voice') return [shortcut]; // voice: the least sure, shortcuts only
	return [shortcut, place, info];
}

export class HexContextMockup extends LitElement {
	static properties = {
		context: {},
		terminal: {},
		people: { attribute: false },
		open: {},
		pending: {},
		touching: { type: Boolean }
	};
	declare context: Context;
	declare terminal: Terminal;
	/** People the terminal knows are there. */
	declare people: Person[];
	/** Shared terminal: the person whose avatar was touched (their layer is open). */
	declare open: string;
	/** A context waiting for the screen to be at rest (rule « jamais pendant qu’on touche »). */
	declare pending: Context | '';
	declare touching: boolean;

	constructor() {
		super();
		this.context = 'soiree';
		this.terminal = 'room';
		this.people = [];
		this.open = '';
		this.pending = '';
		this.touching = false;
	}

	static styles = css`
		:host {
			--cell: var(--eria-hex-size, 7.5rem);
			display: block;
			color: var(--eria-ink, CanvasText);
			font-family: var(--eria-font, inherit);
		}
		.screen {
			position: relative;
			min-block-size: 46rem;
			padding: 1rem;
			background: var(--eria-hex-backdrop, var(--eria-bg, Canvas));
			overflow: hidden;
		}
		.top {
			display: flex;
			flex-wrap: wrap;
			gap: 0.5rem 1rem;
			align-items: center;
			justify-content: space-between;
		}
		.why {
			display: flex;
			gap: 0.5rem;
			align-items: center;
			color: var(--eria-muted, GrayText);
			font-size: 0.9rem;
		}
		.why strong {
			color: var(--eria-ink, CanvasText);
		}
		.chip {
			padding: 0.15rem 0.7rem;
			border: 1px solid var(--eria-hex-edge, GrayText);
			border-radius: 999px;
			font-size: 0.85rem;
		}
		.for {
			font-size: 0.9rem;
			color: var(--eria-ink, CanvasText);
		}
		.banner {
			margin-block: 0.75rem 0;
			padding: 0.6rem 1rem;
			border-radius: 0.75rem;
			background: color-mix(in oklab, var(--eria-danger, #ff9b9b) 22%, var(--eria-surface, Canvas));
			border: 1.5px solid var(--eria-danger, #ff9b9b);
			font-weight: 700;
		}
		.pending {
			margin-block: 0.5rem 0;
			color: var(--eria-muted, GrayText);
			font-size: 0.9rem;
		}
		.nest {
			position: relative;
			block-size: calc(var(--cell) * 5.2);
			margin-block-start: 1rem;
		}
		.cell {
			position: absolute;
			inline-size: var(--cell);
			aspect-ratio: 100 / 115.47;
			translate: -50% -50%;
			container-type: inline-size;
			transition: opacity calc(0.6s * var(--eria-motion-time, 1));
		}
		svg {
			position: absolute;
			inset: 0;
			inline-size: 100%;
			block-size: 100%;
			overflow: visible;
		}
		path {
			fill: var(--eria-hex-surface, Canvas);
			stroke: var(--eria-hex-edge, GrayText);
			stroke-width: 1.5px;
			vector-effect: non-scaling-stroke;
		}
		.empty path {
			fill: none;
			stroke: color-mix(in oklab, var(--eria-hex-edge, GrayText) 35%, transparent);
			stroke-dasharray: 3 5;
		}
		.lit path {
			fill: color-mix(in oklab, var(--eria-ink, CanvasText) 16%, var(--eria-hex-surface, Canvas));
		}
		.alert path {
			fill: color-mix(in oklab, var(--eria-danger, #ff9b9b) 28%, var(--eria-hex-surface, Canvas));
			stroke: var(--eria-danger, #ff9b9b);
			stroke-width: 3px;
		}
		.dim {
			opacity: 0.35;
		}
		.locked path {
			fill: var(--eria-hex-surface-ro, Canvas);
		}
		/* The personal layer: an inner outline and the person's initial, never a colour. */
		.mine path.inner {
			fill: none;
			stroke: var(--eria-ink, CanvasText);
			stroke-width: 1px;
			stroke-dasharray: 2 3;
			transform: scale(0.9);
			transform-origin: 50% 50%;
		}
		.face {
			position: absolute;
			inset: 0;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 0.1rem;
			padding: 0 14%;
			text-align: center;
			clip-path: ${unsafeCSS(HEX_CLIP)};
			clip-path: ${unsafeCSS(HEX_SHAPE)};
		}
		hex-icon {
			font-size: clamp(0.9rem, 14cqi, 1.5rem);
			color: var(--eria-muted, GrayText);
		}
		.lit hex-icon {
			color: var(--eria-ink, CanvasText);
		}
		.alert hex-icon {
			color: var(--eria-danger, #ff9b9b);
		}
		.label {
			font-size: clamp(0.7rem, 11cqi, 1rem);
			font-weight: 600;
			line-height: 1.15;
		}
		.state {
			font-size: clamp(0.6rem, 9cqi, 0.85rem);
			color: var(--eria-muted, GrayText);
		}
		.badge {
			position: absolute;
			inset-block-start: 9%;
			inset-inline-start: 25.6%;
			translate: -50% -50%;
			font-size: 0.8rem;
			color: var(--eria-hex-edge-ro, GrayText);
		}
		.initial {
			position: absolute;
			inset-block-start: 9%;
			inset-inline-start: 74.4%;
			translate: -50% -50%;
			inline-size: 1.3rem;
			block-size: 1.3rem;
			display: grid;
			place-items: center;
			border-radius: 50%;
			border: 1px solid var(--eria-ink, CanvasText);
			background: var(--eria-hex-surface, Canvas);
			font-size: 0.7rem;
			font-weight: 700;
		}
		.logo {
			font-weight: 700;
			letter-spacing: 0.2em;
			color: var(--eria-muted, GrayText);
		}
		.avatars {
			display: flex;
			gap: 0.5rem;
		}
		.avatar {
			appearance: none;
			inline-size: 2.75rem;
			aspect-ratio: 100 / 115.47;
			border: 0;
			padding: 0;
			background: none;
			color: inherit;
			font: inherit;
			font-weight: 700;
			position: relative;
			cursor: pointer;
		}
		.avatar[aria-pressed='true'] path {
			stroke: var(--eria-ink, CanvasText);
			stroke-width: 3px;
		}
		.avatar span {
			position: relative;
		}
		.vh {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		.closing {
			color: var(--eria-muted, GrayText);
			font-size: 0.85rem;
		}
		.asleep {
			display: grid;
			place-items: center;
			gap: 0.5rem;
			min-block-size: 38rem;
			text-align: center;
			color: var(--eria-muted, GrayText);
		}
	`;

	#cell(at: Cell, slot: Slot | undefined, extra: { mine?: string; centre?: TemplateLike } = {}) {
		const { x, y } = axialToPixel(at[0], at[1], 1, 0.06);
		const style = `left: calc(50% + ${x} * var(--cell)); top: calc(50% + ${y} * var(--cell))`;
		const looks = slot ? `${slot.look ?? ''} ${extra.mine ? 'mine' : ''}` : 'empty';
		return html`<div class="cell ${looks}" style=${style}>
			<svg viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">
				${svg`<path d=${HEX_PATH} />`}${extra.mine ? svg`<path class="inner" d=${HEX_PATH} />` : nothing}
			</svg>
			${extra.centre ?? nothing}
			${slot
				? html`<div class="face">
						<hex-icon name=${slot.icon}></hex-icon>
						<span class="label">${slot.label}</span>
						${slot.state ? html`<span class="state">${slot.state}</span>` : nothing}
					</div>`
				: nothing}
			${slot?.look === 'locked' ? html`<span class="badge"><hex-icon name="lock"></hex-icon></span>` : nothing}
			${extra.mine ? html`<span class="initial" aria-hidden="true">${extra.mine}</span>` : nothing}
		</div>`;
	}

	protected render() {
		const ctx = CONTEXTS[this.context];
		const incident = this.context === 'incident';
		// Absence: the fixed terminals inside are put to sleep (only the phone shows the house).
		if (this.context === 'absence' && (this.terminal === 'room' || this.terminal === 'shared' || this.terminal === 'task')) {
			return html`<div class="screen">
				<div class="asleep">
					<hex-icon name="shield-home" style="font-size:3rem"></hex-icon>
					<p style="margin:0;font-size:1.2rem;color:var(--eria-ink)">Maison en absence · alarme armée</p>
					<p style="margin:0">Ce terminal est en veille ; la maison se pilote depuis les téléphones.</p>
				</div>
			</div>`;
		}
		// Who the screen is personalised for (rule « indiquer pour qui »).
		const shared = this.terminal === 'shared';
		const many = this.people.length > 1;
		const target = shared ? this.people.find((p) => p.id === this.open) : many ? undefined : this.people[0];
		const layer = target && !incident && this.context !== 'nuit' ? personal(target, this.terminal, shared) : [];
		const filled = new Map<string, Slot>(Object.entries(ctx.slots).map(([id, s]) => [key(C[id]), s]));
		return html`<div class="screen">
			<div class="top">
				<p class="why" style="margin:0">
					<span class="chip">Contexte</span><strong>${ctx.name}</strong><span>· ${ctx.why}</span>
				</p>
				${shared && this.people.length
					? html`<div class="avatars" role="group" aria-label="Personnes présentes">
							${this.people.map(
								(p) => html`<button
									class="avatar"
									aria-pressed=${this.open === p.id ? 'true' : 'false'}
									@click=${() => (this.open = this.open === p.id ? '' : p.id)}
								>
									<svg viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">${svg`<path d=${HEX_PATH} />`}</svg>
									<span aria-hidden="true">${p.name[0]}</span><span class="vh">${p.name}</span>
								</button>`
							)}
						</div>`
					: nothing}
				<p class="for" style="margin:0">
					${target && layer.length
						? html`Personnalisé pour <strong>${target.name}</strong>${shared ? html` <span class="closing">· se referme dans 20 s</span>` : nothing}`
						: many
							? html`${this.people.length} personnes · page commune`
							: html`<span class="closing">Page commune</span>`}
				</p>
			</div>
			${incident ? html`<p class="banner" role="alert">Alerte · Intrusion détectée au salon, 22 h 14</p>` : nothing}
			${this.pending
				? html`<p class="pending" role="status">${CONTEXTS[this.pending].name} attend : l’écran change dès qu’il est au repos.</p>`
				: nothing}
			<div class="nest">
				${ALL.map((at) => {
					const k = key(at);
					if (k === '0,0') {
						return this.#cell(at, incident ? { icon: 'alarm-light', label: 'Intrusion', state: 'Salon · 22 h 14', look: 'alert' } : undefined, {
							centre: incident ? undefined : html`<div class="face"><span class="logo">ERIA</span></div>`
						});
					}
					const p = P.findIndex((c) => key(c) === k);
					if (p >= 0 && layer[p]) return this.#cell(at, layer[p], { mine: target!.name[0] });
					const slot = filled.get(k);
					// Incident: the response actions around, everything else out of play.
					if (incident && !slot) return nothing;
					return this.#cell(at, slot);
				})}
			</div>
		</div>`;
	}
}

type TemplateLike = ReturnType<typeof html>;

if (!customElements.get('hex-context-mockup')) customElements.define('hex-context-mockup', HexContextMockup);