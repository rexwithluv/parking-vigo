<script lang="ts">
	import { onMount } from 'svelte';
	import Footer from '@/footer.svelte';
	import ParkingCard from '@/parking-card.svelte';
	import {
		fetchJsonArray,
		INFO_URL,
		isStale,
		latestUpdate,
		LIVE_URL,
		mergeParkings,
		sortParkings,
		type LiveParkingDto,
		type ParkingInfoDto,
		type SortMode
	} from '@/parkings';

	// El Concello publica una lectura por minuto, más o menos
	const REFRESH_SECONDS = 60;

	let live: LiveParkingDto[] = $state([]);
	let info: ParkingInfoDto[] = $state([]);
	let isLoading = $state(true);
	let liveError = $state(false);
	let now = $state(new Date());

	let sortMode: SortMode = $state('name');
	let showWithoutData = $state(false);

	let parkings = $derived(mergeParkings(live, info));
	let withData = $derived(sortParkings(parkings, sortMode).filter((p) => p.live));
	let withoutData = $derived(sortParkings(parkings, 'name').filter((p) => !p.live));
	let lastUpdate = $derived(latestUpdate(parkings));
	let stale = $derived(isStale(lastUpdate, now));

	const timeFormat = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

	function relative(date: Date): string {
		const minutes = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60_000));
		if (minutes < 1) return 'hace menos de un minuto';
		if (minutes < 60) return `hace ${minutes} min`;
		const hours = Math.floor(minutes / 60);
		return hours < 48 ? `hace ${hours} h` : `hace ${Math.floor(hours / 24)} días`;
	}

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

		Promise.all([loadLive(), loadInfo()]).finally(() => (isLoading = false));
		start();

		const clock = setInterval(() => (now = new Date()), 30_000);
		document.addEventListener('visibilitychange', onVisibility);

		return () => {
			stop();
			clearInterval(clock);
			document.removeEventListener('visibilitychange', onVisibility);
		};
	});
</script>

<svelte:head>
	<title>Plazas libres en los parkings de Vigo</title>
	<meta
		name="description"
		content="Consulta en tiempo real cuántas plazas libres quedan en los parkings de Vigo, con datos abiertos del Concello."
	/>
</svelte:head>

<div class="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-900">
	<header class="px-4 pt-6 pb-4 text-center md:pt-10">
		<h1
			class="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl dark:text-white"
		>
			Plazas Libres en Parkings de Vigo
		</h1>

		<p class="mt-3 text-lg font-medium text-gray-700 dark:text-gray-300" aria-live="polite">
			{#if isLoading}
				Cargando datos…
			{:else if lastUpdate}
				Datos de las {timeFormat.format(lastUpdate)}
				<span class="text-gray-500 dark:text-gray-400">({relative(lastUpdate)})</span>
			{:else}
				Sin datos en tiempo real ahora mismo
			{/if}
		</p>

		<p class="mt-1 text-sm text-gray-600 dark:text-gray-400">
			Hecho con <span class="text-red-600 dark:text-red-400">&lt;3</span> por
			<a
				href="https://rexwithluv.dev"
				class="text-red-700 underline hover:text-red-600 dark:text-red-400 dark:hover:text-red-300"
			>
				@rexwithluv
			</a>
		</p>
	</header>

	<main class="mx-auto w-full max-w-4xl flex-grow px-4 pb-10">
		{#if liveError}
			<p
				role="alert"
				class="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-200 dark:ring-red-900"
			>
				No se han podido actualizar los datos del Concello. {live.length > 0
					? 'Se muestran los últimos que llegaron;'
					: ''} lo vuelvo a intentar en un minuto.
			</p>
		{:else if stale}
			<p
				role="status"
				class="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-900 ring-1 ring-yellow-200 dark:bg-yellow-950 dark:text-yellow-100 dark:ring-yellow-900"
			>
				El Concello lleva un rato sin publicar datos nuevos, así que la ocupación real puede ser
				distinta.
			</p>
		{/if}

		<div
			class="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-700 dark:text-gray-300"
		>
			<label class="inline-flex items-center gap-2">
				Ordenar por
				<select
					bind:value={sortMode}
					class="rounded-md border border-gray-300 bg-white px-2 py-1 dark:border-gray-600 dark:bg-gray-800"
				>
					<option value="name">Nombre</option>
					<option value="free">Más plazas libres</option>
				</select>
			</label>

			<label class="inline-flex cursor-pointer items-center gap-2">
				<input type="checkbox" bind:checked={showWithoutData} class="h-4 w-4 rounded" />
				Ver también los parkings sin datos en tiempo real
			</label>
		</div>

		{#if isLoading}
			<ul class="space-y-3" aria-hidden="true">
				{#each { length: 6 }, i (i)}
					<li class="h-28 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800"></li>
				{/each}
			</ul>
		{:else}
			<h2 class="sr-only">Parkings con datos en tiempo real</h2>
			{#if withData.length > 0}
				<ul class="space-y-3">
					{#each withData as parking (parking.id)}
						<li><ParkingCard {parking} {now} /></li>
					{/each}
				</ul>
			{:else}
				<p class="text-center text-gray-600 dark:text-gray-400">
					Ahora mismo ningún parking está publicando su ocupación.
				</p>
			{/if}

			{#if showWithoutData && withoutData.length > 0}
				<h2 class="mt-10 mb-1 text-xl font-bold text-gray-900 dark:text-white">
					Sin datos en tiempo real
				</h2>
				<p class="mb-3 text-sm text-gray-600 dark:text-gray-400">
					Estos {withoutData.length} parkings no publican su ocupación, pero aquí tienes cómo llegar y
					cómo contactar con ellos.
				</p>
				<ul class="space-y-3">
					{#each withoutData as parking (parking.id)}
						<li><ParkingCard {parking} {now} /></li>
					{/each}
				</ul>
			{/if}
		{/if}
	</main>

	<Footer />
</div>
