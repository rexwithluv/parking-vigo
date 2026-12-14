import type { EntryGenerator } from './$types';

// Se prerenderizan las dos: /parking-vigo/ (castellano) y /parking-vigo/gl/ (gallego)
export const entries: EntryGenerator = () => [{ lang: undefined }, { lang: 'gl' }];

// /gl/ se genera como gl/index.html, que nginx sirve sin reglas extra
export const trailingSlash = 'always';
