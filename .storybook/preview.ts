import type { Preview } from '@storybook/web-components-vite';
import '@fontsource-variable/atkinson-hyperlegible-next';
// The --eria-* values of the app's aspects (Ardoise, Contraste), which the themes reuse.
import '../../eria-ui-app/src/app.css';
// Hex's only aspect for now (PLAN §5.6): on <html> here, on the nest in the app.
import '../themes/hex/aspects/nuit.css';

const preview: Preview = {
	globalTypes: {
		theme: {
			description: 'Aspect',
			toolbar: {
				title: 'Aspect',
				icon: 'paintbrush',
				items: [
					{ value: 'ardoise', title: 'Ardoise' },
					{ value: 'contraste', title: 'Contraste' }
				],
				dynamicTitle: true
			}
		},
		scheme: {
			description: 'Clair ou sombre',
			toolbar: {
				title: 'Schéma',
				icon: 'mirror',
				items: [
					{ value: 'auto', title: 'Auto' },
					{ value: 'light', title: 'Clair' },
					{ value: 'dark', title: 'Sombre' }
				],
				dynamicTitle: true
			}
		},
		// The terminal's display options of the app (eria-ui-app lib/display.svelte.ts).
		motion: {
			description: 'Animations (options d’affichage du terminal)',
			toolbar: {
				title: 'Animations',
				icon: 'play',
				items: [
					{ value: 'full', title: 'Toutes' },
					{ value: 'calm', title: 'Sans mouvement continu' },
					{ value: 'none', title: 'Aucune' }
				],
				dynamicTitle: true
			}
		},
		contrast: {
			description: 'Contraste élevé (options d’affichage du terminal)',
			toolbar: {
				title: 'Contraste',
				icon: 'contrast',
				items: [
					{ value: 'off', title: 'Normal' },
					{ value: 'on', title: 'Élevé' }
				],
				dynamicTitle: true
			}
		}
	},
	initialGlobals: { theme: 'ardoise', scheme: 'dark', motion: 'full', contrast: 'off' },
	decorators: [
		(story, { globals }) => {
			const root = document.documentElement;
			root.dataset.theme = globals.theme;
			// Dark is the "dark" class since lot 21 (shadcn); auto follows the system.
			const dark = globals.scheme === 'dark' || (globals.scheme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
			root.classList.toggle('dark', dark);
			root.lang = 'fr';
			root.dataset.hexAspect = 'nuit';
			root.dataset.motion = globals.motion;
			root.style.setProperty('--eria-motion-ambient', globals.motion === 'full' ? 'running' : 'paused');
			root.style.setProperty('--eria-motion-time', globals.motion === 'none' ? '0' : '1');
			root.toggleAttribute('data-contrast', globals.contrast === 'on');
			return story();
		}
	],
	parameters: {
		layout: 'centered',
		a11y: { test: 'error' },
		// Grouped by kind: page types, hexagon widgets, simple widgets, shared parts.
		options: { storySort: { order: ['Hex', ['Pages', 'Hexagones', 'Simples', 'Composants']] } }
	}
};
export default preview;
