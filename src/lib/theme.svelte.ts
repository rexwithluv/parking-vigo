/**
 * Tema claro u oscuro. Por defecto sigue al del sistema; si se elige uno a mano, se guarda en este
 * navegador (localStorage) y nunca sale del dispositivo. El tema se aplica con data-theme en
 * <html>: un script en src/app.html lo pone antes de pintar la página, para que no parpadee, con la
 * misma regla que resolveTheme.
 */
export type ThemeChoice = 'auto' | 'light' | 'dark';
export const THEME_KEY = 'parking-vigo:tema';
// Fondo de cada tema (--bg en app.css), para la barra del navegador en el móvil
const THEME_COLOR = { light: '#f1e9da', dark: '#151617' } as const;

export function parseThemeChoice(raw: string | null): ThemeChoice {
	return raw === 'light' || raw === 'dark' ? raw : 'auto';
}

export function resolveTheme(choice: ThemeChoice, systemDark: boolean): 'light' | 'dark' {
	if (choice !== 'auto') return choice;
	return systemDark ? 'dark' : 'light';
}

const systemDark = () => matchMedia('(prefers-color-scheme: dark)');

function apply(choice: ThemeChoice): void {
	const theme = resolveTheme(choice, systemDark().matches);
	document.documentElement.dataset.theme = theme;
	for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
		meta.setAttribute('content', THEME_COLOR[theme]);
	}
}

class Theme {
	choice: ThemeChoice = $state('auto');

	/** Se llama al montar la página: en el prerender no hay localStorage */
	load(): () => void {
		try {
			this.choice = parseThemeChoice(localStorage.getItem(THEME_KEY));
		} catch {
			this.choice = 'auto';
		}
		apply(this.choice);

		// En automático, si el sistema cambia de tema; y si se cambia en otra pestaña
		const media = systemDark();
		const onSystem = () => apply(this.choice);
		const onStorage = (event: StorageEvent) => {
			if (event.key !== THEME_KEY) return;
			this.choice = parseThemeChoice(event.newValue);
			apply(this.choice);
		};
		media.addEventListener('change', onSystem);
		addEventListener('storage', onStorage);
		return () => {
			media.removeEventListener('change', onSystem);
			removeEventListener('storage', onStorage);
		};
	}

	set(choice: ThemeChoice): void {
		this.choice = choice;
		try {
			// En automático no se guarda nada
			if (choice === 'auto') localStorage.removeItem(THEME_KEY);
			else localStorage.setItem(THEME_KEY, choice);
		} catch {
			// Sin almacenamiento, vale para esta visita
		}
		apply(choice);
	}
}

export const theme = new Theme();
