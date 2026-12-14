/**
 * Parkings fijados por la persona. Se guardan solo en este navegador (localStorage) y nunca salen
 * del dispositivo. Si el navegador no deja guardar (modo privado estricto, almacenamiento lleno),
 * se mantienen mientras la pestaña esté abierta.
 */
export const PINNED_KEY = 'parking-vigo:fijados';

export function parsePinned(raw: string | null): number[] {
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
		return parsePinned(localStorage.getItem(PINNED_KEY));
	} catch {
		return [];
	}
}

class Pinned {
	ids: number[] = $state([]);

	/** Se llama al montar la página: en el prerender no hay localStorage */
	load(): () => void {
		this.ids = read();
		// Si se fija algo en otra pestaña, esta también se entera
		const onStorage = (event: StorageEvent) => {
			if (event.key === PINNED_KEY) this.ids = parsePinned(event.newValue);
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
			if (this.ids.length > 0) localStorage.setItem(PINNED_KEY, JSON.stringify(this.ids));
			else localStorage.removeItem(PINNED_KEY);
		} catch {
			// Sin almacenamiento: queda fijado solo hasta cerrar la pestaña
		}
	}
}

export const pinned = new Pinned();
