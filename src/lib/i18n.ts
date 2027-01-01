import { getContext, setContext } from 'svelte';
import type { Level } from './parkings.ts';

/**
 * Textos de la web en castellano y en gallego. El castellano está en la raíz (/parking-vigo/) y el
 * gallego en /parking-vigo/gl/: las dos se prerenderizan, así que no hay parpadeo ni hace falta
 * guardar el idioma en el navegador.
 */
export type Lang = 'es' | 'gl';

export const LOCALE: Record<Lang, string> = { es: 'es-ES', gl: 'gl-ES' };

/** «A, B y C» o «A, B e C». */
function listFormat(locale: string, items: string[]): string {
	return new Intl.ListFormat(locale, { type: 'conjunction' }).format(items);
}

/** Lo que va justo antes y después de un enlace dentro de una frase. */
interface Linked {
	before: string;
	link: string;
	after: string;
}

const es = {
	title: 'Plazas libres en los parkings de Vigo',
	description:
		'Consulta en tiempo real cuántas plazas libres quedan en los parkings de Vigo, con datos abiertos del Concello.',
	eyebrow: 'Vigo · plazas libres',
	heading: '¿Hay sitio para aparcar?',
	otherLanguage: 'Galego',
	loading: 'Cargando datos…',
	// "las 13:05", pero "la 01:05"
	clock: (hours: number, time: string) => `${hours === 1 ? 'la' : 'las'} ${time}`,
	updated: (clock: string, ago: string) =>
		`Datos de ${clock}, ${ago}. Se actualizan solos cada minuto.`,
	ago: (minutes: number) => {
		if (minutes < 1) return 'hace menos de un minuto';
		if (minutes < 60) return `hace ${minutes} min`;
		const hours = Math.floor(minutes / 60);
		return hours < 48 ? `hace ${hours} h` : `hace ${Math.floor(hours / 24)} días`;
	},
	noLiveData: 'Ahora mismo no llegan datos en tiempo real.',
	errorWithData:
		'No se han podido actualizar los datos del Concello: se muestran los últimos que llegaron.',
	errorNoData: 'No se han podido descargar los datos del Concello.',
	retry: 'Lo vuelvo a intentar en un minuto.',
	stale:
		'El Concello lleva un rato sin publicar datos nuevos, así que la ocupación real puede ser distinta.',
	view: 'Vista',
	list: 'Lista',
	map: 'Mapa',
	beta: 'beta',
	showWithoutData: 'Ver también los parkings sin datos en tiempo real',
	sortNearby: 'Ordenar por cercanía',
	locating: 'Buscando tu ubicación…',
	sortedNearby: 'Ordenados de más cerca a más lejos de ti.',
	locationDenied:
		'No hay permiso para usar tu ubicación. Puedes darlo en los ajustes del navegador para esta web.',
	locationError: 'No se ha podido saber tu ubicación. Prueba otra vez en un momento.',
	distance: (distance: string) => `A ${distance} de ti`,
	distanceFrom: (distance: string, place: string) => `A ${distance} de ${place}`,
	searchLabel: 'Buscar un sitio',
	searchPlaceholder: 'Calle, plaza, lugar…',
	searchButton: 'Buscar',
	searching: 'Buscando…',
	searchResults: 'Sitios encontrados',
	searchNone: 'No he encontrado ese sitio en Vigo.',
	searchError: 'No se ha podido buscar. Prueba otra vez en un momento.',
	sortedNearPlace: (place: string) => `Ordenados de más cerca a más lejos de ${place}.`,
	clearPlace: 'Quitar',
	clearPlaceContext: (place: string) => ` la búsqueda de ${place}`,
	mapHeading: 'Mapa de parkings',
	mapNote:
		'El mapa está en pruebas. Toca un parking para ver sus plazas y cómo llegar; los números son las plazas libres. La misma información está en la vista de lista.',
	mapLabel: 'Mapa de parkings. La misma información está en la vista de lista.',
	favorites: 'Favoritos',
	favoritesNote: 'Se guardan solo en este navegador.',
	rest: 'Resto de parkings',
	withDataHeading: 'Parkings con datos en tiempo real',
	noneLive: 'Ahora mismo ningún parking está publicando su ocupación.',
	withoutDataHeading: 'Sin datos en tiempo real',
	withoutDataNote: (n: number) =>
		`Estos ${n} parkings no publican su ocupación, pero aquí tienes cómo llegar y cómo contactar con ellos.`,

	level: {
		free: 'Con sitio',
		busy: 'Se llena',
		'almost-full': 'Casi lleno',
		full: 'Lleno',
		unknown: 'Sin datos'
	} satisfies Record<Level, string>,
	occupied: (percent: number) => `${percent} % ocupado`,
	freeOf: (total: number) => `libres de ${total}`,
	occupancyOf: (name: string) => `Ocupación de ${name}`,
	directions: 'Cómo llegar',
	directionsTo: (name: string, app: string) => ` a ${name} (se abre en ${app})`,
	directionsApp: 'Rutas en',
	notUpdatedFor: (minutes: number) =>
		`Este parking no se actualiza desde hace ${minutes >= 120 ? `${Math.floor(minutes / 60)} horas` : `${minutes} min`}.`,
	showDetails: 'Ver dirección y contacto',
	hideDetails: 'Ocultar dirección y contacto',
	address: 'Dirección',
	phone: 'Teléfono',
	web: 'Web',
	favorite: (name: string) => `Favorito: ${name}`,
	addFavorite: 'Añadir a favoritos',
	removeFavorite: 'Quitar de favoritos',

	pinLive: (name: string, free: number, level: string) =>
		`${name}: ${free} plazas libres, ${level.toLocaleLowerCase('es-ES')}`,
	pinNoData: (name: string) => `${name}: sin datos en tiempo real`,
	// Empieza por el número que se ve en el marcador, para quien lo use por voz (WCAG 2.5.3)
	groupLabel: (names: string[], free: number | undefined) =>
		`${free === undefined ? 'Sin datos en tiempo real' : `${free} plazas libres`} en ${
			names.length
		} parkings juntos: ${listFormat('es-ES', names)}. Toca para acercar el mapa.`,
	myLocation: 'Mi ubicación',
	trackingOn: 'Mostrando tu ubicación. Se actualiza mientras tengas el mapa abierto.',
	mapAttribution: 'colaboradores de OpenStreetMap',
	zoomIn: 'Acercar',
	zoomOut: 'Alejar',
	closePopup: 'Cerrar',

	madeBy: 'Hecho con cariño desde Vigo por',
	dataSource: 'Fuente de los datos:',
	openData: '(datos abiertos). No es una web del Concello.',
	privacy: 'Privacidad',
	theme: 'Tema',
	themes: { auto: 'Automático', light: 'Claro', dark: 'Oscuro' },

	privacyTitle: 'Privacidad y datos',
	close: 'Cerrar',
	understood: 'Entendido',
	noTrackingTitle: 'Sin cookies ni rastreo:',
	noTracking:
		'esta web no usa cookies, no tiene registro ni analítica y no guarda registros de visitas. Por eso no hay aviso de cookies. Lo único que guarda, y solo en tu propio navegador, es la lista de parkings que marcas como favoritos y, si los cambias, el tema claro u oscuro y la app de mapas para las rutas: no sale de tu dispositivo y se borra al quitarlos, al volver a las opciones de siempre o al borrar los datos del sitio. Las visitas pasan por Cloudflare, que protege el servidor y por eso recibe tu dirección IP.',
	locationTitle: 'Ubicación:',
	location:
		'solo se pide si pulsas «Ordenar por cercanía» o, en el mapa, «Mi ubicación». Se usa en tu navegador para calcular a qué distancia está cada parking y para marcarte en el mapa, donde se sigue actualizando mientras lo tengas abierto y en pantalla: deja de pedirse al salir del mapa, al cerrar o dejar la app en segundo plano o al volver a pulsar el botón. No se envía a ningún sitio ni se guarda, y al recargar la página se olvida. Para averiguarla, tu navegador o tu móvil pueden usar su propio servicio de ubicación.',
	requestsTitle: 'Qué pide tu navegador a otros sitios:',
	requests:
		'los datos de los parkings los descarga directamente de datos.vigo.org, del Concello. Si abres el mapa, descarga sus imágenes de los servidores de OpenStreetMap. Si tocas «Cómo llegar», se abre Google Maps o Apple Maps, el que elijas abajo del todo. Si buscas un sitio, el texto que escribes se envía a Nominatim, el buscador de OpenStreetMap, para saber dónde está (tu ubicación no). En cada caso ese servicio recibe tu dirección IP, como con cualquier web, y aplica su propia política de privacidad. Las tipografías están en este mismo servidor.',
	sourceTitle: 'Origen de los datos:',
	source: {
		before: 'los publica como datos abiertos el',
		link: 'Concello de Vigo',
		after:
			', con licencia Open Data Commons Attribution. Se muestran adaptados: se juntan la ocupación y la ficha de cada parking, se da formato a las direcciones y se ocultan las lecturas que llevan más de dos horas sin actualizarse. La hora de la última actualización aparece arriba. Esta web no es del Concello ni está respaldada por él.'
	} satisfies Linked,
	noWarrantyTitle: 'Sin garantías:',
	noWarranty: 'los datos pueden llegar con retraso o tener errores. Úsalos como orientación.',
	contact: {
		before:
			'Como desarrollador, mi intención es aportar una herramienta útil a la comunidad de Vigo. Si tienes dudas, puedes contactarme',
		link: 'en mi web personal <3',
		after: ''
	} satisfies Linked
};

export type Messages = typeof es;

const gl: Messages = {
	title: 'Prazas libres nos aparcadoiros de Vigo',
	description:
		'Consulta en tempo real cantas prazas libres quedan nos aparcadoiros de Vigo, con datos abertos do Concello.',
	eyebrow: 'Vigo · prazas libres',
	heading: 'Hai sitio para aparcar?',
	otherLanguage: 'Castellano',
	loading: 'Cargando datos…',
	// "das 13:05", pero "da 01:05"
	clock: (hours, time) => `${hours === 1 ? 'da' : 'das'} ${time}`,
	updated: (clock, ago) => `Datos ${clock}, ${ago}. Actualízanse sós cada minuto.`,
	ago: (minutes) => {
		if (minutes < 1) return 'hai menos dun minuto';
		if (minutes < 60) return `hai ${minutes} min`;
		const hours = Math.floor(minutes / 60);
		return hours < 48 ? `hai ${hours} h` : `hai ${Math.floor(hours / 24)} días`;
	},
	noLiveData: 'Agora mesmo non chegan datos en tempo real.',
	errorWithData:
		'Non se puideron actualizar os datos do Concello: amósanse os últimos que chegaron.',
	errorNoData: 'Non se puideron descargar os datos do Concello.',
	retry: 'Volvo intentalo nun minuto.',
	stale:
		'O Concello leva un anaco sen publicar datos novos, así que a ocupación real pode ser distinta.',
	view: 'Vista',
	list: 'Lista',
	map: 'Mapa',
	beta: 'beta',
	showWithoutData: 'Ver tamén os aparcadoiros sen datos en tempo real',
	sortNearby: 'Ordenar por proximidade',
	locating: 'Buscando a túa localización…',
	sortedNearby: 'Ordenados do máis preto ao máis lonxe de ti.',
	locationDenied:
		'Non hai permiso para usar a túa localización. Podes dalo na configuración do navegador para esta web.',
	locationError: 'Non se puido saber a túa localización. Proba outra vez nun momento.',
	distance: (distance) => `A ${distance} de ti`,
	distanceFrom: (distance, place) => `A ${distance} de ${place}`,
	searchLabel: 'Buscar un sitio',
	searchPlaceholder: 'Rúa, praza, lugar…',
	searchButton: 'Buscar',
	searching: 'Buscando…',
	searchResults: 'Sitios atopados',
	searchNone: 'Non atopei ese sitio en Vigo.',
	searchError: 'Non se puido buscar. Proba outra vez nun momento.',
	sortedNearPlace: (place) => `Ordenados do máis preto ao máis lonxe de ${place}.`,
	clearPlace: 'Quitar',
	clearPlaceContext: (place) => ` a busca de ${place}`,
	mapHeading: 'Mapa de aparcadoiros',
	mapNote:
		'O mapa está en probas. Toca un aparcadoiro para ver as súas prazas e como chegar; os números son as prazas libres. A mesma información está na vista de lista.',
	mapLabel: 'Mapa de aparcadoiros. A mesma información está na vista de lista.',
	favorites: 'Favoritos',
	favoritesNote: 'Gárdanse só neste navegador.',
	rest: 'Resto de aparcadoiros',
	withDataHeading: 'Aparcadoiros con datos en tempo real',
	noneLive: 'Agora mesmo ningún aparcadoiro está a publicar a súa ocupación.',
	withoutDataHeading: 'Sen datos en tempo real',
	withoutDataNote: (n) =>
		`Estes ${n} aparcadoiros non publican a súa ocupación, pero aquí tes como chegar e como contactar con eles.`,

	level: {
		free: 'Con sitio',
		busy: 'Énchese',
		'almost-full': 'Case cheo',
		full: 'Cheo',
		unknown: 'Sen datos'
	},
	occupied: (percent) => `${percent} % ocupado`,
	freeOf: (total) => `libres de ${total}`,
	occupancyOf: (name) => `Ocupación de ${name}`,
	directions: 'Como chegar',
	directionsTo: (name, app) => ` a ${name} (ábrese en ${app})`,
	directionsApp: 'Rutas en',
	notUpdatedFor: (minutes) =>
		`Este aparcadoiro non se actualiza dende hai ${minutes >= 120 ? `${Math.floor(minutes / 60)} horas` : `${minutes} min`}.`,
	showDetails: 'Ver enderezo e contacto',
	hideDetails: 'Agochar enderezo e contacto',
	address: 'Enderezo',
	phone: 'Teléfono',
	web: 'Web',
	favorite: (name) => `Favorito: ${name}`,
	addFavorite: 'Engadir a favoritos',
	removeFavorite: 'Quitar de favoritos',

	pinLive: (name, free, level) =>
		`${name}: ${free} prazas libres, ${level.toLocaleLowerCase('gl-ES')}`,
	pinNoData: (name) => `${name}: sen datos en tempo real`,
	groupLabel: (names, free) =>
		`${free === undefined ? 'Sen datos en tempo real' : `${free} prazas libres`} en ${
			names.length
		} aparcadoiros xuntos: ${listFormat('gl-ES', names)}. Toca para achegar o mapa.`,
	myLocation: 'A miña localización',
	trackingOn: 'Amosando a túa localización. Actualízase mentres teñas o mapa aberto.',
	mapAttribution: 'colaboradores de OpenStreetMap',
	zoomIn: 'Achegar',
	zoomOut: 'Afastar',
	closePopup: 'Pechar',

	madeBy: 'Feito con agarimo dende Vigo por',
	dataSource: 'Fonte dos datos:',
	openData: '(datos abertos). Non é unha web do Concello.',
	privacy: 'Privacidade',
	theme: 'Tema',
	themes: { auto: 'Automático', light: 'Claro', dark: 'Escuro' },

	privacyTitle: 'Privacidade e datos',
	close: 'Pechar',
	understood: 'Entendido',
	noTrackingTitle: 'Sen cookies nin rastrexo:',
	noTracking:
		'esta web non usa cookies, non ten rexistro nin analítica e non garda rexistros de visitas. Por iso non hai aviso de cookies. O único que garda, e só no teu propio navegador, é a lista de aparcadoiros que marcas como favoritos e, se os cambias, o tema claro ou escuro e a app de mapas para as rutas: non sae do teu dispositivo e bórrase ao quitalos, ao volver ás opcións de sempre ou ao borrar os datos do sitio. As visitas pasan por Cloudflare, que protexe o servidor e por iso recibe o teu enderezo IP.',
	locationTitle: 'Localización:',
	location:
		'só se pide se premes «Ordenar por proximidade» ou, no mapa, «A miña localización». Úsase no teu navegador para calcular a que distancia está cada aparcadoiro e para marcarte no mapa, onde se segue actualizando mentres o teñas aberto e en pantalla: deixa de pedirse ao saír do mapa, ao pechar ou deixar a app en segundo plano ou ao volver premer o botón. Non se envía a ningún sitio nin se garda, e ao recargar a páxina esquécese. Para sabela, o teu navegador ou o teu móbil poden usar o seu propio servizo de localización.',
	requestsTitle: 'Que lle pide o teu navegador a outros sitios:',
	requests:
		'os datos dos aparcadoiros descárgaos directamente de datos.vigo.org, do Concello. Se abres o mapa, descarga as súas imaxes dos servidores de OpenStreetMap. Se tocas «Como chegar», ábrese Google Maps ou Apple Maps, o que escollas abaixo de todo. Se buscas un sitio, o texto que escribes envíase a Nominatim, o buscador de OpenStreetMap, para saber onde está (a túa localización non). En cada caso ese servizo recibe o teu enderezo IP, como con calquera web, e aplica a súa propia política de privacidade. As tipografías están neste mesmo servidor.',
	sourceTitle: 'Orixe dos datos:',
	source: {
		before: 'publícaos como datos abertos o',
		link: 'Concello de Vigo',
		after:
			', con licenza Open Data Commons Attribution. Amósanse adaptados: xúntanse a ocupación e a ficha de cada aparcadoiro, dáselles formato aos enderezos e agóchanse as lecturas que levan máis de dúas horas sen actualizarse. A hora da última actualización aparece arriba. Esta web non é do Concello nin está respaldada por el.'
	},
	noWarrantyTitle: 'Sen garantías:',
	noWarranty: 'os datos poden chegar con atraso ou ter erros. Úsaos como orientación.',
	contact: {
		before:
			'Como desenvolvedor, a miña intención é achegar unha ferramenta útil á comunidade de Vigo. Se tes dúbidas, podes contactarme',
		link: 'na miña web persoal <3',
		after: ''
	}
};

export const MESSAGES: Record<Lang, Messages> = { es, gl };

const KEY = Symbol('i18n');

/** La página fija el idioma para todos los componentes de dentro. */
export function setLang(get: () => Lang): void {
	setContext(KEY, get);
}

/** Textos del idioma actual. Fuera de una página con idioma, castellano. */
export function useI18n(): { readonly lang: Lang; readonly m: Messages } {
	const get = getContext<(() => Lang) | undefined>(KEY) ?? (() => 'es');
	return {
		get lang() {
			return get();
		},
		get m() {
			return MESSAGES[get()];
		}
	};
}
