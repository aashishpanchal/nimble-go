import {defineConfig} from 'vite';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import wails from '@wailsio/runtime/plugins/vite';
import react, {reactCompilerPreset} from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
	server: {
		host: '127.0.0.1',
		port: Number(process.env.WAILS_VITE_PORT) || 9245,
		strictPort: true,
	},
	devtools: {
		// Remove this `apply` property to enable devtools for build as well
		apply: 'serve',
	},
	build: {
		rolldownOptions: {
			output: {
				codeSplitting: {
					groups: [
						{
							name: 'react-vendor',
							test: /node_modules[\\/](react|react-dom|scheduler|wouter)/,
							priority: 20,
						},
						{
							name: 'ui-vendor',
							test: /node_modules[\\/](@base-ui|lucide-react|@tanstack)/,
							priority: 15,
						},
						{
							name: 'markdown-syntax',
							test: /node_modules[\\/](refractor|prismjs)/,
							priority: 15,
							maxSize: 400_000,
						},
						{
							name: 'markdown-vendor',
							test: /node_modules[\\/](@uiw|remark|rehype|unified|micromark|mdast|hast|unist|vfile)/,
							priority: 10,
						},
					],
				},
			},
		},
	},
	plugins: [
		tailwindcss(),
		react(),
		babel({
			presets: [
				reactCompilerPreset({
					target: '19',
				}),
			],
		}),
		wails('./bindings'),
	],
});
