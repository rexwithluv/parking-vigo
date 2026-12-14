import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: adapter({ pages: 'build', assets: 'build', strict: true }),
			// Subruta donde se publica: vacía en local (`npm run dev`); la imagen Docker compila con
			// BASE_PATH=/parking-vigo para servirse en rexwithluv.dev/parking-vigo.
			paths: { base: (process.env.BASE_PATH ?? '') as '' | `/${string}`, relative: false },
			compilerOptions: { runes: true }
		})
	],
	test: {
		include: ['src/**/*.test.ts']
	}
});
