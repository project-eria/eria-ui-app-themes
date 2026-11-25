import { LitElement, css, html, nothing, unsafeCSS, messages as m, type WidgetErrorDetail } from '/_sdk/eria-widgets.js';
import { HEX_CLIP, HEX_SHAPE } from './geometry';

type Failure = { id: number; label: string; detail: string; widget: Element };

/**
 * Hex's messages of failed commands (THEMES.md, « Errors »): frosted toasts at
 * the top centre, stacked, each kept until closed; the widget that failed stays
 * marked meanwhile (HexDevice `failed`). Put once in a page type's shadow root:
 * it catches the widgets' `eria-error` there and stops it, so the app does not
 * show its own message.
 *
 * Above the petals' blur: a modal <dialog> makes the rest of the page inert and
 * covers it, so while the failing widget has one open (the petals, a detail),
 * the stack moves into that dialog, and back when it closes.
 */
export class HexToasts extends LitElement {
	static properties = { failures: { state: true } };
	declare failures: Failure[];

	#next = 0;
	#root: Node | null = null;
	#home: Node | null = null;

	static styles = css`
		:host {
			position: fixed;
			inset-block-start: max(1rem, env(safe-area-inset-top));
			inset-inline: 0;
			z-index: 20;
			margin-inline: auto;
			inline-size: min(30rem, calc(100% - 2rem));
			display: flex;
			flex-direction: column;
			gap: 0.6rem;
			pointer-events: none;
			color: var(--eria-ink, CanvasText);
			font-family: var(--eria-font, inherit);
		}
		.toast {
			pointer-events: auto;
			display: flex;
			align-items: center;
			gap: 0.9rem;
			padding: 0.85rem 0.85rem 0.85rem 1rem;
			border: 1.5px solid var(--eria-danger, CanvasText);
			border-radius: 0.9rem;
			background: var(--eria-hex-toast, Canvas);
			-webkit-backdrop-filter: var(--eria-hex-glass, none);
			backdrop-filter: var(--eria-hex-glass, none);
			box-shadow: 0 0.75rem 2rem rgb(0 0 0 / 0.45);
		}
		.mark {
			flex: none;
			display: grid;
			place-items: center;
			inline-size: 1.75rem;
			aspect-ratio: 100 / 115.47;
			background: var(--eria-danger, Mark);
			color: var(--eria-lit-ink, #11171c);
			clip-path: ${unsafeCSS(HEX_CLIP)};
			clip-path: ${unsafeCSS(HEX_SHAPE)};
			font-weight: 700;
			line-height: 1;
		}
		.text {
			flex: 1;
			min-inline-size: 0;
			overflow-wrap: anywhere;
		}
		p {
			margin: 0;
		}
		.title {
			font-weight: 700;
			font-size: 0.95rem;
		}
		.detail {
			font-size: 0.875rem;
		}
		button {
			flex: none;
			min-block-size: 2.75rem;
			padding: 0 1rem;
			border: 1.5px solid var(--eria-line, ButtonBorder);
			border-radius: 0.6rem;
			background: transparent;
			color: inherit;
			font: inherit;
			font-weight: 700;
			font-size: 0.875rem;
			cursor: pointer;
		}
		button:hover {
			background: color-mix(in oklab, var(--eria-ink, CanvasText) 8%, transparent);
		}
		button:focus-visible {
			outline: var(--eria-focus-width, 3px) solid var(--eria-focus, Highlight);
			outline-offset: 2px;
		}
		.vh {
			position: absolute;
			inline-size: 1px;
			block-size: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		@media (prefers-reduced-motion: no-preference) {
			.toast {
				animation: drop calc(220ms * var(--eria-motion-time, 1)) ease-out both;
			}
		}
		@keyframes drop {
			from {
				opacity: 0;
				translate: 0 -0.75rem;
			}
		}
		@media (forced-colors: active) {
			.toast {
				background: Canvas;
				border-color: CanvasText;
			}
		}
	`;

	constructor() {
		super();
		this.failures = [];
	}

	connectedCallback() {
		super.connectedCallback();
		// Its first place is home; moving into a dialog connects it again.
		if (this.#root) return;
		this.#root = this.getRootNode();
		this.#home = this.parentNode;
		this.#root.addEventListener('eria-error', this.#onError);
	}

	#onError = (e: Event) => {
		e.stopPropagation();
		const { label, message, type } = (e as CustomEvent<WidgetErrorDetail>).detail;
		const path = e.composedPath();
		this.#place(path);
		// A refusal: the Thing decided on this profile (AUTH-DESIGN §2.9).
		const detail = type === 'refused' ? m.access_denied() : message;
		this.failures = [...this.failures, { id: this.#next++, label, detail, widget: path[0] as Element }];
	};

	/** Into the open modal dialog of the failing widget, if any; else home. */
	#place(path: EventTarget[]) {
		let dialog: HTMLDialogElement | null = null;
		for (const n of path) {
			if (n instanceof HTMLDialogElement && n.open) dialog = n;
			else dialog = (n as Element).shadowRoot?.querySelector<HTMLDialogElement>('dialog:modal') ?? null;
			if (dialog) break;
		}
		const target = dialog ?? (this.parentNode instanceof HTMLDialogElement && this.parentNode.open ? this.parentNode : this.#home);
		if (!target || target === this.parentNode) return;
		target.appendChild(this);
		dialog?.addEventListener('close', () => this.#home?.appendChild(this), { once: true });
	}

	#dismiss(f: Failure, index: number) {
		this.failures = this.failures.filter((x) => x !== f);
		if (!this.failures.some((x) => x.widget === f.widget)) (f.widget as Element & { failed?: string }).failed = undefined;
		// Focus stays among the messages: the next one, else the previous.
		void this.updateComplete.then(() => {
			const buttons = this.renderRoot.querySelectorAll('button');
			buttons[Math.min(index, buttons.length - 1)]?.focus();
		});
	}

	protected render() {
		return this.failures.length
			? this.failures.map(
					(f, i) => html`<div class="toast" role="alert">
						<span class="mark" aria-hidden="true">!</span>
						<div class="text">
							<p class="title">${m.command_failed_title({ label: f.label })}</p>
							<p class="detail">${f.detail}</p>
						</div>
						<button @click=${() => this.#dismiss(f, i)}>${m.dismiss()}<span class="vh"> ${f.label}</span></button>
					</div>`
				)
			: nothing;
	}
}
