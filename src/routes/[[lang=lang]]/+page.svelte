<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { LOCALE, setLang, useI18n, type Lang } from '#lib/i18n.ts';
	import Footer from '#lib/footer.svelte';
	import ParkingCard from '#lib/parking-card.svelte';
	import ParkingMap from '#lib/parking-map.svelte';
	import PlaceSearch from '#lib/place-search.svelte';
	import type { Place } from '#lib/places.ts';
	import { favorites } from '#lib/favorites.svelte.ts';
	import {
		fetchJsonArray,
		INFO_URL,
		isStale,
		latestUpdate,
		LIVE_URL,
		mergeParkings,
		sortByName,
		sortByDistance,
		distanceMeters,
		formatDistance,
		type Position,
		type LiveParkingDto,
		type Parking,
		type ParkingInfoDto
	} from '#lib/parkings.ts';

	// /gl/ en gallego; la raíz, en castellano. Los componentes de dentro leen el idioma de aquí.
	let lang: Lang = $derived(page.params.lang === 'gl' ? 'gl' : 'es');
	setLang(() => lang);

	// El servidor pone el idioma en <html>; al cambiar de idioma sin recargar hay que ponerlo aquí
	$effect(() => {
		document.documentElement.lang = LOCALE[lang];
	});
	const i18n = useI18n();
	let m = $derived(i18n.m);

	// El Concello publica una lectura por minuto, más o menos
	const REFRESH_SECONDS = 60;

	let live: LiveParkingDto[] = $state([]);
	let info: ParkingInfoDto[] = $state([]);
	let isLoading = $state(true);
	let liveError = $state(false);
	let now = $state(new Date());

	let showWithoutData = $state(false);

	// Vista de lista o de mapa. Se guarda en la dirección (#mapa) para poder compartirla y para que
	// se mantenga al recargar, sin guardar nada en el navegador.
	type View = 'list' | 'map';
	let view: View = $state('list');

	function setView(next: View): void {
		view = next;
		history.replaceState(history.state, '', next === 'map' ? '#mapa' : location.pathname);
	}

	let parkings = $derived(mergeParkings(live, info));
	// Ubicación solo en memoria y solo si se pide con el botón: no se guarda ni se envía
	let position: Position | null = $state(null);
	let locating = $state(false);
	let locationStatus: 'sorted' | 'denied' | 'error' | null = $state(null);

	// O un sitio buscado: se ordena por cercanía a uno u otro, nunca a los dos
	let place: Place | null = $state(null);
	let origin = $derived(place ?? position);

	let sorted = $derived(origin ? sortByDistance(parkings, origin) : sortByName(parkings));

	function distanceTo(parking: Parking): string | undefined {
		if (!origin || !Number.isFinite(parking.lat) || !Number.isFinite(parking.lon)) return;
		const distance = formatDistance(distanceMeters(origin, parking), LOCALE[lang]);
		return place ? m.distanceFrom(distance, place.name) : m.distance(distance);
	}

	let locationMessage = $derived(
		locating
			? m.locating
			: locationStatus === 'sorted'
				? m.sortedNearby
				: locationStatus === 'denied'
					? m.locationDenied
					: locationStatus === 'error'
						? m.locationError
						: ''
	);

	function toggleNearby(): void {
		if (position) {
			position = null;
			locationStatus = null;
			return;
		}
		place = null;
		locating = true;
		locationStatus = null;
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				position = { lat: coords.latitude, lon: coords.longitude };
				locating = false;
				locationStatus = 'sorted';
			},
			(error) => {
				locating = false;
				locationStatus = error.code === error.PERMISSION_DENIED ? 'denied' : 'error';
			},
			{ enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 }
		);
	}
	let allWithData = $derived(sorted.filter((p) => p.live));
	// Los favoritos van arriba, tengan datos o no, y no se repiten abajo
	let favoriteList = $derived(sorted.filter((p) => favorites.has(p.id)));
	let withData = $derived(allWithData.filter((p) => !favorites.has(p.id)));
	let withoutData = $derived(sorted.filter((p) => !p.live && !favorites.has(p.id)));
	let lastUpdate = $derived(latestUpdate(parkings));
	let stale = $derived(isStale(lastUpdate, now));

	let timeFormat = $derived(
		new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', minute: '2-digit' })
	);

	function updatedText(date: Date): string {
		const minutes = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60_000));
		return m.updated(m.clock(date.getHours(), timeFormat.format(date)), m.ago(minutes));
	}

	// Al cambiar de idioma se mantiene la vista de mapa
	// Con la barra final, que es como se publican (gl/index.html) y así nginx no redirige
	function langHref(target: Lang): string {
		const href = resolve('/[[lang=lang]]', { lang: target === 'gl' ? 'gl' : undefined });
		return href.endsWith('/') ? href : `${href}/`;
	}

	let otherLanguageHref = $derived.by(() => {
		const href = langHref(lang === 'gl' ? 'es' : 'gl');
		return view === 'map' ? `${href}#mapa` : href;
	});

	async function loadInfo(): Promise<void> {
		try {
			info = await fetchJsonArray<ParkingInfoDto>(INFO_URL);
		} catch (error) {
			// Sin el listado general la app sigue funcionando, solo sin direcciones
			console.error('No se ha podido cargar el listado de parkings:', error);
		}
	}

	async function loadLive(): Promise<void> {
		try {
			live = await fetchJsonArray<LiveParkingDto>(LIVE_URL);
			liveError = false;
		} catch (error) {
			// Se conservan los últimos datos que llegaron y se avisa
			console.error('No se han podido recuperar los datos en tiempo real:', error);
			liveError = true;
		} finally {
			now = new Date();
		}
	}

	onMount(() => {
		let timer: ReturnType<typeof setInterval> | undefined;

		const start = () => {
			stop();
			timer = setInterval(loadLive, REFRESH_SECONDS * 1000);
		};
		const stop = () => clearInterval(timer);

		// Con la pestaña oculta no se pide nada; al volver se actualiza al momento
		const onVisibility = () => {
			if (document.hidden) {
				stop();
			} else {
				loadLive();
				if (info.length === 0) loadInfo();
				start();
			}
		};

		if (location.hash === '#mapa') view = 'map';
		const stopFavorites = favorites.load();

		Promise.all([loadLive(), loadInfo()]).finally(() => (isLoading = false));
		start();

		const clock = setInterval(() => (now = new Date()), 30_000);
		document.addEventListener('visibilitychange', onVisibility);

		return () => {
			stop();
			clearInterval(clock);
			document.removeEventListener('visibilitychange', onVisibility);
			stopFavorites();
		};
	});
</script>

<svelte:head>
	<title>{m.title}</title>
	<meta name="description" content={m.description} />
	<link rel="alternate" hreflang="es" href={langHref('es')} />
	<link rel="alternate" hreflang="gl" href={langHref('gl')} />
</svelte:head>

<div class="flex min-h-screen flex-col">
	<main
		class="mx-auto flex w-full max-w-5xl flex-grow flex-col gap-[18px] px-5 pt-8 pb-10 sm:px-8 sm:pt-14"
	>
		<header class="flex flex-col gap-2">
			<div class="flex items-center justify-between gap-4">
				<p class="text-[13px] font-semibold tracking-[0.12em] text-accent uppercase">
					{m.eyebrow}
				</p>
				<a
					href={otherLanguageHref}
					hreflang={lang === 'gl' ? 'es' : 'gl'}
					lang={lang === 'gl' ? 'es' : 'gl'}
					class="-my-3 inline-flex min-h-11 items-center text-sm font-semibold"
				>
					{m.otherLanguage}
				</a>
			</div>
			<h1 class="font-display text-[38px] leading-[1.05] font-bold sm:text-[52px]">
				{m.heading}
			</h1>
			<svg
				aria-hidden="true"
				width="140"
				height="14"
				viewBox="0 0 140 14"
				fill="none"
				class="stroke-accent"
				stroke-width="2.5"
				stroke-linecap="round"
			>
				<path d="M2 7c9-7 18-7 27 0s18 7 27 0 18-7 27 0 18 7 27 0 18-7 27 0" />
			</svg>
			<p class="text-[15px] leading-normal text-muted" aria-live="polite">
				{#if isLoading}
					{m.loading}
				{:else if lastUpdate}
					{updatedText(lastUpdate)}
				{:else}
					{m.noLiveData}
				{/if}
			</p>
		</header>

		{#if liveError}
			<p role="alert" class="rounded-2xl border border-full-bar bg-card p-4 text-sm">
				{live.length > 0 ? m.errorWithData : m.errorNoData}
				{m.retry}
			</p>
		{:else if stale}
			<p role="status" class="rounded-2xl border border-busy-bar bg-card p-4 text-sm">
				{m.stale}
			</p>
		{/if}

		<div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
			<div
				class="inline-flex rounded-full border border-line bg-card p-1 text-sm font-semibold"
				role="group"
				aria-label={m.view}
			>
				{#each [['list', m.list], ['map', m.map]] as const as [value, label] (value)}
					<button
						type="button"
						aria-pressed={view === value}
						onclick={() => setView(value)}
						class="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-5 {view ===
						value
							? 'bg-ink text-bg'
							: 'text-ink'}"
					>
						{label}
						{#if value === 'map'}
							<span
								class="rounded-full border px-1.5 text-[11px] leading-4 font-semibold tracking-wide uppercase {view ===
								'map'
									? 'border-bg/60'
									: 'border-line text-muted'}"
							>
								{m.beta}
							</span>
						{/if}
					</button>
				{/each}
			</div>

			<label class="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm">
				<input type="checkbox" bind:checked={showWithoutData} class="h-5 w-5 accent-free-bar" />
				{m.showWithoutData}
			</label>

			{#if view === 'list'}
				<button
					type="button"
					aria-pressed={position !== null}
					disabled={locating}
					onclick={toggleNearby}
					class="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold disabled:cursor-wait {position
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
						<path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z" />
						<circle cx="12" cy="9.5" r="2.5" />
					</svg>
					{m.sortNearby}
				</button>
			{/if}
		</div>

		<PlaceSearch
			selected={place}
			onselect={(chosen) => {
				place = chosen;
				position = null;
				locationStatus = null;
			}}
			onclear={() => (place = null)}
		/>

		<!-- Siempre en la página (vacío, oculto), para que los lectores de pantalla anuncien los cambios -->
		<p
			role="status"
			class={locationMessage
				? `text-sm ${locationStatus === 'sorted' || locating ? 'text-muted' : 'text-full'}`
				: 'sr-only'}
		>
			{locationMessage}
		</p>

		{#if isLoading}
			<ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
				{#each { length: 6 }, i (i)}
					<li class="h-36 animate-pulse rounded-[18px] bg-track"></li>
				{/each}
			</ul>
		{:else if view === 'map'}
			<h2 class="sr-only">{m.mapHeading}</h2>
			<!-- Los textos de Leaflet se fijan al crearlo: con otro idioma se crea de nuevo -->
			{#key lang}
				<ParkingMap parkings={showWithoutData ? parkings : allWithData} {place} />
			{/key}
			<p class="text-[13px] text-muted">
				{m.mapNote}
			</p>
		{:else}
			{#if favoriteList.length > 0}
				<div>
					<h2 class="font-display text-2xl font-bold">{m.favorites}</h2>
					<p class="mt-1 text-sm text-muted">{m.favoritesNote}</p>
				</div>
				<ul class="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each favoriteList as parking (parking.id)}
						<li><ParkingCard {parking} {now} distance={distanceTo(parking)} /></li>
					{/each}
				</ul>
				<h2 class="mt-6 font-display text-2xl font-bold">{m.rest}</h2>
			{:else}
				<h2 class="sr-only">{m.withDataHeading}</h2>
			{/if}
			{#if withData.length > 0}
				<ul class="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each withData as parking (parking.id)}
						<li><ParkingCard {parking} {now} distance={distanceTo(parking)} /></li>
					{/each}
				</ul>
			{:else if allWithData.length === 0}
				<p class="text-muted">{m.noneLive}</p>
			{/if}

			{#if showWithoutData && withoutData.length > 0}
				<div class="mt-6">
					<h2 class="font-display text-2xl font-bold">{m.withoutDataHeading}</h2>
					<p class="mt-1 text-sm text-muted">{m.withoutDataNote(withoutData.length)}</p>
				</div>
				<ul class="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each withoutData as parking (parking.id)}
						<li><ParkingCard {parking} {now} distance={distanceTo(parking)} /></li>
					{/each}
				</ul>
			{/if}
		{/if}
	</main>

	<Footer />
</div>
