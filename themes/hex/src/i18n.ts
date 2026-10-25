// Texts of the Hex theme. Shared words (on/off of a light, details…) come from
// the app's messages through the SDK, so Hex says "Allumée" like the rest of the UI.
import { getLocale, messages } from '/_sdk/eria-widgets.js';

const texts = {
	fr: {
		on: 'Marche',
		off: 'Arrêt',
		offline: 'Hors ligne',
		login: 'Se connecter',
		fullAccess: 'Accès complet',
		signOut: 'Se déconnecter',
		move: 'Déplacer {name}',
		freeCell: 'Case libre, anneau {n}',
		addHere: 'Ajouter dans cette case, anneau {n}',
		chosen: '« {name} » choisi : choisissez sa case.',
		placed: '« {name} » placé dans l’anneau {n}.',
		swapped: '« {a} » et « {b} » échangés.',
		editHint: 'Choisissez un élément, puis sa case ; une case libre seule ajoute un élément. Échap annule.',
		unshown: 'Non affiché',
		missing: 'Introuvable',
		back: 'Retour',
		state: 'État',
		turnOn: 'Allumer',
		turnOff: 'Éteindre',
		activate: 'Activer',
		deactivate: 'Désactiver',
		rooms: 'Pièces',
		open: 'Ouvrir',
		half: 'Mi-hauteur',
		close: 'Fermer',
		stop: 'Stop',
		openVerb: 'ouvrir',
		closeVerb: 'fermer',
		speed: 'Vitesse',
		speedN: 'Vitesse {n}',
		boost: 'Boost 30 min',
		boostLeft: '{n} min restantes',
		humidity: 'Humidité intérieure {n} %',
		filter: 'Filtre : remplacement dans {n} jours',
		consumption: 'Consommation',
		powerTrend: 'Dernières mesures : de {min} à {max}, actuellement {now}',
		groupOne: '1 page',
		groupMany: '{n} pages',
		groupEmpty: 'Aucune page'
	},
	en: {
		on: 'On',
		off: 'Off',
		offline: 'Offline',
		login: 'Sign in',
		fullAccess: 'Full access',
		signOut: 'Sign out',
		move: 'Move {name}',
		freeCell: 'Free cell, ring {n}',
		addHere: 'Add in this cell, ring {n}',
		chosen: '“{name}” chosen: choose its cell.',
		placed: '“{name}” placed in ring {n}.',
		swapped: '“{a}” and “{b}” swapped.',
		editHint: 'Choose an element, then its cell; a free cell alone adds one. Escape cancels.',
		unshown: 'Not shown',
		missing: 'Not found',
		back: 'Back',
		state: 'State',
		turnOn: 'Turn on',
		turnOff: 'Turn off',
		activate: 'Activate',
		deactivate: 'Deactivate',
		rooms: 'Rooms',
		open: 'Open',
		half: 'Half way',
		close: 'Close',
		stop: 'Stop',
		openVerb: 'open',
		closeVerb: 'close',
		speed: 'Speed',
		speedN: 'Speed {n}',
		boost: 'Boost 30 min',
		boostLeft: '{n} min left',
		humidity: 'Indoor humidity {n} %',
		filter: 'Filter: replace in {n} days',
		consumption: 'Consumption',
		powerTrend: 'Latest readings: from {min} to {max}, now {now}',
		groupOne: '1 page',
		groupMany: '{n} pages',
		groupEmpty: 'No page'
	}
};

export type TextKey = keyof (typeof texts)['fr'];

/** A text of the theme in the app's language (French when unknown); `{name}` is replaced by params. */
export const t = (key: TextKey, params: Record<string, string | number> = {}): string =>
	(texts[getLocale() as keyof typeof texts] ?? texts.fr)[key].replace(/\{(\w+)\}/g, (_, k: string) => String(params[k] ?? ''));

export { messages as m };
