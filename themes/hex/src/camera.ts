import { css, getLocale, html, nothing, svg, unsafeCSS, type PropertyValues } from '/_sdk/eria-widgets.js';
import { HexDevice } from './base';
import { HEX_CLIP, HEX_SHAPE, HEX_PATH, HEX_VIEWBOX, HEX_RADIUS, roundedPath, roundedShape } from './geometry';
import { t, type TextKey } from './i18n';

/**
 * Double cell (board « Case caméra double »): two pointy-top hexagons of a row
 * joined across their gap, drawn in a 206 × 115.47 viewBox (each hexagon 100
 * wide, the nest's gap 6), inset by 1.2 so the stroke stays inside.
 */
const DUO_VIEWBOX = '0 0 206 115.47';
const DUO_POINTS = '1.2,29.4 50,1.2 100,29.4 106,29.4 156,1.2 204.8,29.4 204.8,86.1 156,114.3 106,86.1 100,86.1 50,114.3 1.2,86.1';
const DUO_CLIP =
	'polygon(0.58% 25.46%, 24.27% 1.04%, 48.54% 25.46%, 51.46% 25.46%, 75.73% 1.04%, 99.42% 25.46%, 99.42% 74.56%, 75.73% 98.96%, 51.46% 74.56%, 48.54% 74.56%, 24.27% 98.96%, 0.58% 74.56%)';
/** Rounded like every hexagon (HEX_RADIUS); DUO_CLIP stays the fallback where `shape()` is unknown. */
const DUO_PATH = roundedPath(DUO_POINTS, HEX_RADIUS);
const DUO_SHAPE = roundedShape(DUO_POINTS, HEX_RADIUS, 206, 115.47);

/** How long a detection stays marked (decided on the board: 2 s). */
const DETECTION_MS = 2000;

/** What a camera's `alarm` names, in words. */
const DETECTED: Record<string, TextKey> = {
	PeopleDetect: 'camPeople',
	FaceDetect: 'camPeople',
	VehicleDetect: 'camVehicle',
	DogCatDetect: 'camAnimal',
	MotionAlarm: 'camMotion'
};
export const detectedName = (rule: unknown): string => t(DETECTED[String(rule)] ?? 'camDetection');

const clock = (d: Date | undefined) => (d ? d.toLocaleTimeString(getLocale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '');
const jpeg = (v: unknown) => (typeof v === 'string' && v ? `data:image/jpeg;base64,${v}` : '');

/**
 * Camera (capability Camera: `latest`, `latestMain`, `snapshot`, `alarm`).
 * In the nest: a double cell showing the `latest` image, its name and time;
 * a detection marks it for 2 s (stronger outline + the kind of detection) and
 * is announced once. Activating it opens the detail: `latest` at once, then
 * the full image (`latestMain`), replaced every second, with « Pause »
 * (SC 2.2.2). `single`: one cell (room page). `selectable` (mosaic page):
 * activating it fires `hex-pick` instead, `chosen` marks the one shown large.
 * Every detection also fires a bubbling `hex-detected {what}`.
 */
export class HexCamera extends HexDevice {
	/** Cells it takes in the nest (read by hex-nest). */
	static cells = 2;

	static properties = {
		...HexDevice.properties,
		single: { type: Boolean, reflect: true },
		can: { attribute: false },
		selectable: { type: Boolean },
		chosen: { type: Boolean },
		detected: { state: true },
		paused: { state: true },
		full: { state: true },
		fullAt: { state: true },
		lastDetection: { state: true },
		announce: { state: true }
	};

	static styles = [
		...HexDevice.styles,
		css`
			:host {
				inline-size: calc(var(--eria-hex-size, 8.5rem) * 2 + var(--eria-hex-gap, 0.5rem));
				aspect-ratio: 206 / 115.47;
			}
			:host([single]) {
				inline-size: var(--eria-hex-size, 8.5rem);
				aspect-ratio: 100 / 115.47;
			}
			.hit {
				clip-path: ${unsafeCSS(DUO_CLIP)};
				clip-path: ${unsafeCSS(DUO_SHAPE)};
				padding: 0;
				justify-content: flex-end;
				align-items: stretch;
			}
			:host([single]) .hit {
				clip-path: ${unsafeCSS(HEX_CLIP)};
				clip-path: ${unsafeCSS(HEX_SHAPE)};
			}
			.shot,
			.shade {
				position: absolute;
				inset: 0;
				inline-size: 100%;
				block-size: 100%;
				object-fit: cover;
			}
			.shade {
				background: linear-gradient(180deg, rgb(11 15 26 / 0) 40%, rgb(11 15 26 / 0.82) 80%);
			}
			.offline .shot {
				filter: grayscale(1) brightness(0.7);
			}
			/* Name and time over the bottom of the image, clear of the lower vertices. */
			.caption {
				position: relative;
				display: flex;
				justify-content: space-between;
				align-items: baseline;
				gap: 0.5rem;
				padding: 0 9% 24%;
				text-align: start;
			}
			/* No image: the state goes under the name, nothing beside it. */
			.caption.stack {
				flex-direction: column;
				align-items: flex-start;
				gap: 0.1rem;
			}
			/* Padlock in a notch of the left hexagon's top-left flank (one cell: HexDevice's
			   place and notch). DUO_PATH starts on that flank, just after the corner's curve;
			   1 viewBox unit = 100/206 cqi: straight part of the flank 40.36, perimeter 568.51,
			   the break is the flank's middle 40 % (8.91 to 31.45 on it). */
			:host(:not([single])) .badge.lock {
				inset-inline-start: 12.43%;
				inset-block-start: 13.25%;
				inline-size: 7.28%;
			}
			:host(:not([single])) .ro > .frame path {
				stroke-dasharray: 4.33cqi 10.94cqi 260.71cqi;
			}
			:host([single]) .caption {
				flex-direction: column;
				align-items: center;
				padding: 0 15% 24%;
				text-align: center;
			}
			.caption .label {
				min-inline-size: 0;
			}
			.caption .time {
				white-space: nowrap;
				font-size: clamp(0.7rem, 5cqi, 0.9rem);
				color: #c9d3da;
			}
			.waiting {
				position: absolute;
				inset: 0;
				display: grid;
				place-items: center;
				color: var(--eria-muted, GrayText);
				font-size: clamp(0.7rem, 5cqi, 0.9rem);
			}
			.offline .frame path {
				stroke-dasharray: 6 5;
			}
			/* The kind of detection, top right (top center on one cell). */
			.tag {
				position: absolute;
				inset-block-start: 22%;
				inset-inline-end: 12%;
				padding: 0.15em 0.65em;
				border-radius: 999px;
				background: var(--cat);
				color: var(--eria-lit-ink, #11171c);
				font-size: clamp(0.75rem, 5.5cqi, 0.95rem);
				font-weight: 700;
				pointer-events: none;
			}
			:host([single]) .tag {
				inset-block-start: 20%;
				inset-inline-end: 50%;
				translate: 50% 0;
			}
			/* The one shown large on the mosaic page: the navigation color. */
			.chosen .frame path {
				stroke: var(--eria-accent, Highlight);
				stroke-width: 4px;
			}
			/* Dark cockpit (DESIGN.md): neutral at rest, a detection is an Attention (orange). */
			.detected {
				--cat: var(--eria-warn, Mark);
			}
			.detected .frame path {
				stroke-width: 6px;
				stroke: color-mix(in oklab, var(--cat), white 25%);
			}
			.detected .frame {
				filter: var(--eria-hex-glow-strong, none);
			}
			@media (prefers-reduced-motion: no-preference) {
				.detected .frame {
					animation: hex-cam-flash calc(${DETECTION_MS}ms * var(--eria-motion-time, 1)) ease-out;
				}
			}
			@keyframes hex-cam-flash {
				from {
					filter: var(--eria-hex-glow, none);
				}
				15% {
					filter: var(--eria-hex-glow-strong, none);
				}
			}

			/* « Pause » pressed: filled, besides aria-pressed. */
			.btn[aria-pressed='true'] {
				background: var(--cat);
				border-color: var(--cat);
				color: var(--eria-lit-ink, #11171c);
			}
			/* Detail, image form: the full image in 16:9, small radius. */
			.cam-body {
				flex-direction: column;
				gap: 0.75rem;
			}
			.cam-sub {
				margin: 0;
				color: var(--eria-muted, GrayText);
				text-align: center;
			}
			.cam-view {
				position: relative;
				inline-size: min(100%, calc((100svh - 12rem) * 16 / 9));
				aspect-ratio: 16 / 9;
				border-radius: 10px;
				overflow: hidden;
				background: var(--eria-hex-surface, Canvas);
				outline: 3px solid var(--cat);
			}
			.cam-view img {
				inline-size: 100%;
				block-size: 100%;
				object-fit: cover;
				display: block;
			}
			.cam-pill {
				position: absolute;
				inset-block-start: 1rem;
				inset-inline-start: 1rem;
				padding: 0.2em 0.7em;
				border-radius: 999px;
				background: rgb(11 15 26 / 0.7);
				color: var(--eria-ink, CanvasText);
				font-weight: 700;
			}
			@media (forced-colors: active) {
				.tag {
					border: 1px solid CanvasText;
				}
				.cam-view {
					outline-color: CanvasText;
				}
			}
		`
	];

	declare single: boolean;
	/** The person's rights (given by the app): without `latest` in `read`, the camera is closed to them. */
	declare can: { read?: string[] } | undefined;
	declare selectable: boolean;
	declare chosen: boolean;
	/** The kind of the detection marked now, '' when none. */
	declare detected: string;
	declare paused: boolean;
	/** The full image of the detail (base64), while it is open. */
	declare full: string;
	declare fullAt: Date | undefined;
	declare lastDetection: { what: string; at: Date } | undefined;
	declare announce: string;

	#latestAt: Date | undefined;
	#timer: ReturnType<typeof setTimeout> | undefined;
	#stopAlarm: (() => void) | undefined;
	#stopFull: (() => void) | undefined;

	constructor() {
		super();
		this.category = 'secu';
		this.icon = '';
		this.single = false;
		this.selectable = false;
		this.chosen = false;
		this.detected = '';
		this.paused = false;
		this.full = '';
		this.announce = '';
	}

	protected watched() {
		return ['latest'];
	}

	protected willUpdate(changed: PropertyValues<this>) {
		super.willUpdate(changed);
		if (changed.has('values')) this.#latestAt = new Date();
	}

	protected updated(changed: PropertyValues<this>) {
		super.updated(changed);
		if (changed.has('thing')) this.#listen();
	}

	connectedCallback() {
		super.connectedCallback();
		if (this.hasUpdated) this.#listen();
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		this.#stopAlarm?.();
		this.#stopAlarm = undefined;
		this.#closeFull();
		clearTimeout(this.#timer);
	}

	/** Follows the detections of the camera. */
	#listen() {
		this.#stopAlarm?.();
		this.#stopAlarm = this.thing?.subscribe('alarm', (rule) => this.#detect(rule));
	}

	#detect(rule: unknown) {
		const what = detectedName(rule);
		this.lastDetection = { what, at: new Date() };
		this.detected = what;
		// Announced once per detection (polite): the marking alone would be color and motion.
		this.announce = t('camDetected', { name: this.label, what });
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => (this.detected = ''), DETECTION_MS);
		this.dispatchEvent(new CustomEvent('hex-detected', { detail: { what }, bubbles: true, composed: true }));
	}

	// --- detail: the full image while it is open, unless paused ---

	protected openFull() {
		this.paused = false;
		this.#followFull();
		this.dialog('detail')?.showModal();
	}

	#followFull() {
		this.#stopFull?.();
		this.#stopFull = this.thing?.observe('latestMain', (v) => {
			this.full = typeof v === 'string' ? v : '';
			this.fullAt = new Date();
		});
	}

	#closeFull() {
		this.#stopFull?.();
		this.#stopFull = undefined;
		this.full = '';
		this.fullAt = undefined;
	}

	/** Pause (SC 2.2.2): the image stays as it is and the camera stops sending the full one. */
	#togglePause() {
		this.paused = !this.paused;
		if (this.paused) {
			this.#stopFull?.();
			this.#stopFull = undefined;
		} else this.#followFull();
	}

	protected renderDetail() {
		const latest = jpeg(this.values.latest);
		const shown = jpeg(this.full) || latest;
		const at = this.full ? this.fullAt : this.#latestAt;
		const time = clock(at);
		const sub = [
			this.paused ? t('camSubPaused', { time }) : this.full ? t('camSub4k', { time }) : t('camSubPreview', { time }),
			this.lastDetection ? t('camLastDetection', { what: this.lastDetection.what, time: clock(this.lastDetection.at) }) : ''
		]
			.filter(Boolean)
			.join(' · ');
		return html`<dialog id="detail" class="detail" aria-labelledby="detail-title" @close=${() => this.#closeFull()}>
			<header class="d-head">
				<form method="dialog"><button class="btn ghost">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>${t('back')}
				</button></form>
				<h2 id="detail-title" tabindex="-1" autofocus>${this.label}</h2>
				<div class="end">
					<button class="btn primary" aria-pressed=${this.paused ? 'true' : 'false'} @click=${() => this.#togglePause()}>${t('camPause')}</button>
				</div>
			</header>
			<div class="d-body cam-body">
				<p class="cam-sub">${sub}</p>
				<div class="cam-view">
					${shown ? html`<img src=${shown} alt=${t('camAlt', { name: this.label, time })} />` : html`<p class="waiting">${t('camNoImage')}</p>`}
					${shown ? html`<span class="cam-pill" aria-hidden="true">${this.full ? '4K' : t('camBig')} · ${time}</span>` : nothing}
				</div>
			</div>
		</dialog>`;
	}

	/** What there is to show: the image if the person may see it, and one state in words
	 * (under the name when there is no image: no time to set beside it). */
	protected look() {
		const denied = !!this.can && !this.can.read?.includes('latest');
		const image = denied ? '' : jpeg(this.values.latest);
		const time = clock(this.#latestAt);
		const state = denied ? t('camDenied') : !this.online ? t('camOfflineAt', { time: time || '—' }) : image ? time : t('camNoImage');
		return { denied, image, time, state };
	}

	protected render() {
		const { denied, image, time, state } = this.look();
		// The padlock says the image is closed to this person; `viewonly` (no command
		// granted) is the usual case of a camera, whose only command is a snapshot.
		const locked = denied;
		const frame = this.single
			? html`<svg class="frame" viewBox=${HEX_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">${svg`<path d=${HEX_PATH} />`}</svg>`
			: html`<svg class="frame" viewBox=${DUO_VIEWBOX} preserveAspectRatio="none" aria-hidden="true">${svg`<path d=${DUO_PATH} />`}</svg>`;
		return html`<div class="cell ${this.detected ? 'lit detected' : ''} ${this.online ? '' : 'offline'} ${this.chosen ? 'chosen' : ''} ${locked ? 'ro' : ''}" part="cell">
				${frame}
				<button
					class="hit"
					aria-haspopup=${this.selectable ? nothing : 'dialog'}
					aria-pressed=${this.selectable ? (this.chosen ? 'true' : 'false') : nothing}
					?disabled=${denied}
					@click=${() => (this.selectable ? this.dispatchEvent(new CustomEvent('hex-pick', { bubbles: true, composed: true })) : this.openFull())}
				>
					${image ? html`<img class="shot" src=${image} alt="" />` : nothing}
					<span class="shade" aria-hidden="true"></span>
					<span class="caption ${image ? '' : 'stack'}">
						<span class="label">${this.label}</span>
						<span class="vh">, ${t('camera')}, ${denied ? t('camDenied') : !this.online ? t('offline') : image ? t('camImageAt', { time }) : t('camNoImage')}</span>
						<span class="time" aria-hidden="true">${state}</span>
					</span>
				</button>
				${this.detected ? html`<span class="tag" aria-hidden="true">${this.detected}</span>` : nothing}
				${locked ? html`<span class="badge lock" aria-hidden="true"><hex-icon name="lock"></hex-icon></span>` : nothing}
			</div>
			<span class="vh" role="status">${this.announce}</span>
			${this.selectable ? nothing : this.renderDetail()}`;
	}
}

