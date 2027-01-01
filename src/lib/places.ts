import { distanceMeters, type Position } from './parkings.ts';

/**
 * Buscar un sitio de Vigo para ordenar los parkings por cercanía a él. La búsqueda la hace
 * Nominatim, el buscador de OpenStreetMap: recibe el texto buscado (nunca la ubicación). Su
 * política de uso no permite buscar mientras se escribe, así que solo se busca al enviar.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
export interface Place extends Position {
	name: string;
	/** Barrio o zona, para distinguir sitios con el mismo nombre */
	detail: string;
}

export interface NominatimResult {
	lat: string;
	lon: string;
	name?: string;
	display_name: string;
}

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
// Término municipal de Vigo, con algo de margen (oeste, norte, este, sur)
const VIGO_VIEWBOX = '-8.84,42.29,-8.60,42.13';
const MAX_RESULTS = 5;
// Resultados a menos de esto son el mismo sitio (la plaza y la calle que la rodea, por ejemplo)
const SAME_PLACE_METERS = 150;

// Lo que sobra al final de display_name: todo está en Vigo
const COMMON_PARTS = new Set(['vigo', 'pontevedra', 'galicia', 'españa', 'spain']);

export function parsePlaces(results: NominatimResult[]): Place[] {
	const places: Place[] = [];
	for (const result of results) {
		const lat = Number(result.lat);
		const lon = Number(result.lon);
		if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

		const parts = result.display_name.split(',').map((part) => part.trim());
		const name = result.name?.trim() || parts[0];
		if (!name) continue;
		const detail = parts
			.slice(1)
			.filter((part) => !COMMON_PARTS.has(part.toLowerCase()) && !/^\d{5}$/.test(part))
			.join(', ');

		const place = { name, detail, lat, lon };
		if (places.some((other) => distanceMeters(other, place) < SAME_PLACE_METERS)) continue;
		places.push(place);
		if (places.length === MAX_RESULTS) break;
	}
	return places;
}

export function searchUrl(query: string, lang: 'es' | 'gl'): string {
	const params = new URLSearchParams({
		q: query,
		format: 'jsonv2',
		limit: '10',
		viewbox: VIGO_VIEWBOX,
		bounded: '1',
		countrycodes: 'es',
		'accept-language': lang === 'gl' ? 'gl,es' : 'es'
	});
	return `${SEARCH_URL}?${params}`;
}

// Misma búsqueda, misma respuesta: no se vuelve a pedir
const cache = new Map<string, Place[]>();

export async function searchPlaces(
	query: string,
	lang: 'es' | 'gl',
	signal?: AbortSignal
): Promise<Place[]> {
	const url = searchUrl(query.trim(), lang);
	const cached = cache.get(url);
	if (cached) return cached;
	const response = await fetch(url, { signal });
	if (!response.ok) throw new Error(`Nominatim respondió ${response.status}`);
	const data: unknown = await response.json();
	if (!Array.isArray(data)) throw new Error('Nominatim no devolvió una lista');
	const places = parsePlaces(data as NominatimResult[]);
	cache.set(url, places);
	return places;
}
