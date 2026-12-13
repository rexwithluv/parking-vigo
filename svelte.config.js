import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: undefined,
			precompress: false,
			strict: true
		}),
		alias: {
			'@/*': './src/lib/'
		},
		// Subruta donde se publica: vacía en local (`npm run dev`); la imagen Docker compila con
		// BASE_PATH=/parking-vigo para servirse en rexwithluv.dev/parking-vigo.
		paths: { base: process.env.BASE_PATH ?? '', relative: false }
	},
	compilerOptions: { runes: true }
};

export default config;
