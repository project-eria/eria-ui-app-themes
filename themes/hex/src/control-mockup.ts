// MOCKUP ONLY (board « Hexagone de contrôle », 2026-11-25): not exported by the theme, never
// shipped; drawn for Storybook to discuss the principles before any widget changes.
//   outline = set point (what was asked), fill = real state (what the device does),
//   dashed level line = the set point while the real state has not reached it.
import { LitElement, css, html, nothing, svg, unsafeCSS } from '/_sdk/eria-widgets.js';
import { HEX_CLIP, HEX_PATH, HEX_SHAPE, HEX_VIEWBOX } from './geometry';

export type ControlKind = 'bool' | 'number' | 'guarded';
export type ControlState = 'off' | 'sent' | 'received' | 'transition' | 'effective' | 'failed' | 'refused' | 'unavailable';
export type ControlMode = '' | 'manual' | 'auto' | 'ai';
export type Unavailable = 'rights' | 'offline' | 'locked';

const H = 115.47; // height of the viewBox
const MODES: Record<Exclude<ControlMode, ''>, string> = { manual: 'Manuel', auto: 'Auto', ai: 'IA' };
const REASONS: Record<Unavailable, string> = { rights: 'Droits requis', offline: 'Hors ligne', locked: 'Verrouillé' };
const LONG_PRESS = 500; // ms
const ARM = 1200; // ms to hold a guarded action
const DRAG = 8; // px before a press becomes a drag
const GRAB = 250; // ms of holding before a drag sets the value; moving sooner scrolls (point 5)
const HEX_CLIP_CSS = unsafeCSS(HEX_CLIP);
const HEX_SHAPE_CSS = unsafeCSS(HEX_SHAPE);

/** One option of the radial menu, at a fixed neighbour (same place for every hexagon). */
export interface RadialOption {
	at: 'ul' | 'ur' | 'l' | 'r' | 'll' | 'lr';
	label: string;
	icon: string;
}

export class HexControlMockup extends LitElement {
	static properties = {
		kind: {},
		state: {},
		label: {},
		icon: {},
		unit: {},
		target: { type: Number },
		real: { type: Number },
		mode: {},
		until: {},
		reason: {},
		radial: { attribute: false },
		armed: { state: true },
		undo: { state: true },
		menu: { state: true },
		grabbed: { type: Boolean, reflect: true }
	};
	declare kind: ControlKind;
	declare state: ControlState;
	declare label: string;
	declare icon: string;
	declare unit: string;
	/** Set point, 0–100 (bool: 0 or 100). */
	declare target: number;
	/** Real state, 0–100. */
	declare real: number;
	declare mode: ControlMode;
	/** End of a temporary mode, in words (« 22 h »); empty = permanent. */
	declare until: string;
	declare reason: Unavailable;
	declare radial: RadialOption[];
	/** Progress of the hold on a guarded action, 0–1. */
	declare armed: number;
	/** Seconds left to cancel a guarded action, 0 = none. */
	declare undo: number;
	declare menu: boolean;
	/** Held long enough: a drag now sets the value (the hexagon grows a little to say so). */
	declare grabbed: boolean;

	/** The press under way: where and when it started, the value dragged to, its timers. */
	#press?: { y: number; t: number; drag?: number; timer?: number; grab?: number; frame?: number };
	#undoTimer?: number;

	constructor() {
		super();
		this.kind = 'number';
		this.state = 'off';
		this.label = 'Lampadaire';
		this.icon = 'light';
		this.unit = '%';
		this.target = 0;
		this.real = 0;
		this.mode = '';
		this.until = '';
		this.reason = 'offline';
		this.radial = [];
		this.armed = 0;
		this.undo = 0;
		this.menu = false;
		this.grabbed = false;
	}

	static styles = css`
		:host {
			--cat: var(--eria-active-yellow, #f5d04c);
			--size: var(--eria-hex-size, 9rem);
			position: relative;
			display: inline-block;
			inline-size: var(--size);
			aspect-ratio: 100 / 115.47;
			container-type: inline-size;
			color: var(--eria-ink, CanvasText);
			font-family: var(--eria-font, inherit);
			touch-action: none;
			user-select: none;
			transition: scale calc(0.15s * var(--eria-motion-time, 1));
		}
		:host([grabbed]) {
			scale: 1.06;
		}
		svg {
			position: absolute;
			inset: 0;
			inline-size: 100%;
			block-size: 100%;
			overflow: visible;
			pointer-events: none;
		}
		.surface {
			fill: var(--eria-hex-surface, Canvas);
		}
		.fill {
			fill: color-mix(in oklab, var(--cat) 34%, var(--eria-hex-surface, Canvas));
			transition: y calc(0.6s * var(--eria-motion-time, 1)) ease-out, height calc(0.6s * var(--eria-motion-time, 1)) ease-out;
		}
		/* « Signaler » Neutre: the fill still tells the level, in a light grey (point 2, 2026-11-25). */
		:host([signal='neutre']) .fill {
			fill: color-mix(in oklab, var(--eria-ink, CanvasText) 16%, var(--eria-hex-surface, Canvas));
		}
		.level {
			stroke: var(--cat);
			stroke-width: 1.5px;
			stroke-dasharray: 4 3;
			vector-effect: non-scaling-stroke;
		}
		.outline {
			fill: none;
			stroke: var(--eria-hex-edge, GrayText);
			stroke-width: 1.5px;
			stroke-linejoin: round;
			vector-effect: non-scaling-stroke;
		}
		/* Sent: a coloured dash that marches along the outline (still without motion), apart from
		   the still, light dots of « unavailable » and an offline camera (point 3, 2026-11-25). */
		.sent .outline {
			stroke: var(--cat);
			stroke-width: 3px;
			stroke-dasharray: 6 5;
		}
		@media (prefers-reduced-motion: no-preference) {
			.sent .outline {
				animation: march calc(0.8s * var(--eria-motion-time, 1)) linear infinite;
				animation-play-state: var(--eria-motion-ambient, running);
			}
		}
		@keyframes march {
			to {
				stroke-dashoffset: -11;
			}
		}
		/* Coloured only while the command is on its way; at rest (effective) the outline is
		   neutral again and the fill alone tells the level (point 1, Cédric 2026-11-25). */
		.received .outline,
		.transition .outline {
			stroke: var(--cat);
			stroke-width: 3px;
		}
		.failed .outline,
		.refused .outline {
			stroke: var(--eria-danger, #ff9b9b);
			stroke-width: 3px;
		}
		.unavailable {
			opacity: 0.55;
		}
		.unavailable .outline {
			stroke: var(--eria-hex-edge-ro, GrayText);
			stroke-dasharray: 3 4;
		}
		.ring {
			fill: none;
			stroke: var(--eria-warn, #ff9440);
			stroke-width: 5px;
			stroke-linecap: round;
			vector-effect: non-scaling-stroke;
		}
		button.hit {
			appearance: none;
			position: absolute;
			inset: 0;
			margin: 0;
			padding: 0 14%;
			border: 0;
			background: none;
			color: inherit;
			font: inherit;
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 0.1rem;
			text-align: center;
			clip-path: ${HEX_CLIP_CSS};
			clip-path: ${HEX_SHAPE_CSS};
			cursor: pointer;
			outline: 2px solid transparent;
		}
		button.hit:focus-visible + svg.focus path {
			stroke: var(--eria-focus, Highlight);
			stroke-width: var(--eria-focus-width, 3px);
		}
		svg.focus path {
			fill: none;
			stroke: none;
			vector-effect: non-scaling-stroke;
		}
		button.hit:disabled {
			cursor: not-allowed;
		}
		hex-icon {
			font-size: clamp(0.9rem, 13cqi, 1.5rem);
			color: var(--eria-muted, GrayText);
		}
		.received hex-icon,
		.transition hex-icon,
		.effective hex-icon,
		.sent hex-icon {
			color: var(--cat);
		}
		.failed hex-icon,
		.refused hex-icon {
			color: var(--eria-danger, #ff9b9b);
		}
		.label {
			font-size: clamp(0.8rem, 11cqi, 1.05rem);
			font-weight: 600;
			line-height: 1.15;
		}
		.value {
			font-size: clamp(0.85rem, 12cqi, 1.15rem);
			font-weight: 700;
			font-variant-numeric: tabular-nums;
		}
		.mode,
		.hint {
			font-size: clamp(0.65rem, 8.5cqi, 0.85rem);
			color: var(--eria-muted, GrayText);
		}
		.mode {
			padding: 0 0.4em;
			border: 1px solid currentColor;
			border-radius: 999px;
		}
		.failed .value,
		.refused .value {
			color: var(--eria-danger, #ff9b9b);
		}
		/* « Options », astride the bottom vertex (where « Détails » was): the visible way to the
		   radial menu; long press, right click and the Menu key are shortcuts (point 4, 2026-11-25). */
		.options {
			position: absolute;
			inset-block-end: -1.1rem;
			inset-inline-start: 50%;
			translate: -50% 0;
			z-index: 1;
			min-block-size: 2.75rem;
			padding: 0 0.9rem;
			border: 1.5px solid var(--eria-hex-edge, GrayText);
			border-radius: 1.375rem;
			background: var(--eria-hex-surface, Canvas);
			color: inherit;
			font: inherit;
			font-size: 0.85rem;
			font-weight: 700;
			cursor: pointer;
		}
		.options:focus-visible {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: 2px;
		}
		/* Radial menu: six neighbours, each option always at the same place. */
		.radial {
			position: absolute;
			inset: 0;
			z-index: 2;
		}
		/* Each petal: its outline drawn by an SVG beside the clipped button, so the clip can't cut it. */
		.petal {
			position: absolute;
			inline-size: 100%;
			block-size: 100%;
			scale: 0.94;
		}
		.petal path {
			fill: none;
			stroke: var(--eria-hex-edge, GrayText);
			stroke-width: 1.5px;
			stroke-linejoin: round;
			vector-effect: non-scaling-stroke;
		}
		.petal:has(button:hover) path {
			stroke: var(--eria-ink, CanvasText);
		}
		.radial button {
			position: absolute;
			inset: 0;
			inline-size: 100%;
			block-size: 100%;
			margin: 0;
			padding: 0 16%;
			border: 0;
			background: color-mix(in oklab, var(--eria-hex-surface, Canvas), var(--eria-ink, CanvasText) 6%);
			color: inherit;
			font: inherit;
			font-weight: 600;
			font-size: clamp(0.7rem, 9.5cqi, 0.95rem);
			display: grid;
			place-content: center;
			justify-items: center;
			gap: 0.2rem;
			clip-path: ${HEX_CLIP_CSS};
			clip-path: ${HEX_SHAPE_CSS};
			cursor: pointer;
		}
		.radial button:hover {
			background: var(--eria-hex-surface-hover, Canvas);
		}
		.radial button:focus-visible {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: -6px;
		}
		.at-r { left: 103%; top: 0; }
		.at-l { left: -103%; top: 0; }
		.at-ur { left: 51.5%; top: -77%; }
		.at-ul { left: -51.5%; top: -77%; }
		.at-lr { left: 51.5%; top: 77%; }
		.at-ll { left: -51.5%; top: 77%; }
		.undo {
			position: absolute;
			inset-block-start: calc(100% + 0.5rem);
			inset-inline-start: 50%;
			translate: -50% 0;
			display: flex;
			gap: 0.5rem;
			align-items: center;
			white-space: nowrap;
			padding: 0.35rem 0.5rem 0.35rem 0.9rem;
			border-radius: 999px;
			background: var(--eria-hex-toast, Canvas);
			font-size: 0.9rem;
		}
		.undo button {
			min-block-size: 2.25rem;
			padding: 0 0.9rem;
			border: 1.5px solid var(--eria-ink, CanvasText);
			border-radius: 999px;
			background: none;
			color: inherit;
			font: inherit;
			font-weight: 700;
			cursor: pointer;
		}
		dialog {
			border: 1px solid var(--eria-hex-edge, GrayText);
			border-radius: 1rem;
			background: var(--eria-hex-surface, Canvas);
			color: inherit;
			font: inherit;
		}
		dialog h2 {
			margin: 0 0 1rem;
			font-size: 1.1rem;
		}
		dialog button {
			min-block-size: 2.75rem;
			padding: 0 1rem;
			margin-inline-end: 0.5rem;
			border: 1.5px solid currentColor;
			border-radius: 999px;
			background: none;
			color: inherit;
			font: inherit;
			font-weight: 700;
		}
		@media (prefers-reduced-motion: reduce) {
			.fill {
				transition: none;
			}
		}
	`;

	/** « 70 % », « 30 → 70 % », « Allumé ». */
	#value(): string {
		const n = (v: number) => `${Math.round(v)} ${this.unit}`.trim();
		if (this.state === 'failed') return 'Sans réponse';
		if (this.state === 'refused') return 'Refusé';
		if (this.state === 'unavailable') return REASONS[this.reason];
		if (this.kind !== 'number') {
			const on = this.kind === 'guarded' ? 'Ouvert' : 'Allumé';
			const off = this.kind === 'guarded' ? 'Fermé' : 'Éteint';
			if (this.state === 'off') return off;
			// On its way: from the other state to the one asked for, until it is effective.
			if (this.state === 'sent' || this.state === 'received' || this.state === 'transition') return this.target > 50 ? `${off} → ${on}` : `${on} → ${off}`;
			return this.target > 50 ? on : off;
		}
		if (this.state === 'off') return n(0);
		if (Math.round(this.real) !== Math.round(this.target)) return `${Math.round(this.real)} → ${n(this.target)}`;
		return n(this.target);
	}

	#modeText(): string {
		if (!this.mode) return '';
		return this.until ? `${MODES[this.mode]} jusqu’à ${this.until}` : MODES[this.mode];
	}

	#hint(): string {
		// No answer: the same set point again; refused: retrying would not help (point 6).
		if (this.state === 'failed') return 'Toucher pour réessayer';
		if (this.state === 'refused') return 'Droits requis';
		if (this.state === 'sent') return 'Envoyée…';
		if (this.kind === 'guarded' && this.armed > 0) return 'Maintenir…';
		if (this.kind === 'guarded' && !this.undo && (this.state === 'off' || this.state === 'effective')) return this.target > 50 ? 'Maintenir pour fermer' : 'Maintenir pour ouvrir';
		return '';
	}

	// --- gestures ---
	// Press: toggle (bool), nothing yet for a number until released without moving; drag:
	// continuous value (number only); long press: radial menu; guarded: hold to arm.

	#down(e: PointerEvent) {
		if (this.state === 'unavailable' || this.state === 'refused' || e.button !== 0) return;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		const press: NonNullable<typeof this.press> = { y: e.clientY, t: performance.now() };
		this.#press = press;
		if (this.kind === 'guarded') {
			const tick = () => {
				this.armed = Math.min(1, (performance.now() - press.t) / ARM);
				if (this.armed < 1) press.frame = requestAnimationFrame(tick);
				else this.#armedDone();
			};
			press.frame = requestAnimationFrame(tick);
		} else {
			if (this.kind === 'number') press.grab = window.setTimeout(() => (this.grabbed = true), GRAB);
			if (this.radial.length)
				press.timer = window.setTimeout(() => {
					this.#press = undefined;
					this.grabbed = false;
					this.menu = true;
				}, LONG_PRESS);
		}
	}

	private get press() {
		return this.#press;
	}

	#move(e: PointerEvent) {
		const p = this.#press;
		if (!p || this.kind !== 'number') return;
		if (p.drag === undefined && Math.abs(e.clientY - p.y) < DRAG) return;
		clearTimeout(p.timer);
		if (!this.grabbed) {
			// Moved before the hold: in the nest this is a scroll, so the press is dropped.
			clearTimeout(p.grab);
			this.#press = undefined;
			return;
		}
		const box = this.getBoundingClientRect();
		p.drag = Math.max(0, Math.min(100, Math.round((100 * (box.bottom - e.clientY)) / box.height)));
		this.#emit('drag', p.drag);
	}

	#up() {
		const p = this.#press;
		this.#press = undefined;
		const grabbed = this.grabbed;
		this.grabbed = false;
		if (!p) return;
		clearTimeout(p.timer);
		clearTimeout(p.grab);
		cancelAnimationFrame(p.frame ?? 0);
		if (this.kind === 'guarded') {
			// Released early: nothing is sent.
			this.armed = 0;
			return;
		}
		if (p.drag !== undefined) this.#emit('set', p.drag);
		else if (!grabbed || this.kind !== 'number') this.#emit(this.state === 'failed' ? 'retry' : 'toggle');
	}

	#armedDone() {
		this.#press = undefined;
		this.armed = 0;
		this.undo = 5;
		this.#undoTimer = window.setInterval(() => {
			this.undo -= 1;
			if (this.undo <= 0) {
				clearInterval(this.#undoTimer);
				this.#emit('toggle');
			}
		}, 1000);
	}

	#cancelUndo() {
		clearInterval(this.#undoTimer);
		this.undo = 0;
	}

	#key(e: KeyboardEvent) {
		// Keyboard equivalents of the gestures: arrows = drag, context menu key / Shift+F10 = radial.
		if (this.kind === 'number' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
			e.preventDefault();
			this.#emit('set', Math.max(0, Math.min(100, this.target + (e.key === 'ArrowUp' ? 10 : -10))));
		}
		if (this.radial.length && (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) {
			e.preventDefault();
			this.menu = true;
		}
	}

	#click(e: MouseEvent) {
		// Keyboard activation (Enter, Space) arrives as a click without a pointer press.
		if (e.detail !== 0 || this.state === 'refused') return;
		// Keyboard and screen readers can't hold: the usual confirmation, then the same delay (point 7).
		if (this.kind === 'guarded') this.renderRoot.querySelector<HTMLDialogElement>('dialog')?.showModal();
		else this.#emit(this.state === 'failed' ? 'retry' : 'toggle');
	}

	#emit(type: 'toggle' | 'set' | 'drag' | 'retry' | 'option', value?: number | string) {
		this.dispatchEvent(new CustomEvent('mockup-control', { detail: { type, value }, bubbles: true, composed: true }));
	}

	protected render() {
		const level = this.state === 'off' || this.state === 'unavailable' ? 0 : this.real;
		const fillY = H * (1 - level / 100);
		const showLevel = this.kind === 'number' && (this.state === 'sent' || this.state === 'received' || this.state === 'transition') && Math.round(this.real) !== Math.round(this.target);
		const levelY = H * (1 - this.target / 100);
		const name = `${this.label}, ${this.#value()}${this.mode ? `, ${this.#modeText()}` : ''}`;
		const hint = this.#hint();
		return html`<div class=${this.state} style="position:absolute;inset:0">
			<svg viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">
				${svg`<defs><clipPath id="in"><path d=${HEX_PATH} /></clipPath></defs>
				<path class="surface" d=${HEX_PATH} />
				<g clip-path="url(#in)">
					<rect class="fill" x="0" y=${fillY} width="100" height=${H - fillY} />
					${showLevel ? svg`<line class="level" x1="0" x2="100" y1=${levelY} y2=${levelY} />` : nothing}
				</g>
				<path class="outline" d=${HEX_PATH} />
				${this.armed > 0 ? svg`<path class="ring" d=${HEX_PATH} pathLength="100" stroke-dasharray="${this.armed * 100} 100" />` : nothing}`}
			</svg>
			<button
				class="hit"
				role=${this.kind === 'number' ? 'slider' : 'switch'}
				aria-label=${name}
				aria-valuenow=${this.kind === 'number' ? Math.round(this.target) : nothing}
				aria-valuemin=${this.kind === 'number' ? 0 : nothing}
				aria-valuemax=${this.kind === 'number' ? 100 : nothing}
				aria-checked=${this.kind === 'number' ? nothing : String(this.target > 50)}
				aria-haspopup=${this.radial.length ? 'menu' : nothing}
				aria-disabled=${this.state === 'unavailable' ? 'true' : nothing}
				@pointerdown=${(e: PointerEvent) => this.#down(e)}
				@pointermove=${(e: PointerEvent) => this.#move(e)}
				@pointerup=${() => this.#up()}
				@pointercancel=${() => this.#up()}
				@contextmenu=${(e: MouseEvent) => {
					e.preventDefault();
					if (this.radial.length && this.state !== 'unavailable') this.menu = true;
				}}
				@keydown=${(e: KeyboardEvent) => this.#key(e)}
				@click=${(e: MouseEvent) => this.#click(e)}
			>
				<hex-icon name=${this.state === 'failed' || this.state === 'refused' ? 'alert' : this.state === 'unavailable' ? 'lock' : this.icon}></hex-icon>
				<span class="label">${this.label}</span>
				<span class="value">${this.#value()}</span>
				${this.mode && this.state !== 'unavailable' ? html`<span class="mode">${this.#modeText()}</span>` : nothing}
				${hint ? html`<span class="hint">${hint}</span>` : nothing}
			</button>
			<svg class="focus" viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">${svg`<path d=${HEX_PATH} />`}</svg>
			${this.radial.length && this.state !== 'unavailable' && !this.menu
				? html`<button class="options" aria-haspopup="menu" @click=${() => (this.menu = true)}>Options<span style="position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%)"> ${this.label}</span></button>`
				: nothing}
		</div>
		${this.menu
			? html`<div
					class="radial"
					role="menu"
					aria-label=${this.label}
					@keydown=${(e: KeyboardEvent) => e.key === 'Escape' && ((this.menu = false), this.renderRoot.querySelector<HTMLElement>('.hit')?.focus())}
				>
					${this.radial.map(
						(o) =>
							html`<span class="petal at-${o.at}">
								<button
									role="menuitem"
									@click=${() => {
										this.menu = false;
										this.#emit('option', o.label);
									}}
								>
									<hex-icon name=${o.icon}></hex-icon>${o.label}
								</button>
								<svg viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">${svg`<path d=${HEX_PATH} />`}</svg>
							</span>`
					)}
				</div>`
			: nothing}
		${this.kind === 'guarded'
			? html`<dialog
					aria-labelledby="ask"
					@close=${(e: Event) => (e.currentTarget as HTMLDialogElement).returnValue === 'ok' && this.#armedDone()}
				>
					<form method="dialog">
						<h2 id="ask">${this.target > 50 ? 'Fermer' : 'Ouvrir'} : ${this.label} ?</h2>
						<button value="cancel" autofocus>Annuler</button>
						<button value="ok">Confirmer</button>
					</form>
				</dialog>`
			: nothing}
		${this.undo
			? html`<div class="undo" role="status">
					Envoi dans ${this.undo} s
					<button @click=${() => this.#cancelUndo()}>Annuler</button>
				</div>`
			: nothing}`;
	}

	protected updated() {
		if (this.menu) this.renderRoot.querySelector<HTMLElement>('.radial button')?.focus();
	}
}

if (!customElements.get('hex-control-mockup')) customElements.define('hex-control-mockup', HexControlMockup);
