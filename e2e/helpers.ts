import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import info from './fixtures/info.json' with { type: 'json' };
import live from './fixtures/live.json' with { type: 'json' };
import nominatim from './fixtures/nominatim.json' with { type: 'json' };

const LIVE = '**/data/trafico/parkings-ocupacion.json';
const INFO = '**/data/trafico/aparcamientos-od.json';
// Una tesela vacía de 1x1: las pruebas no dependen de los servidores de OpenStreetMap
const TILE = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=',
	'base64'
);

/** "YYYY-MM-DD HH:MM:SS" en hora de Vigo, como lo publica el Concello. */
export function vigoStamp(minutesAgo = 0): string {
	const date = new Date(Date.now() - minutesAgo * 60_000);
	return date
		.toLocaleString('sv-SE', { timeZone: 'Europe/Madrid', hour12: false })
		.replace('T', ' ');
}

export type LiveRow = (typeof live)[number];

interface MockOptions {
	/** Cambia las filas antes de servirlas (por ejemplo, para envejecer lecturas). */
	liveRows?: (rows: LiveRow[]) => LiveRow[];
	/** El servidor de ocupación falla. */
	liveFails?: boolean;
	/** Anota aquí cada búsqueda de sitios (la URL entera). */
	searches?: URL[];
	/** El buscador de sitios falla. */
	searchFails?: boolean;
}

/**
 * Sirve los datos del Concello desde fixtures y anota cualquier petición a otro sitio. Devuelve
 * la lista de hosts externos pedidos para poder comprobar la privacidad.
 */
export async function mockData(page: Page, options: MockOptions = {}): Promise<Set<string>> {
	const hosts = new Set<string>();

	await page.route(
		(url) => !['localhost', '127.0.0.1'].includes(url.hostname),
		(route) => {
			hosts.add(new URL(route.request().url()).hostname);
			return route.abort();
		}
	);
	await page.route('https://tile.openstreetmap.org/**', (route) => {
		hosts.add('tile.openstreetmap.org');
		return route.fulfill({ body: TILE, contentType: 'image/png' });
	});
	// Nominatim: «compostela» encuentra sitios; cualquier otra cosa, nada
	await page.route('https://nominatim.openstreetmap.org/**', (route) => {
		hosts.add('nominatim.openstreetmap.org');
		const url = new URL(route.request().url());
		options.searches?.push(url);
		if (options.searchFails) return route.fulfill({ status: 503, body: 'caído' });
		const query = url.searchParams.get('q')?.toLowerCase() ?? '';
		return route.fulfill({ json: query.includes('compostela') ? nominatim : [] });
	});
	await page.route(INFO, (route) => {
		hosts.add('datos.vigo.org');
		return route.fulfill({ json: info });
	});
	await page.route(LIVE, (route) => {
		hosts.add('datos.vigo.org');
		if (options.liveFails) return route.fulfill({ status: 503, body: 'caído' });
		const fresh = live.map((row) => ({ ...row, fechahora: vigoStamp() }));
		return route.fulfill({ json: options.liveRows ? options.liveRows(fresh) : fresh });
	});
	return hosts;
}

/** Abre la página con datos simulados y espera a las tarjetas. */
export async function openApp(page: Page, options: MockOptions & { path?: string } = {}) {
	const hosts = await mockData(page, options);
	const errors: string[] = [];
	page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto(options.path ?? '');
	// «Datos de las 10:05» o, en gallego, «Datos das 10:05»
	await expect(page.getByText(/^Datos d(e las?|as?) /)).toBeVisible();
	return { hosts, errors };
}

/** Revisión automática de accesibilidad (WCAG 2.x A y AA). */
export async function expectAccessible(page: Page, include?: string) {
	let builder = new AxeBuilder({ page }).withTags([
		'wcag2a',
		'wcag2aa',
		'wcag21a',
		'wcag21aa',
		'wcag22aa'
	]);
	if (include) builder = builder.include(include);
	const { violations } = await builder.analyze();
	expect(
		violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
	).toEqual([]);
}
