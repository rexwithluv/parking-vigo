import { describe, expect, it } from 'vitest';
import { parsePinned } from './pinned.svelte';

describe('parsePinned', () => {
	it('lee la lista guardada', () => {
		expect(parsePinned('[3,7]')).toEqual([3, 7]);
	});

	it('sin nada guardado, lista vacía', () => {
		expect(parsePinned(null)).toEqual([]);
	});

	it('ignora valores rotos o de otro tipo', () => {
		expect(parsePinned('no es json')).toEqual([]);
		expect(parsePinned('{"a":1}')).toEqual([]);
		expect(parsePinned('[1,"2",3.5,4]')).toEqual([1, 4]);
	});
});
