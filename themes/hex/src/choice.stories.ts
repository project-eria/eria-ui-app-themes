import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing } from './mock-thing';

/**
 * Choice among given values (a property with `enum`, or an array of `enum`
 * values for several at once). Activate it: the values unfold as petals; a
 * single choice folds them, a multiple one stays open (« Fermer »).
 */
const meta: Meta = { title: 'Hex/Hexagones/Choix' };
export default meta;

const modes = [
	{ value: 'confort', label: 'Confort' },
	{ value: 'eco', label: 'Éco' },
	{ value: 'horsgel', label: 'Hors-gel' },
	{ value: 'arret', label: 'Arrêt' }
];
const zones = [
	{ value: 'rdc', label: 'Rez-de-chaussée' },
	{ value: 'etage', label: 'Étage' },
	{ value: 'garage', label: 'Garage' },
	{ value: 'jardin', label: 'Jardin' },
	{ value: 'cave', label: 'Cave' }
];

export const UneValeur: StoryObj = {
	render: () =>
		html`<hex-choice
			label="Chauffage"
			icon="heat"
			category="heat"
			property="mode"
			online
			.thing=${mockThing('urn:chauffage', { mode: 'eco' })}
			.choices=${modes}
		></hex-choice>`
};

export const Plusieurs: StoryObj = {
	render: () =>
		html`<hex-choice
			label="Zones de l’alarme"
			icon="alarm"
			category="secu"
			property="zones"
			online
			multiple
			.thing=${mockThing('urn:alarme', { zones: ['rdc', 'garage'] })}
			.choices=${zones}
		></hex-choice>`
};

export const LectureSeule: StoryObj = {
	render: () =>
		html`<hex-choice
			label="Chauffage"
			icon="heat"
			category="heat"
			property="mode"
			online
			viewonly
			.thing=${mockThing('urn:chauffage', { mode: 'confort' })}
			.choices=${modes}
		></hex-choice>`
};
