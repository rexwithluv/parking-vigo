<script lang="ts">
	import { onMount } from 'svelte';
	import type { Map as LeafletMap, LayerGroup } from 'leaflet';
	import { useI18n, type Messages } from '#lib/i18n.ts';
	import { LOCALE } from '#lib/i18n.ts';
	import type { Place } from '#lib/places.ts';
	import { mapsApp, MAPS_APP_NAME } from '#lib/maps-app.svelte.ts';
	import {
		directionsUrl,
		distanceMeters,
		formatDistance,
		levelOf,
		type Parking,
		type Position
	} from '#lib/parkings.ts';

	let { parkings, place = null }: { parkings: Parking[]; place?: Place | null } = $props();

	const i18n = useI18n();
	let m = $derived(i18n.m);

	// Centro de Vigo, por si aún no hay parkings que encuadrar
	const VIGO: [number, number] = [42.2328, -8.7226];

	let container: HTMLDivElement | undefined = $state();
	let L: typeof import('leaflet') | undefined = $state();
	let map: LeafletMap | undefined;
	let markers: LayerGroup | undefined;
	let fitted = false;

	// Ubicación en el mapa: solo si se pulsa «Mi ubicación», en memoria y mientras el mapa esté
	// abierto y la página en pantalla. Se sigue con watchPosition, que avisa cada vez que cambia.
	let tracking = $state(false);
	let locationStatus: 'locating' | 'on' | 'denied' | 'error' | null = $state(null);
	let watchId: number | undefined;
	let me:
		| { position: Position; dot: import('leaflet').Marker; accuracy: import('leaflet').Circle }
		| undefined;
	let centered = false;

	let locationMessage = $derived(
		locationStatus === 'locating'
			? m.locating
			: locationStatus === 'on'
				? m.trackingOn
				: locationStatus === 'denied'
					? m.locationDenied
					: locationStatus === 'error'
						? m.locationError
						: ''
	);

	function startWatch(): void {
		if (watchId !== undefined) return;
		watchId = navigator.geolocation.watchPosition(onPosition, onPositionError, {
			enableHighAccuracy: true,
			maximumAge: 5_000,
			timeout: 30_000
		});
	}

	function stopWatch(): void {
		if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
		watchId = undefined;
	}

	function forgetPosition(): void {
		me?.dot.remove();
		me?.accuracy.remove();
		me = undefined;
		centered = false;
	}

	function toggleLocation(): void {
		if (tracking) {
			tracking = false;
			stopWatch();
			forgetPosition();
			locationStatus = null;
			return;
		}
		tracking = true;
		locationStatus = 'locating';
		startWatch();
	}

	function onPosition({ coords }: GeolocationPosition): void {
		if (!map || !L || !tracking) return;
		const position = { lat: coords.latitude, lon: coords.longitude };
		const latlng: [number, number] = [position.lat, position.lon];
		// La precisión real, con un tope para que un dato malo no tape medio mapa
		const radius = Math.min(coords.accuracy, 500);
		if (me) {
			me.position = position;
			me.dot.setLatLng(latlng);
			me.accuracy.setLatLng(latlng).setRadius(radius);
		} else {
			const accuracy = L.circle(latlng, {
				radius,
				className: 'map-me-accuracy',
				interactive: false
			}).addTo(map);
			const dot = L.marker(latlng, {
				icon: L.divIcon({ className: 'map-me', iconSize: [20, 20] }),
				interactive: false,
				keyboard: false,
				// Por debajo de los parkings, para no tapar su número
				zIndexOffset: -3000
			}).addTo(map);
			dot.getElement()?.setAttribute('aria-hidden', 'true');
			me = { position, dot, accuracy };
		}
		// Solo se centra la primera vez: luego se puede mover el mapa sin que vuelva solo
		if (!centered) {
			map.setView(latlng, Math.max(map.getZoom(), 15));
			centered = true;
		}
		locationStatus = 'on';
	}

	function onPositionError(error: GeolocationPositionError): void {
		if (error.code === error.PERMISSION_DENIED) {
			tracking = false;
			stopWatch();
			forgetPosition();
			locationStatus = 'denied';
		} else if (!me) {
			// Si ya hay una posición, se deja la última y se sigue intentando
			locationStatus = 'error';
		}
	}

	// Con la app en segundo plano no se pide la ubicación; al volver, se retoma
	function onVisibility(): void {
		if (document.hidden) stopWatch();
		else if (tracking) startWatch();
	}

	// Los textos vienen de los datos del Concello: se montan con textContent, nunca como HTML
	function popupContent(p: Parking, m: Messages): HTMLElement {
		const root = document.createElement('div');
		root.className = 'map-popup';

		const name = document.createElement('p');
		name.className = 'map-popup-name';
		name.textContent = p.name;
		root.append(name);

		if (p.address) {
			const address = document.createElement('p');
			address.className = 'map-popup-address';
			address.textContent = p.address;
			root.append(address);
		}
		// Desde donde estás si lo has pedido; si no, desde el sitio buscado
		const from = me?.position ?? place;
		if (from) {
			const distance = document.createElement('p');
			distance.className = 'map-popup-distance';
			const text = formatDistance(distanceMeters(from, p), LOCALE[i18n.lang]);
			distance.textContent = me || !place ? m.distance(text) : m.distanceFrom(text, place.name);
			root.append(distance);
		}

		// Lo mismo que en la tarjeta: plazas libres, barra de ocupación y nivel con el porcentaje
		const level = levelOf(p.live);
		const status = document.createElement('p');
		status.className = `map-popup-status level-${level}`;
		if (p.live) {
			const free = document.createElement('p');
			free.className = 'map-popup-free';
			const number = document.createElement('strong');
			number.className = `level-${level}`;
			number.textContent = String(p.live.free);
			free.append(number, ` ${m.freeOf(p.live.total)}`);

			const meter = document.createElement('div');
			meter.className = 'map-popup-meter';
			meter.setAttribute('role', 'meter');
			meter.setAttribute('aria-label', m.occupancyOf(p.name));
			meter.setAttribute('aria-valuemin', '0');
			meter.setAttribute('aria-valuemax', '100');
			meter.setAttribute('aria-valuenow', String(p.live.occupancy));
			meter.setAttribute('aria-valuetext', m.occupied(p.live.occupancy));
			const bar = document.createElement('div');
			bar.className = `level-${level}`;
			bar.style.width = `${p.live.occupancy}%`;
			meter.append(bar);

			status.textContent = `${m.level[level]} · ${m.occupied(p.live.occupancy)}`;
			root.append(free, meter, status);
		} else {
			status.textContent = m.withoutDataHeading;
			root.append(status);
		}

		const link = document.createElement('a');
		link.href = directionsUrl(p, mapsApp.app);
		link.target = '_blank';
		link.rel = 'noopener noreferrer';
		link.textContent = m.directions;
		const linkContext = document.createElement('span');
		linkContext.className = 'sr-only';
		linkContext.textContent = m.directionsTo(p.name, MAPS_APP_NAME[mapsApp.app]);
		link.append(linkContext);
		root.append(link);

		return root;
	}

	// Marcadores más cerca que esto (en píxeles, de centro a centro) se tapan entre sí
	const OVERLAP_X = 48;
	const OVERLAP_Y = 34;

	type Group = { members: Parking[]; point: import('leaflet').Point };

	let current: { list: Parking[]; m: Messages } | undefined;
	// Al tocar un grupo se acerca el mapa y luego el foco pasa a este parking
	let focusAfterZoom: Parking | undefined;
	// Primer parking de cada marcador, para no perder el foco al redibujar
	let markerParking = new WeakMap<Element, Parking>();

	/**
	 * Junta los parkings que, con el zoom actual, quedarían uno encima de otro. Cada grupo se
	 * dibuja en el centro de los suyos, así que se repite hasta que ningún par se toca.
	 */
	function groupByOverlap(list: Parking[]): Group[] {
		if (!map) return [];
		const groups: Group[] = list
			.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
			.map((p) => ({ members: [p], point: map!.latLngToLayerPoint([p.lat, p.lon]) }));

		const overlapping = (a: Group, b: Group) =>
			Math.abs(a.point.x - b.point.x) < OVERLAP_X && Math.abs(a.point.y - b.point.y) < OVERLAP_Y;

		let merged = true;
		while (merged) {
			merged = false;
			for (let i = 0; i < groups.length && !merged; i++) {
				for (let j = i + 1; j < groups.length && !merged; j++) {
					if (!overlapping(groups[i], groups[j])) continue;
					const [a, b] = [groups[i], groups[j]];
					const total = a.members.length + b.members.length;
					a.point = a.point
						.multiplyBy(a.members.length)
						.add(b.point.multiplyBy(b.members.length))
						.divideBy(total);
					a.members.push(...b.members);
					groups.splice(j, 1);
					merged = true;
				}
			}
		}
		return groups;
	}

	// Leaflet pone el texto en title, pero un lector de pantalla leería solo el número: el nombre
	// accesible tiene que ser la frase entera
	function labelMarker(marker: import('leaflet').Marker, title: string, first: Parking): void {
		const element = marker.getElement();
		if (!element) return;
		element.setAttribute('aria-label', title);
		markerParking.set(element, first);
	}

	function parkingMarker(leaflet: typeof import('leaflet'), p: Parking, m: Messages) {
		const level = levelOf(p.live);
		const label = document.createElement('span');
		label.className = `map-pin level-${level}`;
		label.textContent = p.live ? String(p.live.free) : '–';

		const title = p.live ? m.pinLive(p.name, p.live.free, m.level[level]) : m.pinNoData(p.name);

		return leaflet
			.marker([p.lat, p.lon], {
				icon: leaflet.divIcon({ html: label, className: 'map-pin-wrap', iconSize: undefined }),
				title,
				alt: title,
				keyboard: true,
				// Los que tienen datos, por encima de los grises
				zIndexOffset: p.live ? 1000 : 0
			})
			.bindPopup(() => popupContent(p, m), {
				closeButton: true,
				// Que no quede debajo de los botones de zoom ni de «Mi ubicación»
				autoPanPaddingTopLeft: [60, 64],
				autoPanPaddingBottomRight: [16, 16]
			})
			.on('add', (event) => labelMarker(event.target, title, p));
	}

	function groupMarker(leaflet: typeof import('leaflet'), { members, point }: Group, m: Messages) {
		members = [...members].sort((a, b) => a.name.localeCompare(b.name, 'es'));
		const live = members.filter((p) => p.live);
		const free = live.reduce((sum, p) => sum + (p.live?.free ?? 0), 0);
		const bounds = leaflet.latLngBounds(members.map((p) => [p.lat, p.lon]));

		const label = document.createElement('span');
		label.className = 'map-pin map-group';
		label.textContent = live.length > 0 ? String(free) : '–';
		// Cuántos son va en la burbuja, dibujada con CSS: así el texto del botón es solo el número
		// de plazas, que es con lo que empieza su nombre (para quien lo use por voz)
		label.dataset.count = String(members.length);

		const title = m.groupLabel(
			members.map((p) => p.name),
			live.length > 0 ? free : undefined
		);

		// Al menos dos niveles más de zoom, para que el grupo se separe enseguida
		function zoomIn(): void {
			if (!map) return;
			const zoom = Math.min(
				map.getMaxZoom(),
				Math.max(map.getZoom() + 2, map.getBoundsZoom(bounds, false, leaflet.point(96, 96)))
			);
			focusAfterZoom = members[0];
			map.setView(bounds.getCenter(), zoom);
		}

		return (
			leaflet
				.marker(map!.layerPointToLatLng(point), {
					icon: leaflet.divIcon({ html: label, className: 'map-pin-wrap', iconSize: undefined }),
					title,
					alt: title,
					keyboard: true,
					zIndexOffset: 2000
				})
				.on('add', (event) => labelMarker(event.target, title, members[0]))
				.on('click', zoomIn)
				// Leaflet pasa el teclado como keypress, no como click; es un botón: Intro o espacio
				.on('keypress', (event) => {
					const key = (event as import('leaflet').LeafletKeyboardEvent).originalEvent.key;
					if (key === 'Enter' || key === ' ') {
						event.originalEvent.preventDefault();
						zoomIn();
					}
				})
		);
	}

	function draw(leaflet: typeof import('leaflet'), list: Parking[], m: Messages): void {
		if (!map) return;

		// Se encuadra una sola vez, para no mover el mapa al actualizarse cada minuto
		const withData = list.filter((p) => p.live);
		if (!fitted && withData.length > 0) {
			// Leaflet mide el contenedor al crearse, a veces antes de que tenga su tamaño final
			map.invalidateSize();
			map.fitBounds(leaflet.latLngBounds(withData.map((p) => [p.lat, p.lon])), {
				padding: [40, 40],
				maxZoom: 16
			});
			fitted = true;
		}

		current = { list, m };
		// Si el foco está en un marcador, al redibujar pasa al que tenga ese mismo parking
		const active = document.activeElement;
		const keepFocus =
			focusAfterZoom ??
			(active && container?.contains(active) ? markerParking.get(active) : undefined);
		focusAfterZoom = undefined;

		markers?.remove();
		markers = leaflet.layerGroup();
		let focusTarget: import('leaflet').Marker | undefined;
		for (const group of groupByOverlap(list)) {
			const marker =
				group.members.length === 1
					? parkingMarker(leaflet, group.members[0], m)
					: groupMarker(leaflet, group, m);
			marker.addTo(markers);
			if (keepFocus && group.members.includes(keepFocus)) focusTarget = marker;
		}
		markers.addTo(map);

		focusTarget?.getElement()?.focus();
	}

	onMount(() => {
		let cancelled = false;

		// Leaflet solo se descarga si alguien abre el mapa
		(async () => {
			const [leaflet] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]);
			if (cancelled || !container) return;

			map = leaflet.map(container, { center: VIGO, zoom: 14, zoomControl: false });
			// Los controles de Leaflet vienen en inglés
			leaflet.control.zoom({ zoomInTitle: m.zoomIn, zoomOutTitle: m.zoomOut }).addTo(map);
			map.on('popupopen', (event) =>
				event.popup
					.getElement()
					?.querySelector('.leaflet-popup-close-button')
					?.setAttribute('aria-label', m.closePopup)
			);
			// Sin la bandera que Leaflet añade por defecto: solo texto
			map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
			leaflet
				.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
					maxZoom: 19,
					attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">${m.mapAttribution}</a>`
				})
				.addTo(map);
			// Con otro zoom cambia qué marcadores se tapan
			map.on('zoomend', () => {
				if (current) draw(leaflet, current.list, current.m);
			});
			L = leaflet;
		})();

		document.addEventListener('visibilitychange', onVisibility);

		return () => {
			cancelled = true;
			stopWatch();
			document.removeEventListener('visibilitychange', onVisibility);
			map?.remove();
			map = undefined;
		};
	});

	// Se redibuja con datos nuevos
	$effect(() => {
		if (L) draw(L, parkings, m);
	});

	// El sitio buscado: una marca y el mapa centrado en él
	let placeMarker: import('leaflet').Marker | undefined;
	$effect(() => {
		placeMarker?.remove();
		placeMarker = undefined;
		if (!L || !map || !place) return;
		const latlng: [number, number] = [place.lat, place.lon];
		placeMarker = L.marker(latlng, {
			icon: L.divIcon({ className: 'map-place', iconSize: [22, 22], iconAnchor: [11, 22] }),
			interactive: false,
			keyboard: false,
			zIndexOffset: -2000
		}).addTo(map);
		placeMarker.getElement()?.setAttribute('aria-hidden', 'true');
		map.setView(latlng, Math.max(map.getZoom(), 15));
		// Que el encuadre inicial no lo mueva de ahí
		fitted = true;
	});
</script>

<div class="relative">
	<div
		bind:this={container}
		class="parking-map h-[65vh] min-h-80 w-full overflow-hidden rounded-[18px] border border-line bg-track"
		role="region"
		aria-label={m.mapLabel}
	></div>
	<!-- Encima del mapa, arriba a la derecha (los controles de Leaflet van a la izquierda) -->
	<button
		type="button"
		aria-pressed={tracking}
		onclick={toggleLocation}
		class="absolute top-2.5 right-2.5 z-[1000] inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold shadow-md {tracking
			? 'border-ink bg-ink text-bg'
			: 'border-line bg-card text-ink'}"
	>
		<svg
			viewBox="0 0 24 24"
			class="h-4 w-4"
			aria-hidden="true"
			fill="none"
			stroke="currentColor"
			stroke-width="2.2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<circle cx="12" cy="12" r="4" />
			<path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
		</svg>
		{m.myLocation}
	</button>
</div>
<!-- Siempre en la página (vacío, oculto), para que los lectores de pantalla anuncien los cambios -->
<p
	role="status"
	class={locationMessage
		? `text-sm ${locationStatus === 'denied' || locationStatus === 'error' ? 'text-full' : 'text-muted'}`
		: 'sr-only'}
>
	{locationMessage}
</p>
