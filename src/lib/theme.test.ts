import { describe, expect, it } from 'vitest';
import { parseThemeChoice, resolveTheme } from './theme.svelte.ts';

describe('tema', () => {
	it('solo acepta claro u oscuro guardados; lo demás es automático', () => {
		expect(parseThemeChoice('light')).toBe('light');
		expect(parseThemeChoice('dark')).toBe('dark');
		expect(parseThemeChoice(null)).toBe('auto');
		expect(parseThemeChoice('azul')).toBe('auto');
	});

	it('en automático sigue al sistema y si no, a la elección', () => {
		expect(resolveTheme('auto', true)).toBe('dark');
		expect(resolveTheme('auto', false)).toBe('light');
		expect(resolveTheme('light', true)).toBe('light');
		expect(resolveTheme('dark', false)).toBe('dark');
	});
});
