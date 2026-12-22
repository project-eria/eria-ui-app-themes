// Full-screen detail of a Hex device (mockup "détail"): a header (Back, name,
// main command), a large hexagon whose outline shows the level, and the
// controls of the device type below or beside it. A native modal <dialog>:
// focus kept inside, Esc closes, focus back on the "Details" button
// (A11Y-DECISIONS, details overlay); first focus on the heading.
import { css, html, nothing, svg, type TemplateResult } from '/_sdk/eria-widgets.js';
import { HEX_PATH, HEX_VIEWBOX } from './geometry';
import { t } from './i18n';

export interface Readout {
	/** Caption above the value ("Luminosité"). */
	kicker: string;
	/** Main value ("60 %", "Off"). */
	value: string;
	/** Line under the value ("Allumée"). */
	sub: string;
	/** Level drawn by the outline, 0–100. */
	level: number;
}

export interface Command {
	label: string;
	run: () => void;
}

/** The dialog; `id="detail"` is what the "Details" button opens. */
export function detailDialog(
	title: string,
	readout: Readout,
	controls: TemplateResult | typeof nothing,
	primary?: Command,
	disabled = false
): TemplateResult {
	const level = Math.max(0, Math.min(100, readout.level));
	return html`<dialog id="detail" class="detail" aria-labelledby="detail-title">
		<header class="d-head">
			<form method="dialog"><button class="btn ghost">
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>${t('back')}
			</button></form>
			<h2 id="detail-title" tabindex="-1" autofocus>${title}</h2>
			<div class="end">
				${primary ? html`<button class="btn primary" ?disabled=${disabled} @click=${primary.run}>${primary.label}</button>` : nothing}
			</div>
		</header>
		<div class="d-body">
			<div class="hero">
				<svg class="orbit" viewBox="0 0 200 200" aria-hidden="true">
					<circle cx="100" cy="100" r="98" />
					<circle class="dot" cx="100" cy="2" r="2" />
				</svg>
				<svg class="big" viewBox=${HEX_VIEWBOX} aria-hidden="true">
					${svg`<path class="bg" d=${HEX_PATH} />
						<path class="lvl" d=${HEX_PATH} pathLength="100" style="stroke-dasharray:${level} 100" />`}
				</svg>
				<p class="readout">
					<span class="cap">${readout.kicker}</span>
					<span class="val">${readout.value}</span>
					<span class="sub">${readout.sub}</span>
				</p>
			</div>
			${controls === nothing ? nothing : html`<div class="controls">${controls}</div>`}
		</div>
	</dialog>`;
}

/** Native slider, command sent on release (A11Y-DECISIONS, slider for a remote device). */
export function rangeControl(o: {
	id: string;
	label: string;
	value: number;
	text: string;
	min?: number;
	max?: number;
	step?: number;
	disabled?: boolean;
	change: (value: number) => void;
}): TemplateResult {
	return html`<div class="ctl">
		<label class="cap" for=${o.id}>${o.label} · ${o.text}</label>
		<input
			id=${o.id}
			type="range"
			min=${o.min ?? 0}
			max=${o.max ?? 100}
			step=${o.step ?? 1}
			.value=${String(o.value)}
			aria-valuetext=${o.text}
			?disabled=${o.disabled}
			@change=${(e: Event) => o.change(Number((e.target as HTMLInputElement).value))}
		/>
	</div>`;
}

/** A row of commands; `pressed` marks the current choice (aria-pressed). */
export function chips(items: (Command & { pressed?: boolean })[], disabled = false): TemplateResult {
	return html`<div class="seg">
		${items.map(
			(i) =>
				html`<button
					class="chip"
					aria-pressed=${i.pressed === undefined ? nothing : String(i.pressed)}
					?disabled=${disabled}
					@click=${i.run}
				>
					${i.label}
				</button>`
		)}
	</div>`;
}

/** Hexagonal choice buttons (speeds…): visible text + accessible name, aria-pressed. */
export function hexChoices(items: (Command & { text: string; pressed: boolean })[], disabled = false): TemplateResult {
	return html`<div class="hexes">
		${items.map(
			(i) =>
				html`<button class="hexbtn" aria-label=${i.label} aria-pressed=${String(i.pressed)} ?disabled=${disabled} @click=${i.run}>
					<svg viewBox=${HEX_VIEWBOX} aria-hidden="true">${svg`<path d=${HEX_PATH} />`}</svg>
					<span aria-hidden="true">${i.text}</span>
				</button>`
		)}
	</div>`;
}

/** On/off row: `button role="switch"`, the name never changes (A11Y-DECISIONS, on/off control). */
export function switchRow(label: string, on: boolean, run: () => void, disabled = false): TemplateResult {
	return html`<button class="tg" role="switch" aria-checked=${on ? 'true' : 'false'} ?disabled=${disabled} @click=${run}>
		<span>${label}</span><span class="knob" aria-hidden="true"><i></i></span>
	</button>`;
}

export const detailStyles = css`
	dialog.detail {
		box-sizing: border-box;
		position: fixed;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		max-inline-size: none;
		max-block-size: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: color-mix(in oklab, var(--eria-bg, Canvas) 97%, transparent);
		color: var(--eria-ink, CanvasText);
		font-family: var(--eria-font, inherit);
		/* Not the alignment of a side reading at the end of its column. */
		text-align: start;
		container-type: inline-size;
	}
	dialog.detail[open] {
		display: flex;
		flex-direction: column;
	}
	dialog.detail::backdrop {
		background: color-mix(in oklab, var(--eria-bg, Canvas) 70%, transparent);
	}
	.d-head {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 0.75rem;
		padding: max(0.75rem, env(safe-area-inset-top)) 1rem 0.75rem;
	}
	.d-head form {
		margin: 0;
	}
	.d-head h2 {
		margin: 0;
		font-size: clamp(1.1rem, 3cqi, 1.6rem);
		font-weight: 600;
		letter-spacing: 0.04em;
		text-align: center;
		overflow-wrap: anywhere;
	}
	/* Focused by script on open, not by the person: no ring, but kept for forced colors. */
	.d-head h2:focus {
		outline: 2px solid transparent;
	}
	.d-head .end {
		justify-self: end;
	}
	.d-body {
		flex: 1;
		min-block-size: 0;
		overflow: auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2.5rem;
		padding: 1.5rem 1rem max(2rem, env(safe-area-inset-bottom));
	}
	@container (min-width: 48rem) {
		.d-body {
			flex-direction: row;
			gap: 5rem;
		}
	}

	/* Large hexagon: the outline in the category color shows the level. */
	.hero {
		position: relative;
		flex: none;
		inline-size: min(18rem, 64cqi);
		aspect-ratio: 100 / 115.47;
		container-type: inline-size;
	}
	.hero svg {
		position: absolute;
		overflow: visible;
	}
	.hero .big {
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
	}
	.big path {
		stroke-linejoin: round;
	}
	.big .bg {
		fill: var(--eria-hex-surface, Canvas);
		stroke: var(--eria-hex-edge, GrayText);
		stroke-width: 1.5px;
		vector-effect: non-scaling-stroke;
	}
	/* No non-scaling stroke here: it breaks pathLength, which maps the level to 0–100. */
	.big .lvl {
		fill: none;
		stroke: var(--cat);
		stroke-width: 1.8;
		stroke-linecap: round;
		filter: var(--eria-hex-glow, none);
	}
	.orbit {
		top: 50%;
		left: 50%;
		inline-size: 150%;
		block-size: auto;
		aspect-ratio: 1;
		translate: -50% -50%;
	}
	.orbit circle {
		fill: none;
		stroke: color-mix(in oklab, var(--cat) 45%, transparent);
		stroke-width: 0.6;
		stroke-dasharray: 2 6;
	}
	.orbit .dot {
		fill: var(--cat);
		stroke: none;
	}
	.readout {
		position: absolute;
		inset: 0;
		margin: 0;
		padding: 0 18%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		text-align: center;
	}
	.cap {
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--eria-muted, GrayText);
	}
	.val {
		font-size: clamp(2rem, 20cqi, 3.6rem);
		font-weight: 600;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.sub {
		font-size: 0.9rem;
		color: var(--eria-muted, GrayText);
	}

	/* Controls */
	.controls {
		inline-size: min(26rem, 100%);
		display: flex;
		flex-direction: column;
		gap: 1.75rem;
	}
	.controls:has(hex-history[shown]) {
		inline-size: min(46rem, 100%);
	}
	.ctl {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}
	.muted {
		margin: 0;
		color: var(--eria-muted, GrayText);
	}
	input[type='range'] {
		inline-size: 100%;
		min-block-size: 2.75rem;
		margin: 0;
		accent-color: var(--cat);
	}
	.btn,
	.chip,
	.tg {
		box-sizing: border-box;
		min-block-size: 2.75rem;
		border: 1px solid var(--eria-hex-edge, GrayText);
		border-radius: 0.5rem;
		background: var(--eria-hex-surface, Canvas);
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	.btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0 1.1rem;
	}
	.btn svg {
		inline-size: 1.1rem;
		block-size: 1.1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.8;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.btn.ghost {
		border-color: transparent;
		background: none;
	}
	.btn.primary {
		border: 2px solid var(--cat);
		background: color-mix(in oklab, var(--cat) 18%, var(--eria-hex-surface, Canvas));
	}
	.seg {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr));
		gap: 0.5rem;
	}
	.chip {
		padding: 0 1rem;
	}
	.chip[aria-pressed='true'] {
		border: 2px solid var(--cat);
		background: color-mix(in oklab, var(--cat) 18%, var(--eria-hex-surface, Canvas));
	}
	.tg {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		inline-size: 100%;
		padding: 0.5rem 1rem;
		text-align: start;
	}
	.knob {
		flex: none;
		position: relative;
		inline-size: 2.75rem;
		block-size: 1.5rem;
		border: 2px solid var(--eria-hex-edge, GrayText);
		border-radius: 999px;
		box-sizing: border-box;
	}
	.knob i {
		position: absolute;
		inset-block: 0.15rem;
		inset-inline-start: 0.15rem;
		aspect-ratio: 1;
		border-radius: 50%;
		background: var(--eria-muted, GrayText);
	}
	.tg[aria-checked='true'] .knob {
		border-color: var(--cat);
		background: color-mix(in oklab, var(--cat) 30%, transparent);
	}
	.tg[aria-checked='true'] .knob i {
		inset-inline-start: auto;
		inset-inline-end: 0.15rem;
		background: var(--cat);
	}
	.hexes {
		display: flex;
		gap: 0.6rem;
	}
	.hexbtn {
		position: relative;
		inline-size: 3.5rem;
		aspect-ratio: 100 / 115.47;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 1.25rem;
		font-weight: 600;
		cursor: pointer;
		outline: 2px solid transparent;
	}
	.hexbtn svg {
		position: absolute;
		inset: 0;
		inline-size: 100%;
		block-size: 100%;
		overflow: visible;
	}
	.hexbtn path {
		fill: var(--eria-hex-surface, Canvas);
		stroke: var(--eria-hex-edge, GrayText);
		stroke-width: 2px;
		vector-effect: non-scaling-stroke;
	}
	.hexbtn[aria-pressed='true'] path {
		fill: color-mix(in oklab, var(--cat) 18%, var(--eria-hex-surface, Canvas));
		stroke: var(--cat);
		stroke-width: 3px;
	}
	.hexbtn span {
		position: relative;
	}
	.hexbtn:focus-visible path {
		stroke: var(--eria-focus, Highlight);
		stroke-width: calc(var(--eria-focus-width, 3px) * 1.5);
	}
	.btn:focus-visible,
	.chip:focus-visible,
	.tg:focus-visible,
	input[type='range']:focus-visible {
		outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
		outline-offset: 2px;
	}
	.btn:disabled,
	.chip:disabled,
	.tg:disabled,
	.hexbtn:disabled {
		cursor: default;
	}

	@media (prefers-reduced-motion: no-preference) {
		dialog.detail[open] {
			animation: eria-detail-in calc(0.5s * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1) both;
		}
		.orbit {
			animation: eria-detail-orbit calc(4.8s * var(--eria-motion-time, 1)) linear var(--eria-hex-loops, 1) forwards;
			animation-play-state: var(--eria-motion-ambient, running);
		}
		.big .lvl {
			transition: stroke-dasharray calc(0.6s * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1);
		}
		.knob i {
			transition: inset calc(0.2s * var(--eria-motion-time, 1)) ease;
		}
	}
	@keyframes eria-detail-in {
		from {
			opacity: 0;
			scale: 0.94;
		}
	}
	@keyframes eria-detail-orbit {
		to {
			rotate: 90deg;
		}
	}
	@media (forced-colors: active) {
		.big .lvl,
		.hexbtn[aria-pressed='true'] path,
		.tg[aria-checked='true'] .knob i {
			stroke: Highlight;
			background: Highlight;
		}
	}
`;
