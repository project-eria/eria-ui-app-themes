import { css, html, nothing } from '/_sdk/eria-widgets.js';
import { HexCamera } from './camera';
import { t } from './i18n';
import { chevron, pageLink, sideProperties, sideStyles, type SideAlign, type SideShape } from './side';

/**
 * A camera beside the nest: its live picture in 16:9, its name below. Opens
 * the same full-screen detail as the camera of the nest, or a page. On a
 * phone it keeps its picture, across the screen (`across`).
 */
export class HexSideCamera extends HexCamera {
	static side = true;
	static across = true;
	/** Not a cell of the nest. */
	static cells = 1;

	static properties = { ...HexCamera.properties, ...sideProperties };

	static styles = [
		...HexCamera.styles,
		sideStyles,
		css`
			:host {
				inline-size: 100%;
				aspect-ratio: auto;
			}
			.open {
				inline-size: 100%;
			}
			.open:disabled {
				cursor: default;
			}
			.col {
				align-items: stretch;
			}
			:host([framed]) .col {
				padding: 0 0 0.6rem;
				overflow: hidden;
			}
			:host([framed]) .cap {
				padding-inline: 0.875rem;
			}
			.picture {
				position: relative;
				display: block;
				aspect-ratio: 16 / 9;
				border-radius: 0.75rem;
				overflow: hidden;
				background: var(--eria-hex-surface, Canvas);
				box-shadow: inset 0 0 0 1px var(--eria-hex-edge, GrayText);
			}
			:host([framed]) .picture {
				border-radius: 0;
				box-shadow: none;
			}
			/* A detection (Attention): an outline, besides its name. */
			.picture.detected {
				outline: 3px solid var(--eria-warn, Mark);
				outline-offset: -3px;
			}
			.picture .live,
			.picture .tag {
				position: absolute;
				inset-block-start: 0.5rem;
				padding: 0.05rem 0.5rem;
				border-radius: 999px;
				font-size: 0.78rem;
				font-weight: 600;
			}
			.picture .live {
				inset-inline-start: 0.5rem;
				background: rgb(11 15 26 / 0.8);
			}
			.picture .tag {
				inset-inline-end: 0.5rem;
			}
		`
	];

	declare shape: SideShape;
	declare align: SideAlign;
	declare framed: boolean;
	declare page: string;

	constructor() {
		super();
		this.shape = 'auto';
		this.align = 'start';
		this.framed = false;
		this.page = '';
	}

	protected render() {
		const { denied, image, state } = this.look();
		const opens = this.page || !denied;
		const content = html`<span class="col">
			<span class="picture ${this.detected ? 'detected' : ''} ${this.online ? '' : 'offline'}">
				${image ? html`<img class="shot" src=${image} alt="" />` : html`<span class="waiting">${state}</span>`}
				${image ? html`<span class="live">${this.online ? t('live') : state}</span>` : nothing}
				${this.detected ? html`<span class="tag" aria-hidden="true">${this.detected}</span>` : nothing}
			</span>
			<span class="cap">${this.label}<span class="vh">, ${t('camera')}</span>${opens ? chevron() : nothing}</span>
		</span>`;
		return html`${this.page
				? pageLink(this, this.page, content)
				: denied
					? content
					: html`<button class="open" aria-haspopup="dialog" @click=${() => this.openFull()}>${content}</button>`}
			<span class="vh" role="status">${this.announce}</span>
			${this.renderDetail()}`;
	}
}
