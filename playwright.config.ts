import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de extremo a extremo contra la web ya compilada con la ruta /parking-vigo, como en
 * producción. En el CI se apuntan a la imagen Docker (E2E_BASE_URL); en local se levanta
 * `vite preview` sobre build/ (`npm run test:e2e` compila antes).
 */
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:4173/parking-vigo/';

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['list']] : 'list',
	use: {
		baseURL,
		// El móvil es el uso principal. Hora de Vigo, que es como llegan las fechas del Concello.
		...devices['Pixel 7'],
		locale: 'es-ES',
		timezoneId: 'Europe/Madrid',
		trace: 'off',
		launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : undefined
	},
	webServer: process.env.E2E_BASE_URL
		? undefined
		: {
				command: 'npx vite preview --port 4173 --strictPort',
				url: baseURL,
				env: { BASE_PATH: '/parking-vigo' },
				reuseExistingServer: !process.env.CI
			}
});
