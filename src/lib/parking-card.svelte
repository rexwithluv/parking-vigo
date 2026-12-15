<script lang="ts">
	import { useI18n } from '#lib/i18n.ts';
	import { directionsUrl, levelOf, type Level, type Parking } from '#lib/parkings.ts';
	import { mapsApp, MAPS_APP_NAME } from '#lib/maps-app.svelte.ts';
	import { favorites } from '#lib/favorites.svelte.ts';

	let { parking, now, distance }: { parking: Parking; now: Date; distance?: string } = $props();

	const i18n = useI18n();
	let m = $derived(i18n.m);

	let live = $derived(parking.live);
	let level = $derived(levelOf(live));
	let hasDetails = $derived(Boolean(parking.address || parking.phone || parking.web));
	let isFavorite = $derived(favorites.has(parking.id));
	let detailsOpen = $state(false);

	// Algún parking deja de actualizarse mientras el resto sigue: se avisa en su tarjeta
	let staleMinutes = $derived(
		live?.updatedAt ? Math.floor((now.getTime() - live.updatedAt.getTime()) / 60_000) : 0
	);

	// Clases completas (Tailwind solo genera las que ve escritas enteras)
	const text: Record<Level, string> = {
		free: 'text-free',
		busy: 'text-busy',
		'almost-full': 'text-almost',
		full: 'text-full',
		unknown: 'text-muted'
	};
	const bar: Record<Level, string> = {
		free: 'bg-free-bar',
		busy: 'bg-busy-bar',
		'almost-full': 'bg-almost-bar',
		full: 'bg-full-bar',
		unknown: 'bg-track'
	};
</script>

<article class="flex flex-col gap-2.5 rounded-[18px] border border-line bg-card px-[18px] py-4">
	<div class="flex items-start justify-between gap-3">
		<div class="min-w-0">
			<h3 class="font-display text-[21px] leading-tight font-semibold">{parking.name}</h3>
			{#if parking.address}
				<p class="mt-0.5 text-[13px] text-muted">{parking.address}</p>
			{/if}
			{#if distance}
				<p class="mt-0.5 text-[13px] font-semibold">{m.distance(distance)}</p>
			{/if}
		</div>

		{#if live}
			<div class="shrink-0 text-right">
				<p class="font-display text-4xl leading-none font-bold {text[level]}">{live.free}</p>
				<p class="mt-0.5 text-xs text-muted">{m.freeOf(live.total)}</p>
			</div>
		{/if}
	</div>

	{#if live}
		<div
			class="h-2.5 overflow-hidden rounded-full bg-track"
			role="meter"
			aria-label={m.occupancyOf(parking.name)}
			aria-valuemin="0"
			aria-valuemax="100"
			aria-valuenow={live.occupancy}
			aria-valuetext={m.occupied(live.occupancy)}
		>
			<div class="h-full rounded-full {bar[level]}" style="width: {live.occupancy}%"></div>
		</div>
	{/if}

	<div class="-my-2 flex items-center justify-between gap-3 text-[13px]">
		{#if live}
			<span class="font-semibold {text[level]}">
				{m.level[level]} · {m.occupied(live.occupancy)}
			</span>
		{:else}
			<span class="text-muted">{m.withoutDataHeading}</span>
		{/if}
		<a
			href={directionsUrl(parking, mapsApp.app)}
			target="_blank"
			rel="noopener noreferrer"
			class="inline-flex min-h-11 shrink-0 items-center font-semibold underline decoration-1 underline-offset-4"
		>
			{m.directions}<span class="sr-only">
				{m.directionsTo(parking.name, MAPS_APP_NAME[mapsApp.app])}
			</span>
		</a>
	</div>

	{#if live && staleMinutes >= 30}
		<p class="text-[13px] text-almost">
			{m.notUpdatedFor(staleMinutes)}
		</p>
	{/if}

	<!-- Texto subrayado, como los enlaces: se ve que se puede tocar -->
	<div class="-mt-2 -mb-3 flex items-start justify-between gap-3 text-[13px]">
		{#if hasDetails}
			<details class="min-w-0 flex-1 text-muted" bind:open={detailsOpen}>
				<summary
					class="flex min-h-11 cursor-pointer list-none items-center font-medium text-ink underline decoration-muted decoration-1 underline-offset-4 select-none [&::-webkit-details-marker]:hidden"
				>
					{detailsOpen ? m.hideDetails : m.showDetails}
				</summary>
				<dl class="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 pb-3">
					{#if parking.address}
						<dt>{m.address}</dt>
						<dd class="text-ink">{parking.address}</dd>
					{/if}
					{#if parking.phone}
						<dt>{m.phone}</dt>
						<dd><a href="tel:{parking.phone}">{parking.phone}</a></dd>
					{/if}
					{#if parking.web}
						<dt>{m.web}</dt>
						<dd class="truncate">
							<a href={parking.web} target="_blank" rel="noopener noreferrer">
								{parking.web.replace(/^https?:\/\//, '')}
							</a>
						</dd>
					{/if}
				</dl>
			</details>
		{:else}
			<span></span>
		{/if}

		<!-- Estrella: hueca si no es favorito, rellena si lo es. El nombre accesible no cambia y el
		     estado lo da aria-pressed. -->
		<button
			type="button"
			onclick={() => favorites.toggle(parking.id)}
			aria-pressed={isFavorite}
			aria-label={m.favorite(parking.name)}
			title={isFavorite ? m.removeFavorite : m.addFavorite}
			class="-mr-2.5 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full {isFavorite
				? 'text-busy-bar'
				: 'text-muted'}"
		>
			<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
				<path
					d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.1 5.9L12 16.5l-5.3 2.9 1.1-5.9-4.4-4.1 6-.7z"
					fill={isFavorite ? 'currentColor' : 'none'}
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linejoin="round"
				/>
			</svg>
		</button>
	</div>
</article>
