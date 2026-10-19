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
		}
	},
	initialGlobals: { theme: 'ardoise', scheme: 'dark' },
	decorators: [
		(story, { globals }) => {
			const root = document.documentElement;
			root.dataset.theme = globals.theme;
			// Dark is the "dark" class since lot 21 (shadcn); auto follows the system.
			const dark = globals.scheme === 'dark' || (globals.scheme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
			root.classList.toggle('dark', dark);
			root.lang = 'fr';
			root.dataset.hexAspect = 'nuit';
			return story();
		}
	],
	parameters: { layout: 'centered', a11y: { test: 'error' } }
};
export default preview;
