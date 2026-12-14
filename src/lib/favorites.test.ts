import { describe, expect, it } from 'vitest';
import { parseFavorites } from './favorites.svelte';

describe('parseFavorites', () => {
	it('lee la lista guardada', () => {
		expect(parseFavorites('[3,7]')).toEqual([3, 7]);
	});

	it('sin nada guardado, lista vacía', () => {
		expect(parseFavorites(null)).toEqual([]);
	});

	it('ignora valores rotos o de otro tipo', () => {
		expect(parseFavorites('no es json')).toEqual([]);
		expect(parseFavorites('{"a":1}')).toEqual([]);
		expect(parseFavorites('[1,"2",3.5,4]')).toEqual([1, 4]);
	});
});
