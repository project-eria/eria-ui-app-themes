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
		// What the app does with the settings panel's changes.
		const update = (e: Event, change: (x: ThemeElement) => ThemeElement | null) => {
			const nest = e.currentTarget as HTMLElement & { elements: ThemeElement[] };
			const id = (e as CustomEvent<{ element: string }>).detail.element;
			nest.elements = nest.elements.flatMap((x) => (x.id === id ? (change(x) ?? []) : [x]));
		};
		const set = (e: Event) =>
			update(e, (x) => {
				const { label, hidden, options } = (e as CustomEvent<{ label?: string; hidden?: boolean; options?: Record<string, unknown> }>).detail;
				const opts = { ...x.options, ...options };
				const name = label === undefined ? x.name : label.trim() || x.name;
				const values = Array.isArray(options?.choices) ? contextValues(options.choices as Parameters<typeof contextValues>[0]) : {};
				return { ...x, name, label: label ?? x.label, hidden: hidden ?? x.hidden, options: opts, spec: x.spec && { ...x.spec, props: { ...x.spec.props, label: name, options: opts, ...values } } };
			});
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
			@eria-element-set=${set}
			@eria-element-remove=${(e: Event) => update(e, () => null)}
		></hex-nest>`;
	}
};
