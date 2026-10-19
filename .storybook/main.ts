import type { StorybookConfig } from '@storybook/web-components-vite';

const config: StorybookConfig = {
	stories: ['../themes/*/src/**/*.stories.ts'],
	addons: ['@storybook/addon-a11y'],
	framework: {
		name: '@storybook/web-components-vite',
		options: { builder: { viteConfigPath: '.storybook/vite.config.ts' } }
	}
};
export default config;
