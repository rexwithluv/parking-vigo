<script lang="ts">
	import { onMount } from 'svelte';
	import type { Map as LeafletMap, LayerGroup } from 'leaflet';
	import { useI18n, type Messages } from '#lib/i18n.ts';
	import { directionsUrl, levelOf, type Parking } from '#lib/parkings.ts';

	let { parkings }: { parkings: Parking[] } = $props();

	const i18n = useI18n();
	let m = $derived(i18n.m);

	// Centro de Vigo, por si aún no hay parkings que encuadrar
	const VIGO: [number, number] = [42.2328, -8.7226];

	let container: HTMLDivElement | undefined = $state();
	let L: typeof import('leaflet') | undefined = $state();
	let map: LeafletMap | undefined;
	let markers: LayerGroup | undefined;
	let fitted = false;

	// Los textos vienen de los datos del Concello: se montan con textContent, nunca como HTML
	function popupContent(p: Parking, m: Messages): HTMLElement {
		const root = document.createElement('div');
		root.className = 'map-popup';

		const name = document.createElement('p');
		name.className = 'map-popup-name';
		name.textContent = p.name;
		root.append(name);

		const level = levelOf(p.live);
		const status = document.createElement('p');
		status.className = `map-popup-status level-${level}`;
		status.textContent = p.live
			? m.popupFree(p.live.free, p.live.total, m.level[level])
			: m.withoutDataHeading;
		root.append(status);

		if (p.address) {
			const address = document.createElement('p');
			address.className = 'map-popup-address';
			address.textContent = p.address;
			root.append(address);
		}

		const link = document.createElement('a');
		link.href = directionsUrl(p);
		link.target = '_blank';
		link.rel = 'noopener noreferrer';
		link.textContent = m.directions;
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
			.bindPopup(() => popupContent(p, m), { closeButton: true })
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
		const count = document.createElement('span');
		count.className = 'map-group-count';
		count.textContent = String(members.length);
		label.append(count);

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

		return () => {
			cancelled = true;
			map?.remove();
			map = undefined;
		};
	});

	// Se redibuja con datos nuevos
	$effect(() => {
		if (L) draw(L, parkings, m);
	});
</script>

<div
	bind:this={container}
	class="parking-map h-[65vh] min-h-80 w-full overflow-hidden rounded-[18px] border border-line bg-track"
	role="region"
	aria-label={m.mapLabel}
></div>
