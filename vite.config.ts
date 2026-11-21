// Builds every theme of themes/<id>/ into dist/<id>/: one ES module (icons
// inlined) plus its theme.json, aspects/ and REPORT.md — the folder that
// eria-ui-app's scripts/pack-theme.sh packs and signs. The SDK stays
// external: the app serves it at /_sdk/eria-widgets.js.
import { copyFileSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const themes = readdirSync('themes', { withFileTypes: true })
	.filter((d) => d.isDirectory())
	.map((d) => d.name);

export default defineConfig({
	build: {
		outDir: 'dist',
		emptyOutDir: true,
		lib: {
			entry: Object.fromEntries(themes.map((id) => [`${id}/index`, `themes/${id}/src/index.ts`])),
			formats: ['es'],
			fileName: (_format, name) => `${name}.js`
		},
		rollupOptions: { external: ['/_sdk/eria-widgets.js'] }
	},
	plugins: [
		{
			name: 'eria-theme-files',
			closeBundle() {
				for (const id of themes) {
					for (const file of ['theme.json', 'REPORT.md']) {
						if (existsSync(`themes/${id}/${file}`)) copyFileSync(`themes/${id}/${file}`, `dist/${id}/${file}`);
					}
					if (existsSync(`themes/${id}/aspects`)) cpSync(`themes/${id}/aspects`, `dist/${id}/aspects`, { recursive: true });
					// The sign-in page's and the app panels' dress (CSS only), and the pictures they draw.
					for (const css of ['login.css', 'panels.css']) {
						if (existsSync(`themes/${id}/${css}`)) copyFileSync(`themes/${id}/${css}`, `dist/${id}/${css}`);
					}
					if (existsSync(`themes/${id}/logo`)) cpSync(`themes/${id}/logo`, `dist/${id}/logo`, { recursive: true });
				}
			}
		}
	],
	test: { include: ['themes/**/*.test.ts'] }
});
