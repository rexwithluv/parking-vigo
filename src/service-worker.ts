/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/// <reference types="@sveltejs/kit" />

// Service worker de SvelteKit: conoce la subruta (/parking-vigo) y los ficheros de cada versión.
//  - La app (HTML, JS, CSS, iconos) se guarda al instalar: abre aunque no haya conexión.
//  - Los datos del Concello van siempre a la red; si no hay, se usa la última respuesta guardada
//    (la página avisa de que son antiguos por la hora de la lectura).
import { base, build, files, version } from '$service-worker';

const sw = self as unknown as ServiceWorkerGlobalScope;

const APP_CACHE = `app-${version}`;
const DATA_CACHE = 'data';
const APP_FILES = [...build, ...files, `${base}/`];
const DATA_HOST = 'datos.vigo.org';

sw.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(APP_CACHE)
			.then((cache) => cache.addAll(APP_FILES))
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(
					keys
						.filter((key) => key !== APP_CACHE && key !== DATA_CACHE)
						.map((key) => caches.delete(key))
				)
			)
			.then(() => sw.clients.claim())
	);
});

async function networkFirst(request: Request, cacheName: string): Promise<Response> {
	const cache = await caches.open(cacheName);
	try {
		const response = await fetch(request);
		if (response.ok) cache.put(request, response.clone());
		return response;
	} catch (error) {
		const cached = await cache.match(request, { ignoreSearch: true });
		if (cached) return cached;
		throw error;
	}
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);

	if (url.hostname === DATA_HOST) {
		event.respondWith(networkFirst(request, DATA_CACHE));
		return;
	}

	if (url.origin !== sw.location.origin || !url.pathname.startsWith(`${base}/`)) return;

	// La página: de la red (así se ve enseguida una versión nueva), y si no hay, la guardada
	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request).catch(async () => (await caches.match(`${base}/`)) ?? Response.error())
		);
		return;
	}

	// Ficheros de la app: siempre de la caché de esta versión
	if (APP_FILES.includes(url.pathname)) {
		event.respondWith(
			caches
				.open(APP_CACHE)
				.then(async (cache) => (await cache.match(url.pathname)) ?? fetch(request))
		);
		return;
	}
});
