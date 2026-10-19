// Storybook: the themes run on the SDK built by the app (pnpm sdk), as in production.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const app = fileURLToPath(new URL('../../eria-ui-app/', import.meta.url));

export default defineConfig({
	resolve: { alias: { '/_sdk/eria-widgets.js': `${app}static/sdk/eria-widgets.js` } },
	server: { fs: { allow: ['..', app] } }
});
