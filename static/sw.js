// La app ya no usa service worker (ver la ocupación de hace horas sin conexión confunde más que
// ayuda). Este fichero solo existe para retirar el que pudiera quedar de versiones antiguas:
// se borra a sí mismo y sus cachés, y recarga las pestañas abiertas.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(keys.map((key) => caches.delete(key)));
			await self.registration.unregister();
			const clients = await self.clients.matchAll({ type: 'window' });
			clients.forEach((client) => client.navigate(client.url));
		})()
	);
});
