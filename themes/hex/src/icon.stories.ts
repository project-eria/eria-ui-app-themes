import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';

import { iconNames as NAMES } from './index';

const meta: Meta = { title: 'Hex/Composants/Icônes', component: 'hex-icon' };
export default meta;

/** One SVG file per icon (themes/hex/icons), painted in the current color. */
export const Toutes: StoryObj = {
	render: () =>
		html`<ul style="display:grid;grid-template-columns:repeat(6,6rem);gap:1rem;list-style:none;padding:0;color:var(--eria-ink)">
			${NAMES.map(
				(n) =>
					html`<li style="display:grid;justify-items:center;gap:.4rem;font-size:.85rem">
						<hex-icon name=${n} style="font-size:1.6rem"></hex-icon>${n}
					</li>`
			)}
		</ul>`
};
