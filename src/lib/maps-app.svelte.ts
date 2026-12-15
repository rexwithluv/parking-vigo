/**
 * App con la que se abre «Cómo llegar». Por defecto Google Maps; solo si se elige Apple Maps se
 * guarda en este navegador (localStorage), y nunca sale del dispositivo.
 */
export type MapsApp = 'google' | 'apple';
export const MAPS_APP_KEY = 'parking-vigo:mapas';
export const MAPS_APP_NAME: Record<MapsApp, string> = {
	google: 'Google Maps',
	apple: 'Apple Maps'
};

export function parseMapsApp(raw: string | null): MapsApp {
	return raw === 'apple' ? 'apple' : 'google';
}

class MapsAppChoice {
	app: MapsApp = $state('google');

	/** Se llama al montar la página: en el prerender no hay localStorage */
	load(): () => void {
		try {
			this.app = parseMapsApp(localStorage.getItem(MAPS_APP_KEY));
		} catch {
			this.app = 'google';
		}
		const onStorage = (event: StorageEvent) => {
			if (event.key === MAPS_APP_KEY) this.app = parseMapsApp(event.newValue);
		};
		addEventListener('storage', onStorage);
		return () => removeEventListener('storage', onStorage);
	}

	set(app: MapsApp): void {
		this.app = app;
		try {
			// Lo de siempre (Google Maps) no se guarda
			if (app === 'google') localStorage.removeItem(MAPS_APP_KEY);
			else localStorage.setItem(MAPS_APP_KEY, app);
		} catch {
			// Sin almacenamiento, vale para esta visita
		}
	}
}

export const mapsApp = new MapsAppChoice();
