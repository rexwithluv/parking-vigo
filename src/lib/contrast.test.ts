import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Lee los colores de src/app.css (tema claro y oscuro) y comprueba que cumplen WCAG 2.2 AA
const css = readFileSync(new URL('../app.css', import.meta.url), 'utf8');
const darkStart = css.indexOf(":root[data-theme='dark']");
const [lightCss, darkCss] = [css.slice(0, darkStart), css.slice(darkStart)];

function tokens(block: string): Record<string, string> {
	const vars: Record<string, string> = {};
	const body = block.slice(0, block.indexOf('@theme') === -1 ? undefined : block.indexOf('@theme'));
	for (const [, name, value] of body.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)) {
		vars[name] = value;
	}
	return vars;
}

function luminance(hex: string): number {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

// [color, fondo, mínimo]: texto 4,5:1; barras y otros elementos gráficos 3:1
const PAIRS: [string, string, number][] = [
	['ink', 'bg', 4.5],
	['ink', 'card', 4.5],
	['muted', 'bg', 4.5],
	['muted', 'card', 4.5],
	['link', 'bg', 4.5],
	['link', 'card', 4.5],
	['link-hover', 'card', 4.5],
	['accent', 'bg', 4.5],
	['free', 'card', 4.5],
	['busy', 'card', 4.5],
	['almost', 'card', 4.5],
	['full', 'card', 4.5],
	['free-bar', 'track', 3],
	['busy-bar', 'track', 3],
	['almost-bar', 'track', 3],
	['full-bar', 'track', 3],
	// Marcadores del mapa: el número va sobre el color del estado
	['pin-ink', 'free', 4.5],
	['pin-ink', 'busy', 4.5],
	['pin-ink', 'almost', 4.5],
	['pin-ink', 'full', 4.5],
	['pin-ink', 'muted', 4.5]
];

describe.each([
	['claro', tokens(lightCss)],
	['oscuro', tokens(darkCss)]
])('contraste AA, tema %s', (_, t) => {
	it.each(PAIRS)('--%s sobre --%s (≥ %d:1)', (fg, bg, min) => {
		expect(t[fg], `falta --${fg}`).toBeDefined();
		expect(t[bg], `falta --${bg}`).toBeDefined();
		expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(min);
	});
});

describe('contrast', () => {
	it('da 21:1 entre blanco y negro', () => {
		expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
	});
});
