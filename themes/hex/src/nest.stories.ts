import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html, type ThemeElement } from '/_sdk/eria-widgets.js';
import './index';
import { mockThing, toggle } from './mock-thing';

/**
 * The nest as the app gives it its page (THEMES.md): elements with the widget
 * the app picked, the cell each one chose (`cell`), the session. Reload (R) to
 * replay the entrance. "Modification": the page editor's mode — choose an
 * element, then a cell; the story moves it as the app would.
 */
const meta: Meta = { title: 'Hex/Pages/Nid', parameters: { layout: 'fullscreen' } };
export default meta;

const el = (id: string, name: string, tag: string, props: Record<string, unknown>, options: Record<string, unknown> = {}): ThemeElement => ({
	id,
	type: 'service',
	name,
	status: 'ok',
	options: { cell: null, category: '', icon: '', page: '', ...options },
	spec: { tag, props: { label: name, online: true, ...props, options: { category: '', icon: '', ...options } } }
});

/** The contexts' values after the element's edits, as the app gives them (`choices`, `choiceRows`). */
const contextValues = (edits: { value: string; label?: string; hidden?: boolean; icon?: string }[]) => {
	const all = [
		{ value: 'away', label: 'Absents' },
		{ value: 'guests', label: 'Invités' },
		{ value: 'party', label: 'Soirée' }
	];
	const rows = [...edits, ...all.filter((c) => !edits.some((e) => e.value === c.value)).map((c) => ({ value: c.value }))].map((e) => ({
		value: e.value,
		label: all.find((c) => c.value === e.value)!.label,
		name: 'label' in e ? (e.label ?? '') : '',
		hidden: 'hidden' in e ? !!e.hidden : false,
		icon: 'icon' in e ? (e.icon ?? '') : ''
	}));
	return { choiceRows: rows, choices: rows.filter((r) => !r.hidden).map((r) => ({ value: r.value, label: r.name || r.label, ...(r.icon ? { icon: r.icon } : {}) })) };
};

const elements = (): ThemeElement[] => [
	el('salon', 'Salon', 'hex-light', { thing: mockThing('urn:a', { on: true }, { toggle }) }, { cell: [1, 0] }),
	el('cuisine', 'Cuisine', 'hex-light', { thing: mockThing('urn:b', { on: false }, { toggle }) }, { cell: [1, -1] }),
	el('chaudiere', 'Chaudière', 'hex-switch', { thing: mockThing('urn:c', { on: true }, { toggle }), viewonly: true }, { cell: [0, -1], category: 'heat', icon: 'heat' }),
	el('volets', 'Volets', 'hex-shutter', { thing: mockThing('urn:d', { open: false }, {}) }, { cell: [-1, 0] }),
	el('alarme', 'Alarme', 'hex-switch', { thing: mockThing('urn:e', { on: true }, { toggle }) }, { category: 'secu', icon: 'alarm' }),
	{ ...el('etage', 'Étage', 'hex-nav', {}, { page: 'etage' }), type: 'app' },
	el('contextes', 'Contextes', 'hex-choice', {
		property: 'chosen',
		multiple: true,
		can: { read: ['chosen', 'actives'] },
		thing: mockThing('urn:contexts', { chosen: ['guests'], actives: ['guests', 'away'] }),
		...contextValues([])
	}, { category: 'mood', icon: 'mood' }),
	{ id: 'disparu', type: 'service', name: 'Lampe disparue', status: 'missing', options: {}, reason: 'missing' }
];

const session = { signedIn: true, name: 'Cédric', level: 0 };

export const Connecte: StoryObj = {
	render: () => html`<hex-nest data-hex-aspect="nuit" .page=${{ id: 'rdc', title: 'Rez-de-chaussée' }} .elements=${elements()} .session=${session}></hex-nest>`
};

export const NonConnecte: StoryObj = {
	render: () =>
		html`<hex-nest data-hex-aspect="nuit" .page=${{ id: 'rdc', title: 'Rez-de-chaussée' }} .elements=${elements()} .session=${{ signedIn: false, name: '', level: 9 }}></hex-nest>`
};

export const Modification: StoryObj = {
	render: () => {
		const items = elements();
		// What the app does with eria-place: save the cell in the element's options.
		const move = (e: Event) => {
			const { element, cell } = (e as CustomEvent<{ element: string; cell: [number, number] }>).detail;
			const nest = e.currentTarget as HTMLElement & { elements: ThemeElement[] };
			nest.elements = nest.elements.map((x) => (x.id === element ? { ...x, options: { ...x.options, cell } } : x));
		};
		return html`<hex-nest
			data-hex-aspect="nuit"
			editing
			.page=${{ id: 'rdc', title: 'Rez-de-chaussée' }}
			.pages=${[
				{ id: 'rdc', title: 'Rez-de-chaussée' },
				{ id: 'etage', title: 'Étage' },
				{ id: 'jardin', title: 'Jardin' }
			]}
			.elements=${items}
			.session=${session}
			@eria-place=${move}
		></hex-nest>`;
	}
};

/** The design's worked example (CONTEXT-PAGES-DESIGN §2.3): elements with the rules they appear in,
 * no pin; switch the rule: elements never shown together share a cell, the grid keeps its size. */
const byContext = (): ThemeElement[] => {
	const light = (id: string, name: string, rules?: string[]): ThemeElement => ({ ...el(id, name, 'hex-light', { thing: mockThing(`urn:${id}`, { on: false }, { toggle }) }), ...(rules ? { rules } : {}) });
	return [
		light('alarme', 'Alarme'),
		light('chauffage', 'Chauffage'),
		light('volets', 'Volets', ['morning', 'evening', 'guests']),
		light('cuisine', 'Lumières cuisine', ['morning']),
		light('ambiance', 'Ambiance', ['evening', 'guests']),
		light('meteo', 'Météo', ['morning']),
		light('scene', 'Scène', ['evening']),
		light('cameras', 'Caméras', ['away']),
		light('portail', 'Portail', ['away']),
		light('simulation', 'Simulation', ['away']),
		light('media', 'Média', ['evening']),
		light('veilleuse', 'Veilleuse', ['night']),
		light('eteindre', 'Tout éteindre', ['night'])
	];
};

export const ParContexte: StoryObj<{ rule: string }> = {
	name: 'Par contexte (règles)',
	args: { rule: 'evening' },
	argTypes: { rule: { control: 'inline-radio', options: ['default', 'morning', 'evening', 'guests', 'away', 'night'] } },
	render: (a) =>
		html`<hex-nest data-hex-aspect="nuit" .page=${{ id: 'maison', title: 'Maison' }} .elements=${byContext()} .rule=${a.rule} .session=${session}></hex-nest>`
};

/** More elements under a rule than three rings hold: the last ones go into « +n », which opens a nest. */
export const PlusN: StoryObj = {
	name: 'Par contexte · « +n »',
	render: () => {
		const many = Array.from({ length: 40 }, (_, i) => ({ ...el(`l${i}`, `Lampe ${i + 1}`, 'hex-light', { thing: mockThing(`urn:l${i}`, { on: false }, { toggle }) }), rules: ['evening'] }));
		return html`<hex-nest data-hex-aspect="nuit" .page=${{ id: 'maison', title: 'Maison' }} .elements=${many} .rule=${'evening'} .session=${session}></hex-nest>`;
	}
};

/** Incident (an unresolved alert): its cause at the centre, a banner, and only the elements the page put
 * under « Incident » around (couper, voir, prévenir, fausse alerte). */
export const Incident: StoryObj = {
	name: 'Par contexte · Incident',
	render: () => {
		const action = (id: string, name: string): ThemeElement => ({ ...el(id, name, 'hex-switch', { thing: mockThing(`urn:${id}`, { on: false }, { toggle }) }), rules: ['incident'] });
		const items = [...byContext(), action('sirene', 'Couper la sirène'), action('voir', 'Voir la caméra'), action('prevenir', 'Prévenir'), action('fausse', 'Fausse alerte')];
		return html`<hex-nest
			data-hex-aspect="nuit"
			.page=${{ id: 'maison', title: 'Maison' }}
			.elements=${items}
			.rule=${'incident'}
			.incident=${{ notice: '3', title: 'Intrusion', body: 'Salon', at: '2026-11-26T22:14:00+01:00' }}
			.session=${session}
		></hex-nest>`;
	}
};
