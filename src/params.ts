import { defineParams } from '@sveltejs/kit/params';

// /gl/ es la versión en gallego; sin prefijo, castellano
export const params = defineParams({
	lang: (param) => (param === 'gl' ? 'gl' : undefined)
});
