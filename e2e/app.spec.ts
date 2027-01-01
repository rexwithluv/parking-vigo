import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, mockData, openApp, vigoStamp } from './helpers';

const card = (page: Page, name: string) =>
	page.locator('article', { has: page.getByRole('heading', { name, exact: true }) });

/** Parkings que hay en el mapa, contando los que van dentro de un grupo. */
async function parkingsOnMap(page: Page): Promise<number> {
	const groups = await page
		.locator('.map-group')
		.evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.count));
	const single = await page.locator('.map-pin:not(.map-group)').count();
	return single + groups.reduce((sum, n) => sum + Number(n), 0);
}

/**
 * Abre con el teclado el marcador de un parking. Si está dentro de un grupo, lo abre primero: el
 * mapa se acerca y el grupo se separa (puede hacer falta más de una vez).
 */
async function openPin(page: Page, name: string): Promise<void> {
	for (let attempt = 0; attempt < 6; attempt++) {
		const pin = page.getByRole('button', { name: new RegExp(`^${name}: `) });
		if ((await pin.count()) > 0) return pin.press('Enter');

		const group = page.getByRole('button', { name: new RegExp(`[jx]untos: .*${name}`) });
		const label = await group.getAttribute('aria-label');
		await group.press('Enter');
		// Tras acercar el mapa, el foco pasa al marcador que contiene el primer parking del grupo
		await expect(page.getByRole('button', { name: label!, exact: true })).toHaveCount(0);
		await expect(page.locator('.leaflet-marker-icon:focus')).toHaveCount(1);
	}
	throw new Error(`${name} no se separa del grupo`);
}

test.describe('lista', () => {
	test('muestra los parkings con su estado y solo pide datos al Concello', async ({ page }) => {
		const { hosts, errors } = await openApp(page);

		await expect(page.locator('article')).toHaveCount(12);
		await expect(
			page.getByText(/^Datos de las? \d{2}:\d{2}, hace menos de un minuto/)
		).toBeVisible();
		await expect(card(page, 'Parking Calvario')).toContainText('Se llena');
		await expect(card(page, 'Parking Portugal')).toContainText('Casi lleno');
		await expect(card(page, 'Parking Praza da Estrela')).toContainText('Lleno · 100 % ocupado');
		await expect(card(page, 'Parking Areal')).toContainText('Con sitio');

		// Orden alfabético
		const names = await page.locator('article h3').allInnerTexts();
		expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es-ES')));

		await expect(
			card(page, 'Parking Areal').getByRole('link', { name: /Cómo llegar/ })
		).toHaveAttribute(
			'href',
			/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=42\.\d+,-8\.\d+$/
		);

		expect([...hosts]).toEqual(['datos.vigo.org']);
		expect(errors).toEqual([]);
	});

	test('enseña los parkings sin datos al marcar la casilla', async ({ page }) => {
		await openApp(page);
		await page.getByLabel('Ver también los parkings sin datos en tiempo real').check();
		await expect(page.getByRole('heading', { name: 'Sin datos en tiempo real' })).toBeVisible();
		await expect(page.locator('article')).toHaveCount(15);
	});

	test('despliega dirección y contacto', async ({ page }) => {
		await openApp(page);
		const areal = card(page, 'Parking Areal');
		await areal.getByText('Ver dirección y contacto').click();
		await expect(areal.getByText('Ocultar dirección y contacto')).toBeVisible();
		await expect(areal.getByRole('link', { name: '986223225' })).toHaveAttribute(
			'href',
			'tel:986223225'
		);
	});
});

test.describe('cercanía', () => {
	// En la Praza de América
	test.use({ geolocation: { latitude: 42.2203, longitude: -8.735 }, permissions: ['geolocation'] });

	test('ordena por cercanía solo al pedirlo y vuelve al orden por nombre', async ({ page }) => {
		const { hosts, errors } = await openApp(page);
		const names = () => page.locator('article h3').allInnerTexts();
		const byName = await names();
		await expect(page.getByText(/de ti$/)).toHaveCount(0);

		const button = page.getByRole('button', { name: 'Ordenar por cercanía' });
		await expect(button).toHaveAttribute('aria-pressed', 'false');
		await button.click();
		await expect(button).toHaveAttribute('aria-pressed', 'true');
		await expect(
			page.getByRole('status').filter({ hasText: 'Ordenados de más cerca a más lejos de ti.' })
		).toHaveCount(1);
		expect((await names()).slice(0, 3)).toEqual([
			'Parking Praza América',
			'Parking Independencia',
			'Parking Pintor Colmeiro'
		]);
		await expect(card(page, 'Parking Praza América')).toContainText('A 50 m de ti');
		await expect(card(page, 'Parking CC A Laxe')).toContainText(/A 2,\d km de ti/);
		await expectAccessible(page);

		await button.click();
		await expect(button).toHaveAttribute('aria-pressed', 'false');
		expect(await names()).toEqual(byName);
		await expect(page.getByText(/de ti$/)).toHaveCount(0);

		// La ubicación no sale del navegador ni se guarda
		expect([...hosts]).toEqual(['datos.vigo.org']);
		expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/42\.22|8\.73/);
		expect(errors).toEqual([]);
	});
});

test.describe('cercanía sin permiso', () => {
	test.use({ permissions: [] });

	test('explica cómo dar el permiso', async ({ page }) => {
		await openApp(page);
		await page.getByRole('button', { name: 'Ordenar por cercanía' }).click();
		await expect(
			page.getByRole('status').filter({ hasText: /^No hay permiso para usar tu ubicación/ })
		).toHaveCount(1);
		await expect(page.getByRole('button', { name: 'Ordenar por cercanía' })).toHaveAttribute(
			'aria-pressed',
			'false'
		);
	});
});

test.describe('buscar un sitio', () => {
	test('ordena por cercanía al sitio elegido y lo marca en el mapa', async ({ page }) => {
		const searches: URL[] = [];
		const { hosts, errors } = await openApp(page, { searches });
		const names = () => page.locator('article h3').allInnerTexts();
		const byName = await names();
		const input = page.getByRole('searchbox', { name: 'Buscar un sitio' });

		// Mientras se escribe no se pide nada: solo al enviar
		await input.fill('compostela');
		expect(searches).toHaveLength(0);
		await input.press('Enter');

		// La plaza y la calle de alrededor son el mismo sitio: sale una vez
		const results = page.getByRole('list', { name: 'Sitios encontrados' }).getByRole('button');
		await expect(results).toHaveText([
			/^Plaza de Compostela\s*Beiramar$/,
			/^Rúa Compostela\s*Teis$/
		]);
		expect(searches).toHaveLength(1);
		expect(searches[0].searchParams.get('q')).toBe('compostela');
		expect(searches[0].searchParams.get('bounded')).toBe('1');

		await results.first().click();
		// Se ve arriba del buscador y se anuncia a los lectores de pantalla
		const sortedNear = 'Ordenados de más cerca a más lejos de Plaza de Compostela.';
		await expect(page.getByText(sortedNear).first()).toBeVisible();
		await expect(page.getByRole('status').filter({ hasText: sortedNear })).toHaveCount(1);
		expect((await names()).slice(0, 2)).toEqual(['Parking Policarpo Sanz', 'Parking Náutico Cíes']);
		await expect(card(page, 'Parking Náutico Cíes')).toContainText(
			/A \d+ m de Plaza de Compostela/
		);
		await expectAccessible(page);

		// En el mapa, centrado en el sitio y con la distancia en cada parking
		await page.getByRole('button', { name: /^Mapa/ }).click();
		await expect(page.locator('.map-place')).toHaveCount(1);
		await openPin(page, 'Parking Náutico Cíes');
		await expect(page.locator('.leaflet-popup')).toContainText(/A \d+ m de Plaza de Compostela/);
		await page.getByRole('button', { name: 'Lista' }).click();

		// Quitar vuelve al orden por nombre
		await page.getByRole('button', { name: 'Quitar la búsqueda de Plaza de Compostela' }).click();
		expect(await names()).toEqual(byName);
		await expect(page.getByText(/de Plaza de Compostela$/)).toHaveCount(0);

		expect([...hosts].sort()).toEqual([
			'datos.vigo.org',
			'nominatim.openstreetmap.org',
			'tile.openstreetmap.org'
		]);
		expect(errors).toEqual([]);
	});

	test('avisa si no encuentra nada o si falla', async ({ page }) => {
		await openApp(page);
		const input = page.getByRole('searchbox', { name: 'Buscar un sitio' });
		await input.fill('sitio que no existe');
		await input.press('Enter');
		await expect(page.getByText('No he encontrado ese sitio en Vigo.')).toBeVisible();

		await page.unrouteAll({ behavior: 'ignoreErrors' });
		await mockData(page, { searchFails: true });
		await input.fill('otra compostela');
		await input.press('Enter');
		await expect(
			page.getByText('No se ha podido buscar. Prueba otra vez en un momento.')
		).toBeVisible();
	});
});

test.describe('favoritos', () => {
	test('se marcan con la estrella, van arriba y se recuerdan', async ({ page }) => {
		await openApp(page);
		const star = page.getByRole('button', { name: 'Favorito: Parking Urzáiz' });
		await expect(star).toHaveAttribute('aria-pressed', 'false');
		await star.click();
		await expect(star).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByRole('heading', { name: 'Favoritos' })).toBeVisible();
		await expect(page.locator('article h3').first()).toHaveText('Parking Urzáiz');
		// No se repite abajo
		await expect(page.getByRole('heading', { name: 'Parking Urzáiz' })).toHaveCount(1);

		await page.reload();
		await expect(page.locator('article h3').first()).toHaveText('Parking Urzáiz');

		await page.getByRole('button', { name: 'Favorito: Parking Urzáiz' }).click();
		await expect(page.getByRole('heading', { name: 'Favoritos' })).toHaveCount(0);
		expect(await page.evaluate(() => localStorage.length)).toBe(0);
	});

	test('recupera los fijados de la versión anterior', async ({ page }) => {
		await page.addInitScript(() => {
			if (!localStorage.getItem('parking-vigo:favoritos'))
				localStorage.setItem('parking-vigo:fijados', '[5125]');
		});
		await openApp(page);
		await expect(page.locator('article h3').first()).toHaveText('Parking Areal');
	});
});

test.describe('datos del Concello', () => {
	test('avisa si no llegan', async ({ page }) => {
		await mockData(page, { liveFails: true });
		await page.goto('');
		await expect(page.getByRole('alert')).toContainText(
			'No se han podido descargar los datos del Concello. Lo vuelvo a intentar en un minuto.'
		);
	});

	test('avisa si son antiguos y oculta las lecturas congeladas', async ({ page }) => {
		await openApp(page, {
			liveRows: (rows) =>
				rows.map((row) => ({
					...row,
					fechahora: vigoStamp(row.nombre === 'Parking Portugal' ? 240 : 40)
				}))
		});
		await expect(
			page.getByRole('status').filter({ hasText: 'lleva un rato sin publicar' })
		).toBeVisible();
		await expect(page.locator('article')).toHaveCount(11);
		await expect(page.getByRole('heading', { name: 'Parking Portugal' })).toHaveCount(0);
		await expect(card(page, 'Parking Areal')).toContainText('no se actualiza desde hace 40 min');
	});
});

test.describe('privacidad', () => {
	test('se lee entera y se cierra en el móvil', async ({ page }) => {
		await openApp(page);
		await page.getByRole('button', { name: 'Privacidad' }).click();
		const dialog = page.getByRole('dialog', { name: 'Privacidad y datos' });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole('button', { name: 'Entendido' })).toBeInViewport();
		await expect(dialog.getByRole('link', { name: 'Concello de Vigo' })).toBeVisible();
		await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');

		await dialog.getByRole('button', { name: 'Cerrar' }).click();
		await expect(dialog).toBeHidden();

		await page.getByRole('button', { name: 'Privacidad' }).click();
		await page.keyboard.press('Escape');
		await expect(dialog).toBeHidden();
	});
});

test.describe('mapa', () => {
	test('muestra los parkings, se comparte con #mapa y vuelve a la lista', async ({ page }) => {
		const { hosts, errors } = await openApp(page);
		await page.getByRole('button', { name: /^Mapa/ }).click();
		await expect(page).toHaveURL(/#mapa$/);
		// En el centro se tapan entre sí y salen agrupados, pero están todos
		await expect(page.locator('.map-group').first()).toBeVisible();
		expect(await parkingsOnMap(page)).toBe(12);
		expect(hosts.has('tile.openstreetmap.org')).toBe(true);
		await expect(
			page.getByRole('button', { name: /^\d+ plazas libres en \d+ parkings juntos: / })
		).not.toHaveCount(0);

		// Con teclado: así también se comprueba que los marcadores se pueden usar sin ratón
		await openPin(page, 'Parking Areal');
		// El contenedor del marcador no tiene tamaño (la pastilla va posicionada), así que no
		// cuenta como visible para Playwright
		await expect(
			page.getByRole('button', { name: 'Parking Areal: 201 plazas libres, con sitio' })
		).toBeAttached();
		const popup = page.locator('.leaflet-popup');
		await expect(popup).toContainText('Parking Areal');
		await expect(popup).toContainText('201 libres de 285');
		// Como en la tarjeta: barra de ocupación y porcentaje
		await expect(popup.getByRole('meter', { name: 'Ocupación de Parking Areal' })).toHaveAttribute(
			'aria-valuenow',
			'30'
		);
		await expect(popup).toContainText('Con sitio · 30 % ocupado');

		await page.getByRole('button', { name: 'Lista' }).click();
		await expect(page).not.toHaveURL(/#mapa/);
		await expect(page.locator('article')).toHaveCount(12);
		expect(errors).toEqual([]);
	});

	test('se abre directamente con #mapa', async ({ page }) => {
		await mockData(page);
		await page.goto('#mapa');
		await expect(page.locator('.map-pin').first()).toBeVisible();
		expect(await parkingsOnMap(page)).toBe(12);
	});
});

test.describe('mapa con mi ubicación', () => {
	// En la Praza de América
	test.use({ geolocation: { latitude: 42.2203, longitude: -8.735 }, permissions: ['geolocation'] });

	test('solo al pedirlo, sigue a la persona y deja de pedirla en segundo plano', async ({
		page,
		context
	}) => {
		// Cuenta los seguimientos activos de la ubicación
		await page.addInitScript(() => {
			const geo = navigator.geolocation;
			const watch = geo.watchPosition.bind(geo);
			const clear = geo.clearWatch.bind(geo);
			Object.assign(window, { activeWatches: 0 });
			const w = window as unknown as { activeWatches: number };
			geo.watchPosition = (...args) => {
				w.activeWatches++;
				return watch(...args);
			};
			geo.clearWatch = (id) => {
				w.activeWatches--;
				clear(id);
			};
		});
		const { hosts, errors } = await openApp(page, { path: '#mapa' });
		const watches = () =>
			page.evaluate(() => (window as unknown as { activeWatches: number }).activeWatches);
		const dot = page.locator('.map-me');
		await expect(dot).toHaveCount(0);
		expect(await watches()).toBe(0);

		const button = page.getByRole('button', { name: 'Mi ubicación' });
		await button.click();
		await expect(button).toHaveAttribute('aria-pressed', 'true');
		await expect(
			page.getByRole('status').filter({ hasText: /^Mostrando tu ubicación/ })
		).toBeVisible();
		await expect(dot).toHaveCount(1);
		expect(await watches()).toBe(1);

		// Se mueve cuando cambia la ubicación
		const before = await dot.evaluate((e) => (e as HTMLElement).style.transform);
		await context.setGeolocation({ latitude: 42.2215, longitude: -8.732 });
		await expect
			.poll(() => dot.evaluate((e) => (e as HTMLElement).style.transform))
			.not.toBe(before);

		// El parking dice a qué distancia está
		await openPin(page, 'Parking Praza América');
		await expect(page.locator('.leaflet-popup')).toContainText(/A \d+ m de ti/);
		await expectAccessible(page);

		// En segundo plano deja de pedirla y al volver la retoma
		const setHidden = (hidden: boolean) =>
			page.evaluate((hidden) => {
				Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
				document.dispatchEvent(new Event('visibilitychange'));
			}, hidden);
		await setHidden(true);
		expect(await watches()).toBe(0);
		await setHidden(false);
		expect(await watches()).toBe(1);

		// Al apagarla desaparece; al ir a la lista también se deja de pedir
		await button.click();
		await expect(dot).toHaveCount(0);
		expect(await watches()).toBe(0);
		await button.click();
		await expect(dot).toHaveCount(1);
		await page.getByRole('button', { name: 'Lista' }).click();
		expect(await watches()).toBe(0);

		expect([...hosts].sort()).toEqual(['datos.vigo.org', 'tile.openstreetmap.org']);
		expect(errors).toEqual([]);
	});
});

test.describe('mapa con mi ubicación sin permiso', () => {
	test.use({ permissions: [] });

	test('explica cómo dar el permiso', async ({ page }) => {
		await openApp(page, { path: '#mapa' });
		const button = page.getByRole('button', { name: 'Mi ubicación' });
		await button.click();
		await expect(
			page.getByRole('status').filter({ hasText: /^No hay permiso para usar tu ubicación/ })
		).toBeVisible();
		await expect(button).toHaveAttribute('aria-pressed', 'false');
		await expect(page.locator('.map-me')).toHaveCount(0);
	});
});

test.describe('gallego', () => {
	test('se lee en gallego y se cambia de idioma sin perder la vista', async ({ page }) => {
		const { errors } = await openApp(page, { path: 'gl/' });

		await expect(page.locator('html')).toHaveAttribute('lang', 'gl-ES');
		await expect(page).toHaveTitle('Prazas libres nos aparcadoiros de Vigo');
		await expect(page.getByRole('heading', { name: 'Hai sitio para aparcar?' })).toBeVisible();
		await expect(page.getByText(/^Datos das? \d{2}:\d{2}, hai menos dun minuto/)).toBeVisible();
		await expect(card(page, 'Parking Calvario')).toContainText('Énchese');
		await expect(card(page, 'Parking Praza da Estrela')).toContainText('Cheo');
		await expect(
			card(page, 'Parking Areal').getByRole('link', { name: /Como chegar/ })
		).toBeVisible();

		// Mapa en gallego, también los controles de Leaflet
		await page.getByRole('button', { name: /Mapa/ }).click();
		await expect(page.getByRole('button', { name: 'Achegar', exact: true })).toBeVisible();
		await openPin(page, 'Parking Areal');
		await expect(page.getByRole('button', { name: 'Pechar' })).toBeVisible();
		await expect(page.locator('.leaflet-popup')).toContainText('Como chegar');

		// El enlace al castellano conserva el mapa
		await page.getByRole('link', { name: 'Castellano' }).click();
		await expect(page).toHaveURL(/\/parking-vigo\/#mapa$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
		await expect(page.getByRole('button', { name: 'Acercar', exact: true })).toBeVisible();
		await page.getByRole('button', { name: /Lista/ }).click();
		await expect(page.getByRole('heading', { name: '¿Hay sitio para aparcar?' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Galego' })).toHaveAttribute(
			'href',
			'/parking-vigo/gl/'
		);
		expect(errors).toEqual([]);
	});

	test('es accesible', async ({ page }) => {
		await openApp(page, { path: 'gl/' });
		await expectAccessible(page);
		await page.getByRole('button', { name: 'Privacidade' }).click();
		await expectAccessible(page, 'dialog');
	});
});

test.describe('rutas', () => {
	test('se abren en Google Maps o en Apple Maps, según se elija', async ({ page }) => {
		await openApp(page);
		const directions = card(page, 'Parking Areal').getByRole('link', { name: /Cómo llegar/ });
		const button = (name: string) => page.getByRole('button', { name, exact: true });
		const stored = () => page.evaluate(() => localStorage.getItem('parking-vigo:mapas'));

		await expect(button('Google Maps')).toHaveAttribute('aria-pressed', 'true');
		await expect(directions).toHaveAccessibleName(
			'Cómo llegar a Parking Areal (se abre en Google Maps)'
		);

		await button('Apple Maps').click();
		await expect(directions).toHaveAttribute(
			'href',
			/^https:\/\/maps\.apple\.com\/\?daddr=42\.\d+,-8\.\d+&dirflg=d$/
		);
		await expect(directions).toHaveAccessibleName(
			'Cómo llegar a Parking Areal (se abre en Apple Maps)'
		);
		expect(await stored()).toBe('apple');

		// Se recuerda, y vale también en el mapa
		await page.reload();
		await expect(button('Apple Maps')).toHaveAttribute('aria-pressed', 'true');
		await page.getByRole('button', { name: /^Mapa/ }).click();
		await openPin(page, 'Parking Areal');
		await expect(page.locator('.leaflet-popup').getByRole('link')).toHaveAttribute(
			'href',
			/^https:\/\/maps\.apple\.com\//
		);

		// Volver a Google Maps no deja nada guardado
		await button('Google Maps').click();
		expect(await stored()).toBeNull();
	});
});

test.describe('tema', () => {
	test.use({ colorScheme: 'dark' });

	test('sigue al sistema, se puede elegir a mano y se recuerda', async ({ page }) => {
		await openApp(page);
		const html = page.locator('html');
		const button = (name: string) => page.getByRole('button', { name, exact: true });
		const stored = () => page.evaluate(() => localStorage.getItem('parking-vigo:tema'));

		await expect(html).toHaveAttribute('data-theme', 'dark');
		await expect(button('Automático')).toHaveAttribute('aria-pressed', 'true');

		await button('Claro').click();
		await expect(html).toHaveAttribute('data-theme', 'light');
		await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(241, 233, 218)');
		await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute(
			'content',
			'#f1e9da'
		);
		expect(await stored()).toBe('light');

		// Se aplica antes de pintar: nada más cargar el HTML ya está en claro
		await page.reload({ waitUntil: 'commit' });
		await expect(html).toHaveAttribute('data-theme', 'light');
		await expect(button('Claro')).toHaveAttribute('aria-pressed', 'true');

		// En automático no se guarda nada
		await button('Automático').click();
		await expect(html).toHaveAttribute('data-theme', 'dark');
		expect(await stored()).toBeNull();
	});
});

test.describe('app instalable', () => {
	test('manifiesto e iconos', async ({ page, request }) => {
		await openApp(page);
		const href = await page.locator('link[rel="manifest"]').getAttribute('href');
		const manifestUrl = new URL(href!, page.url());
		const manifest = await (await request.get(manifestUrl.href)).json();
		expect(manifest.display).toBe('standalone');
		for (const icon of manifest.icons) {
			const res = await request.get(new URL(icon.src, manifestUrl).href);
			expect(res.headers()['content-type'], icon.src).toBe('image/png');
		}
		// Chrome comprueba el manifiesto (en incógnito, como aquí, no deja instalar pero sí validar)
		const cdp = await page.context().newCDPSession(page);
		const { errors } = await cdp.send('Page.getAppManifest');
		expect(errors).toEqual([]);
	});
});

for (const colorScheme of ['light', 'dark'] as const) {
	test.describe(`accesibilidad (${colorScheme === 'light' ? 'claro' : 'oscuro'})`, () => {
		test.use({ colorScheme });

		test('lista, detalles y favoritos', async ({ page }) => {
			await openApp(page);
			await page.getByLabel('Ver también los parkings sin datos en tiempo real').check();
			await page.getByRole('button', { name: 'Favorito: Parking Areal' }).click();
			await card(page, 'Parking Areal').getByText('Ver dirección y contacto').click();
			await expectAccessible(page);
		});

		test('ventana de privacidad', async ({ page }) => {
			await openApp(page);
			await page.getByRole('button', { name: 'Privacidad' }).click();
			await expectAccessible(page, 'dialog');
		});

		test('mapa con un parking abierto', async ({ page }) => {
			await openApp(page, { path: '#mapa' });
			await openPin(page, 'Parking Areal');
			await expect(page.locator('.leaflet-popup')).toBeVisible();
			await expectAccessible(page);
		});
	});
}
