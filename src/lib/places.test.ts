import { describe, expect, it } from 'vitest';
import { parsePlaces, searchUrl } from './places.ts';

describe('buscar sitios', () => {
	it('se queda con el nombre y el barrio, y junta los resultados del mismo sitio', () => {
		const places = parsePlaces([
			{
				lat: '42.2392144',
				lon: '-8.7229991',
				name: 'Plaza de Compostela',
				display_name: 'Plaza de Compostela, Beiramar, Vigo, Pontevedra, Galicia, España'
			},
			// La calle alrededor de la plaza, a unos 60 m: es el mismo sitio
			{
				lat: '42.2395422',
				lon: '-8.7224050',
				name: 'Praza de Compostela',
				display_name:
					'Praza de Compostela, A Fonte de Vigo, Beiramar, Vigo, Pontevedra, Galicia, 36201, España'
			},
			{
				lat: '42.1901',
				lon: '-8.7113',
				display_name: 'Hospital Álvaro Cunqueiro, Beade, Vigo, Pontevedra, Galicia, 36312, España'
			},
			{ lat: 'x', lon: '-8.7', name: 'Sin coordenadas', display_name: 'Sin coordenadas' }
		]);
		expect(places).toEqual([
			{ name: 'Plaza de Compostela', detail: 'Beiramar', lat: 42.2392144, lon: -8.7229991 },
			{ name: 'Hospital Álvaro Cunqueiro', detail: 'Beade', lat: 42.1901, lon: -8.7113 }
		]);
	});

	it('devuelve como mucho 5', () => {
		const many = Array.from({ length: 8 }, (_, i) => ({
			lat: String(42.2 + i * 0.01),
			lon: '-8.72',
			display_name: `Sitio ${i}, Vigo`
		}));
		expect(parsePlaces(many)).toHaveLength(5);
	});

	it('busca solo dentro de Vigo y en el idioma de la página', () => {
		const url = new URL(searchUrl('praza de compostela', 'gl'));
		expect(url.origin).toBe('https://nominatim.openstreetmap.org');
		expect(url.searchParams.get('q')).toBe('praza de compostela');
		expect(url.searchParams.get('bounded')).toBe('1');
		expect(url.searchParams.get('viewbox')).toBe('-8.84,42.29,-8.60,42.13');
		expect(url.searchParams.get('accept-language')).toBe('gl,es');
	});
});
