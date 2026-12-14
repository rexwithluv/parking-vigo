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

	function draw(leaflet: typeof import('leaflet'), list: Parking[], m: Messages): void {
		if (!map) return;
		markers?.remove();
		markers = leaflet.layerGroup();

		for (const p of list) {
			if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) continue;
			const level = levelOf(p.live);
			const label = document.createElement('span');
			label.className = `map-pin level-${level}`;
			label.textContent = p.live ? String(p.live.free) : '–';

			const title = p.live ? m.pinLive(p.name, p.live.free, m.level[level]) : m.pinNoData(p.name);

			leaflet
				.marker([p.lat, p.lon], {
					icon: leaflet.divIcon({ html: label, className: 'map-pin-wrap', iconSize: undefined }),
					title,
					alt: title,
					keyboard: true,
					// Los que tienen datos, por encima de los grises
					zIndexOffset: p.live ? 1000 : 0
				})
				.bindPopup(() => popupContent(p, m), { closeButton: true })
				// Leaflet pone el texto en title, pero un lector de pantalla leería solo el número:
				// el nombre accesible tiene que ser la frase entera
				.on('add', (event) => event.target.getElement()?.setAttribute('aria-label', title))
				.addTo(markers);
		}
		markers.addTo(map);

		// Se encuadra una sola vez, para no mover el mapa al actualizarse cada minuto
		const withData = list.filter((p) => p.live);
		if (!fitted && withData.length > 0) {
			map.fitBounds(leaflet.latLngBounds(withData.map((p) => [p.lat, p.lon])), {
				padding: [40, 40],
				maxZoom: 16
			});
			fitted = true;
		}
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
