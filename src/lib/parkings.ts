// Datos abiertos del Concello de Vigo (https://datos.vigo.org)
export const LIVE_URL = 'https://datos.vigo.org/data/trafico/parkings-ocupacion.json';
export const INFO_URL = 'https://datos.vigo.org/data/trafico/aparcamientos-od.json';

/** Ocupación en tiempo real (solo unos pocos parkings la publican). */
export interface LiveParkingDto {
	id: number;
	id_parking: number;
	nombre: string;
	fechahora: string;
	plazaslibres: number;
	totalplazas: number;
	ocupacion: number;
	lat: number;
	lon: number;
}

/** Listado general de parkings, con dirección y contacto pero sin ocupación. */
export interface ParkingInfoDto {
	id: number;
	nombre: string;
	lat: number;
	lon: number;
	calle?: string;
	numero?: number | string;
	codigo_postal?: string;
	barrio?: string;
	parroquia?: string;
	telefono?: string;
	web?: string;
}

export interface LiveData {
	free: number;
	total: number;
	/** Porcentaje 0-100 */
	occupancy: number;
	updatedAt: Date | null;
}

export interface Parking {
	id: number;
	name: string;
	lat: number;
	lon: number;
	address: string | null;
	phone: string | null;
	web: string | null;
	live: LiveData | null;
}

export type Level = 'free' | 'busy' | 'almost-full' | 'full' | 'unknown';

/**
 * Las fechas llegan como "2026-12-13 23:13:00", en hora de Vigo y sin zona. `new Date()` no
 * entiende ese formato en Safari, así que se pasa a ISO ("2026-12-13T23:13:00", hora local).
 */
export function parseApiDate(value: unknown): Date | null {
	if (typeof value !== 'string') return null;
	const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}(?::\d{2})?)$/);
	if (!match) return null;
	const date = new Date(`${match[1]}T${match[2]}`);
	return isNaN(date.getTime()) ? null : date;
}

function text(value: unknown): string | null {
	if (value === undefined || value === null) return null;
	const s = String(value).trim();
	return s === '' ? null : s;
}

function isFiniteNumber(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value);
}

// Palabras que van en minúscula dentro de un nombre de calle (salvo al principio)
const LOWER_WORDS = new Set([
	'de',
	'del',
	'la',
	'las',
	'los',
	'el',
	'da',
	'do',
	'das',
	'dos',
	'y',
	'e'
]);

function capitalize(s: string): string {
	return s
		.toLocaleLowerCase('es-ES')
		.replace(/(^|[\s(/-])(\p{L}+)/gu, (match, sep: string, word: string, offset: number) =>
			offset > 0 && LOWER_WORDS.has(word) ? match : sep + word[0].toUpperCase() + word.slice(1)
		);
}

// Tipos de vía que el Concello abrevia
const STREET_TYPES: Record<string, string> = { avda: 'Avenida', rua: 'Rúa', srua: 'Rúa' };

// Palabras que el Concello publica sin tilde. Solo nombres propios inequívocos de las calles de
// Vigo, para no poner tildes donde no van.
const ACCENTS: Record<string, string> = {
	america: 'América',
	barbon: 'Barbón',
	barcena: 'Bárcena',
	canovas: 'Cánovas',
	colon: 'Colón',
	estacion: 'Estación',
	garcia: 'García',
	mexico: 'México',
	rios: 'Ríos',
	rosalia: 'Rosalía',
	travesia: 'Travesía',
	urzaiz: 'Urzáiz',
	velazquez: 'Velázquez',
	via: 'Vía'
};

/**
 * Las calles llegan en mayúsculas, sin tildes y con el artículo al final ("RUA GROVE (O)"). Se
 * dejan como se escriben: "Rúa O Grove, 1, 36209".
 */
export function formatAddress(info: ParkingInfoDto): string | null {
	const raw = text(info.calle);
	if (!raw) return null;

	let street = raw.replace(/\s+/g, ' ');
	// El artículo entre paréntesis va delante del nombre: "RUA GROVE (O)" -> "RUA O GROVE"
	street = street.replace(/^(\S+) (.+?) \((\p{L}+)\)$/u, '$1 $3 $2');
	// Tipo de vía repetido: "PRAZA PRAZA DO REI"
	street = street.replace(/^(\S+) \1\b/i, '$1');

	const words = capitalize(street).split(' ');
	const type = STREET_TYPES[words[0].toLocaleLowerCase('es-ES')];
	if (type) words[0] = type;
	const address = words
		.map((word, i) => (i > 0 && ACCENTS[word.toLocaleLowerCase('es-ES')]) || word)
		.join(' ');

	const parts = [address];
	const number = text(info.numero);
	if (number && number !== '0') parts.push(number);
	const cp = text(info.codigo_postal);
	if (cp) parts.push(cp);
	return parts.join(', ');
}

export function normalizeWeb(web: unknown): string | null {
	const s = text(web);
	if (!s) return null;
	return /^https?:\/\//i.test(s) ? s : `https://${s}`;
}

function toLive(dto: LiveParkingDto): LiveData | null {
	if (!isFiniteNumber(dto.plazaslibres) || !isFiniteNumber(dto.totalplazas)) return null;
	const total = Math.max(0, dto.totalplazas);
	const free = Math.min(Math.max(0, dto.plazaslibres), total);
	const occupancy = isFiniteNumber(dto.ocupacion)
		? Math.min(Math.max(Math.round(dto.ocupacion), 0), 100)
		: total > 0
			? Math.round(((total - free) / total) * 100)
			: 0;
	return { free, total, occupancy, updatedAt: parseApiDate(dto.fechahora) };
}

/**
 * Junta los dos conjuntos de datos: el `id_parking` de la ocupación es el `id` del listado
 * general, así que cada parking sale una sola vez y con su dirección y contacto.
 */
export function mergeParkings(live: LiveParkingDto[], info: ParkingInfoDto[]): Parking[] {
	const byId = new Map<number, Parking>();

	for (const i of info) {
		if (!isFiniteNumber(i.id) || byId.has(i.id)) continue;
		byId.set(i.id, {
			id: i.id,
			name: text(i.nombre) ?? 'Parking sin nombre',
			lat: i.lat,
			lon: i.lon,
			address: formatAddress(i),
			phone: text(i.telefono),
			web: normalizeWeb(i.web),
			live: null
		});
	}

	for (const l of live) {
		const id = isFiniteNumber(l.id_parking) ? l.id_parking : null;
		const data = toLive(l);
		const existing = id !== null ? byId.get(id) : undefined;
		if (existing) {
			// El nombre del feed en tiempo real es más claro ("Parking Urzáiz" frente a "Urzáiz")
			existing.name = text(l.nombre) ?? existing.name;
			existing.live = data;
		} else {
			const key = id ?? -(byId.size + 1);
			byId.set(key, {
				id: key,
				name: text(l.nombre) ?? 'Parking sin nombre',
				lat: l.lat,
				lon: l.lon,
				address: null,
				phone: null,
				web: null,
				live: data
			});
		}
	}

	const parkings = [...byId.values()];
	dropFrozenReadings(parkings);
	return parkings;
}

/**
 * Horas por detrás de la lectura más reciente a partir de las que un parking se trata como «sin
 * datos». Si uno deja de publicar pero sigue en el feed con su última lectura, no se enseñan
 * plazas de hace horas como si fueran de ahora (entre 30 min y este límite, la tarjeta avisa).
 */
export const FROZEN_AFTER_HOURS = 2;

function dropFrozenReadings(parkings: Parking[]): void {
	const newest = latestUpdate(parkings);
	if (!newest) return;
	const limit = newest.getTime() - FROZEN_AFTER_HOURS * 3_600_000;
	for (const p of parkings) {
		if (p.live?.updatedAt && p.live.updatedAt.getTime() < limit) p.live = null;
	}
}

export function levelOf(live: LiveData | null): Level {
	if (!live) return 'unknown';
	if (live.free === 0 || live.occupancy >= 98) return 'full';
	if (live.occupancy > 85) return 'almost-full';
	if (live.occupancy > 60) return 'busy';
	return 'free';
}

/** La lectura más reciente entre todos los parkings. */
export function latestUpdate(parkings: Parking[]): Date | null {
	let latest: Date | null = null;
	for (const p of parkings) {
		const d = p.live?.updatedAt;
		if (d && (!latest || d > latest)) latest = d;
	}
	return latest;
}

/** Datos con más de `maxMinutes` de antigüedad: el Concello ha dejado de actualizarlos. */
export function isStale(date: Date | null, now: Date, maxMinutes = 20): boolean {
	if (!date) return false;
	return now.getTime() - date.getTime() > maxMinutes * 60_000;
}

// Por nombre, o por cercanía si la persona lo pide. Ordenar por plazas libres en número absoluto
// premiaría a los parkings grandes.
export function sortByName(parkings: Parking[]): Parking[] {
	return [...parkings].sort((a, b) => a.name.localeCompare(b.name, 'es-ES'));
}

export interface Position {
	lat: number;
	lon: number;
}

/** Distancia en línea recta, en metros (fórmula del haversine). */
export function distanceMeters(a: Position, b: Position): number {
	const rad = Math.PI / 180;
	const dLat = (b.lat - a.lat) * rad;
	const dLon = (b.lon - a.lon) * rad;
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
	return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** De más cerca a más lejos; los que no tienen coordenadas, al final y por nombre. */
export function sortByDistance(parkings: Parking[], from: Position): Parking[] {
	const distance = (p: Parking) =>
		Number.isFinite(p.lat) && Number.isFinite(p.lon) ? distanceMeters(from, p) : Infinity;
	return sortByName(parkings).sort((a, b) => distance(a) - distance(b));
}

/** «650 m», «1,2 km», «14 km». */
export function formatDistance(meters: number, locale: string): string {
	const rounded = Math.max(10, Math.round(meters / 10) * 10);
	if (rounded < 1000) return `${rounded} m`;
	const km = meters / 1000;
	const digits = km < 10 ? 1 : 0;
	return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(km)} km`;
}

/** Ruta en coche hasta el parking, en Google Maps o en Apple Maps (en iPhone abre la app Mapas). */
export function directionsUrl(
	p: Pick<Parking, 'lat' | 'lon'>,
	app: 'google' | 'apple' = 'google'
): string {
	return app === 'apple'
		? `https://maps.apple.com/?daddr=${p.lat},${p.lon}&dirflg=d`
		: `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
}

export async function fetchJsonArray<T>(url: string, signal?: AbortSignal): Promise<T[]> {
	const response = await fetch(url, { signal, cache: 'no-store' });
	if (!response.ok) throw new Error(`${url} respondió ${response.status}`);
	const data: unknown = await response.json();
	if (!Array.isArray(data)) throw new Error(`${url} no devolvió una lista`);
	return data as T[];
}
