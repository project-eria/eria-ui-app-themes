import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import { openDetail } from './detail-play';
import './index';
import { mockThing, type MockAction } from './mock-thing';

interface Args {
	label: string;
	speed: number;
	boost: boolean;
	viewonly: boolean;
}

const actions: Record<string, MockAction> = {
	setSpeed: (_v, input) => ({ speed: input, boost: false }),
	toggleBoost: (v) => ({ boost: !v.boost, boostRemaining: 30 })
};

/** Provisional property and action names (no ERIA capability yet): see fan.ts. */
const meta: Meta<Args> = {
	title: 'Hex/Hexagones/VMC',
	component: 'hex-fan',
	args: { label: 'VMC', speed: 2, boost: false, viewonly: false },
	render: (a) =>
		html`<hex-fan
			.thing=${mockThing(
				'urn:eria:demo:vmc',
				{ speed: a.speed, boost: a.boost, boostRemaining: 30, humidity: 48, filterDays: 12 },
				actions,
				{ delay: 120 }
			)}
			label=${a.label}
			details
			?viewonly=${a.viewonly}
		></hex-fan>`
};
export default meta;
type Story = StoryObj<Args>;

export const Tuile: Story = {};
/** Full-screen detail: speeds 1–4, Boost 30 min, humidity, filter. */
export const Detail: Story = { play: ({ canvasElement }) => openDetail(canvasElement, 'hex-fan') };
export const DetailBoost: Story = { args: { boost: true }, play: ({ canvasElement }) => openDetail(canvasElement, 'hex-fan') };
