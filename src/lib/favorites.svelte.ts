/**
 * Parkings favoritos. Se guardan solo en este navegador (localStorage) y nunca salen del
 * dispositivo. Si el navegador no deja guardar (modo privado estricto, almacenamiento lleno), se
 * mantienen mientras la pestaña esté abierta.
 */
export const FAVORITES_KEY = 'parking-vigo:favoritos';
// La v1.3.0 los llamaba "fijados": se recuperan de ahí la primera vez
const OLD_KEY = 'parking-vigo:fijados';

export function parseFavorites(raw: string | null): number[] {
	if (!raw) return [];
	try {
		const value: unknown = JSON.parse(raw);
		return Array.isArray(value) ? value.filter((id): id is number => Number.isInteger(id)) : [];
	} catch {
		return [];
	}
}

function read(): number[] {
	try {
		return parseFavorites(localStorage.getItem(FAVORITES_KEY) ?? localStorage.getItem(OLD_KEY));
	} catch {
		return [];
	}
}

class Favorites {
	ids: number[] = $state([]);

	/** Se llama al montar la página: en el prerender no hay localStorage */
	load(): () => void {
		this.ids = read();
		// Si se marca algo en otra pestaña, esta también se entera
		const onStorage = (event: StorageEvent) => {
			if (event.key === FAVORITES_KEY) this.ids = parseFavorites(event.newValue);
		};
		addEventListener('storage', onStorage);
		return () => removeEventListener('storage', onStorage);
	}

	has(id: number): boolean {
		return this.ids.includes(id);
	}

	toggle(id: number): void {
		this.ids = this.has(id) ? this.ids.filter((x) => x !== id) : [...this.ids, id];
		try {
			localStorage.removeItem(OLD_KEY);
			if (this.ids.length > 0) localStorage.setItem(FAVORITES_KEY, JSON.stringify(this.ids));
			else localStorage.removeItem(FAVORITES_KEY);
		} catch {
			// Sin almacenamiento: queda marcado solo hasta cerrar la pestaña
		}
	}
}

export const favorites = new Favorites();
