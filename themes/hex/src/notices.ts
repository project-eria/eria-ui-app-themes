import { LitElement, css, getLocale, html, motion, nothing, type Notice, type PropertyValues } from '/_sdk/eria-widgets.js';
import { t, type TextKey } from './i18n';
import './icon';

/** Seconds each notice stays in the bar before the next one. */
const CYCLE = 6;

const sourceText: Record<Notice['source'], TextKey> = { admin: 'sourceAdmin', house: 'sourceHouse', system: 'sourceSystem' };

/** "il y a 5 min", "hier"… in the app's language. */
function ago(iso: string, now = Date.now()): string {
	const s = Math.round((new Date(iso).getTime() - now) / 1000);
	const rtf = new Intl.RelativeTimeFormat(getLocale(), { numeric: 'auto' });
	const a = Math.abs(s);
	if (a < 60) return rtf.format(0, 'minute');
	if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
	if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
	return rtf.format(Math.round(s / 86400), 'day');
}

/**
 * Notifications of the nest (mockup « barre de notifications »): a bar under
 * the nest with a bell, the unread count and, one at a time, the notices still
 * asking for attention (unread and not resolved); it opens a panel listing
 * them all. Notices come from the app (`notices`, already filtered for the
 * person); only an explicit gesture fires `eria-notices-read {ids}`: the
 * button of a notice, or « Tout marquer comme lu ». With nothing unread, the
 * element hides itself (but not while its panel is open).
 *
 * Motion: the bar moves to the next notice every 6 s only when motion is
 * "full", and stops while it is hovered or focused (SC 2.2.2). The ticker is
 * not announced; a new warning or alert is, once, in a polite status.
 */
export class HexNotices extends LitElement {
	static properties = {
		notices: { attribute: false },
		index: { state: true },
		paused: { state: true },
		status: { state: true },
		open: { state: true }
	};

	static styles = css`
		:host {
			display: block;
			color: var(--eria-ink, CanvasText);
			font-family: var(--eria-font, inherit);
		}
		/* Nothing unread: no bar (the status stays, to announce a new one). */
		:host([hidden]) {
			display: none;
		}
		.vh {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		button {
			font: inherit;
			color: inherit;
			cursor: pointer;
		}
		:focus-visible {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: 2px;
		}

		/* The bar */
		.bar {
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: 0.85rem;
			inline-size: 100%;
			min-block-size: 3.5rem;
			padding: 0.5rem 1rem 0.5rem 0.85rem;
			border: 1px solid var(--eria-hex-edge, GrayText);
			border-radius: 999px;
			background: color-mix(in oklab, var(--eria-hex-surface, Canvas) 92%, transparent);
			text-align: start;
			overflow: hidden;
			position: relative;
		}
		.bar:hover {
			background: var(--eria-hex-surface-hover, Canvas);
		}
		.bell {
			position: relative;
			flex: none;
			display: grid;
			place-items: center;
			color: var(--eria-accent, var(--eria-nav, CanvasText));
			font-size: 0.95rem;
		}
		.count {
			position: absolute;
			inset-block-start: -0.45rem;
			inset-inline-end: -0.6rem;
			min-inline-size: 1.15rem;
			block-size: 1.15rem;
			padding: 0 0.25rem;
			box-sizing: border-box;
			border-radius: 999px;
			background: var(--eria-accent, var(--eria-nav, CanvasText));
			color: var(--eria-bg, Canvas);
			font-size: 0.7rem;
			font-weight: 700;
			line-height: 1.15rem;
			text-align: center;
		}
		.tick {
			flex: 1;
			min-inline-size: 0;
			display: flex;
			flex-direction: column;
			gap: 0.1rem;
		}
		.tick .head {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			min-inline-size: 0;
			font-size: 0.85rem;
		}
		.tag {
			flex: none;
			font-size: 0.7rem;
			font-weight: 700;
			letter-spacing: 0.08em;
			text-transform: uppercase;
			color: var(--eria-muted, GrayText);
		}
		.title {
			font-weight: 600;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.tick .body {
			font-size: 0.8rem;
			color: var(--eria-muted, GrayText);
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
		.chev {
			flex: none;
			color: var(--eria-muted, GrayText);
		}
		.ic-warn {
			color: var(--eria-admin, var(--eria-lit, CanvasText));
		}
		.ic-alert {
			color: var(--eria-danger, CanvasText);
		}
		.prog {
			position: absolute;
			inset-inline: 0;
			inset-block-end: 0;
			block-size: 2px;
			background: var(--eria-accent, var(--eria-nav, CanvasText));
			transform-origin: left;
			opacity: 0.6;
		}

		/* The panel: a native modal dialog, full height on the side (bottom on a phone). */
		dialog {
			box-sizing: border-box;
			inset-block: 0;
			inset-inline: auto 0;
			margin: 0;
			inline-size: min(28rem, 100%);
			block-size: 100%;
			max-block-size: none;
			padding: 0;
			border: 0;
			border-inline-start: 1px solid var(--eria-hex-edge, GrayText);
			background: var(--eria-bg, Canvas);
			color: var(--eria-ink, CanvasText);
			font-family: var(--eria-font, inherit);
		}
		dialog[open] {
			display: flex;
			flex-direction: column;
		}
		dialog::backdrop {
			background: color-mix(in oklab, var(--eria-bg, Canvas) 70%, transparent);
		}
		@media (max-width: 40rem) {
			dialog {
				inset: auto 0 0 0;
				inline-size: 100%;
				max-inline-size: none;
				block-size: min(85svh, 40rem);
				border-inline-start: 0;
				border-block-start: 1px solid var(--eria-hex-edge, GrayText);
				border-radius: 1rem 1rem 0 0;
			}
		}
		.p-head {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.75rem;
			padding: max(1rem, env(safe-area-inset-top)) 1rem 0.75rem 1.25rem;
			border-block-end: 1px solid var(--eria-hex-edge, GrayText);
		}
		.p-head h2 {
			flex: 1 1 auto;
			margin: 0;
			font-size: 1.25rem;
			font-weight: 600;
		}
		.p-head h2:focus {
			outline: none;
		}
		.btn {
			white-space: nowrap;
			min-block-size: 2.75rem;
			padding: 0 1rem;
			border: 1px solid var(--eria-hex-edge, GrayText);
			border-radius: 0.5rem;
			background: var(--eria-hex-surface, Canvas);
			font-weight: 600;
		}
		.btn:disabled {
			cursor: default;
			opacity: 0.6;
		}
		ul {
			flex: 1;
			margin: 0;
			padding: 0.5rem 0;
			list-style: none;
			overflow-y: auto;
		}
		li {
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.25rem 0.85rem;
			padding: 0.85rem 1.25rem;
			border-block-end: 1px solid color-mix(in oklab, var(--eria-hex-edge, GrayText) 50%, transparent);
		}
		li .mark {
			grid-row: span 3;
			display: grid;
			place-items: center;
			inline-size: 2.25rem;
			block-size: 2.25rem;
			border-radius: 50%;
			border: 1px solid var(--eria-hex-edge, GrayText);
			font-size: 0.8rem;
			color: var(--eria-muted, GrayText);
		}
		li.warning .mark {
			border-color: var(--eria-admin, var(--eria-lit, CanvasText));
			color: var(--eria-admin, var(--eria-lit, CanvasText));
		}
		li.alert .mark {
			border-color: var(--eria-danger, CanvasText);
			color: var(--eria-danger, CanvasText);
		}
		li .meta {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.25rem 0.6rem;
		}
		li .sev {
			font-size: 0.75rem;
			font-weight: 700;
		}
		li.warning .sev {
			color: var(--eria-admin, var(--eria-lit, CanvasText));
		}
		li.alert .sev {
			color: var(--eria-danger, CanvasText);
		}
		li time {
			margin-inline-start: auto;
			font-size: 0.8rem;
			color: var(--eria-muted, GrayText);
		}
		li .dot {
			inline-size: 0.5rem;
			block-size: 0.5rem;
			border-radius: 50%;
			background: var(--eria-accent, var(--eria-nav, CanvasText));
		}
		li h3 {
			margin: 0;
			font-size: 1rem;
			font-weight: 600;
		}
		li p {
			margin: 0;
			color: var(--eria-muted, GrayText);
			overflow-wrap: anywhere;
		}
		li .btn {
			grid-column: 2;
			justify-self: start;
			margin-block-start: 0.25rem;
		}
		li .done {
			font-size: 0.8rem;
			color: var(--eria-muted, GrayText);
		}
		.empty {
			flex: 1;
			display: grid;
			place-items: center;
			margin: 0;
			color: var(--eria-muted, GrayText);
		}

		@media (prefers-reduced-motion: no-preference) {
			.bell.ring hex-icon {
				animation: hex-ring calc(5s * var(--eria-motion-time, 1)) ease-in-out infinite;
				animation-play-state: var(--eria-motion-ambient, running);
				transform-origin: 50% 10%;
			}
			.prog {
				animation: hex-prog calc(${CYCLE}s * var(--eria-motion-time, 1)) linear infinite;
				animation-play-state: var(--eria-motion-ambient, running);
			}
			/* Hovered or focused: everything holds still (SC 2.2.2). */
			.bar:hover .prog,
			.bar:focus-visible .prog,
			.bar:hover .bell hex-icon,
			.bar:focus-visible .bell hex-icon {
				animation-play-state: paused;
			}
			dialog[open] {
				animation: hex-panel-in calc(0.35s * var(--eria-motion-time, 1)) cubic-bezier(0.2, 0.8, 0.2, 1);
			}
		}
		@keyframes hex-ring {
			0%,
			86%,
			100% {
				rotate: 0deg;
			}
			88% {
				rotate: 16deg;
			}
			90% {
				rotate: -13deg;
			}
			92% {
				rotate: 9deg;
			}
			94% {
				rotate: -5deg;
			}
		}
		@keyframes hex-prog {
			from {
				scale: 0 1;
			}
			to {
				scale: 1 1;
			}
		}
		@keyframes hex-panel-in {
			from {
				opacity: 0;
				translate: 1.5rem 0;
			}
		}
		@media (forced-colors: active) {
			.count,
			li .dot,
			.prog {
				background: Highlight;
				color: HighlightText;
			}
		}
	`;

	/** From the app, newest first. */
	declare notices: Notice[];
	declare index: number;
	declare paused: boolean;
	declare status: string;
	/** The panel is open: the bar stays, even once everything is read. */
	declare open: boolean;

	#timer?: ReturnType<typeof setInterval>;
	#known = new Set<string>();

	constructor() {
		super();
		this.notices = [];
		this.index = 0;
		this.paused = false;
		this.status = '';
		this.open = false;
	}

	connectedCallback() {
		super.connectedCallback();
		this.#timer = setInterval(() => this.#next(), CYCLE * 1000);
	}

	disconnectedCallback() {
		super.disconnectedCallback();
		clearInterval(this.#timer);
	}

	/** Panel: unread first (newest first), then the read ones. */
	get #shown(): Notice[] {
		return [...this.notices.filter((n) => !n.read), ...this.notices.filter((n) => n.read)];
	}

	/** Bar: what still asks for attention, unread and not resolved. */
	get #ticker(): Notice[] {
		return this.notices.filter((n) => !n.read && !n.resolved);
	}

	#next() {
		const count = this.#ticker.length;
		if (this.paused || motion() !== 'full' || count < 2) return;
		if (this.renderRoot.querySelector('dialog')?.open) return;
		this.index = (this.index + 1) % count;
	}

	protected willUpdate(changed: PropertyValues<this>) {
		this.hidden = !this.open && !this.notices.some((n) => !n.read);
		if (!changed.has('notices')) return;
		if (this.index >= this.#ticker.length) this.index = 0;
		// A new warning or alert is announced once; the first list is not.
		const fresh = this.hasUpdated
			? this.notices.filter((n) => !this.#known.has(n.id) && !n.read && n.severity !== 'info')
			: [];
		this.notices.forEach((n) => this.#known.add(n.id));
		if (fresh.length) {
			// After the bar shows again: a status shown with its text at once is often not read
			const text = t('newNotice', { title: fresh[0].title });
			setTimeout(() => (this.status = text), 150);
			this.index = 0;
		}
	}

	/** The next notice slides in (skipped without motion). */
	protected updated(changed: PropertyValues<this>) {
		if (!changed.has('index') || changed.get('index') === undefined || motion() === 'none') return;
		this.renderRoot.querySelector('.tick')?.animate(
			[
				{ opacity: 0, translate: '0 55%' },
				{ opacity: 1, translate: '0 0' }
			],
			{ duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
		);
		const prog = this.renderRoot.querySelector<HTMLElement>('.prog');
		prog?.getAnimations().forEach((a) => (a.currentTime = 0));
	}

	#unreadText(n: number) {
		return n === 0 ? '' : n === 1 ? t('noticesUnreadOne') : t('noticesUnreadMany', { n });
	}

	#open() {
		this.renderRoot.querySelector('dialog')?.showModal();
		this.open = true;
	}

	/** Closed with nothing left unread, the bar goes: the focus moves to the
	 * page's heading instead of being lost. */
	async #closed() {
		this.open = false;
		await this.updateComplete;
		if (!this.hidden) return;
		const h1 = (this.getRootNode() as ShadowRoot | Document).querySelector<HTMLElement>('h1');
		if (h1) {
			h1.tabIndex = -1;
			h1.focus();
		}
	}

	/** Marks notices read, then keeps the focus in the panel: on the next
	 * notice's button, or on the heading once none is left. */
	async #read(ids: string[], from?: HTMLElement) {
		if (!ids.length) return;
		const buttons = [...this.renderRoot.querySelectorAll<HTMLElement>('li .btn')];
		const next = from ? (buttons[buttons.indexOf(from) + 1] ?? buttons[buttons.indexOf(from) - 1]) : undefined;
		this.dispatchEvent(new CustomEvent('eria-notices-read', { detail: { ids }, bubbles: true, composed: true }));
		await this.updateComplete;
		(next?.isConnected ? next : this.renderRoot.querySelector<HTMLElement>('#n-title'))?.focus();
	}

	#sevIcon(n: Notice) {
		return n.severity === 'info' ? nothing : html`<hex-icon aria-hidden="true" class=${n.severity === 'alert' ? 'ic-alert' : 'ic-warn'} name="warning"></hex-icon>`;
	}

	#item(n: Notice) {
		return html`<li class=${n.severity}>
			<span class="mark" aria-hidden="true"
				><hex-icon name=${n.severity === 'info' ? (n.source === 'house' ? 'home' : 'bell') : 'warning'}></hex-icon
			></span>
			<span class="meta">
				${n.read ? nothing : html`<span class="dot" aria-hidden="true"></span><span class="vh">${t('unread')},</span>`}
				<span class="tag">${t(sourceText[n.source])}</span>
				${n.severity === 'info' ? nothing : html`<span class="sev">${t(n.severity === 'alert' ? 'sevAlert' : 'sevWarning')}</span>`}
				${n.resolved ? html`<span class="done">${t('resolved')}</span>` : nothing}
				<time datetime=${n.at}>${ago(n.at)}</time>
			</span>
			<h3>${n.title}</h3>
			${n.body ? html`<p>${n.body}</p>` : nothing}
			${n.read
				? nothing
				: html`<button class="btn" @click=${(e: Event) => this.#read([n.id], e.currentTarget as HTMLElement)}>
						${t('markRead')}<span class="vh"> : ${n.title}</span>
					</button>`}
		</li>`;
	}

	protected render() {
		const shown = this.#shown;
		const ticker = this.#ticker;
		const unread = this.notices.filter((n) => !n.read).length;
		const current = ticker[this.index] ?? ticker[0];
		const name = [t('notices'), this.#unreadText(unread)].filter(Boolean).join(', ');
		return html`<button
				class="bar"
				aria-haspopup="dialog"
				@click=${() => this.#open()}
				@pointerenter=${() => (this.paused = true)}
				@pointerleave=${() => (this.paused = false)}
				@focus=${() => (this.paused = true)}
				@blur=${() => (this.paused = false)}
			>
				<span class="vh">${name}${current ? ' :' : ''}</span>
				<span class="bell ${unread ? 'ring' : ''}" aria-hidden="true"
					><hex-icon name="bell"></hex-icon>${unread ? html`<span class="count">${unread}</span>` : nothing}</span
				>
				${current
					? html`<span class="tick">
							<span class="head">
								<span class="tag" aria-hidden="true">${t(sourceText[current.source])}</span>${this.#sevIcon(current)}
								<span class="title">${current.title}</span>
							</span>
							${current.body ? html`<span class="body" aria-hidden="true">${current.body}</span>` : nothing}
						</span>`
					: html`<span class="tick" aria-hidden="true"><span class="body">${t('noticesNoneNew')}</span></span>`}
				<hex-icon class="chev" name="chevron" aria-hidden="true"></hex-icon>
				${ticker.length > 1 ? html`<span class="prog" aria-hidden="true"></span>` : nothing}
			</button>
			<p class="vh" role="status">${this.status}</p>
			<dialog aria-labelledby="n-title" @close=${() => this.#closed()}>
				<header class="p-head">
					<h2 id="n-title" tabindex="-1" autofocus>${t('notices')}</h2>
					<button class="btn" ?disabled=${!unread} @click=${() => this.#read(this.notices.filter((n) => !n.read).map((n) => n.id))}>
						${t('markAllRead')}
					</button>
					<form method="dialog"><button class="btn">${t('closePanel')}</button></form>
				</header>
				${shown.length ? html`<ul>${shown.map((n) => this.#item(n))}</ul>` : html`<p class="empty">${t('noticesNone')}</p>`}
			</dialog>`;
	}
}
