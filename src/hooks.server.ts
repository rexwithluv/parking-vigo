import type { Handle } from '@sveltejs/kit/hooks';

// El atributo lang del documento según la ruta: /gl/ en gallego, el resto en castellano
export const handle: Handle = ({ event, resolve }) => {
	const lang = event.params.lang === 'gl' ? 'gl-ES' : 'es-ES';
	return resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', lang) });
};
