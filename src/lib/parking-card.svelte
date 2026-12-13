<script lang="ts">
	import { directionsUrl, LEVEL_LABEL, levelOf, type Level, type Parking } from '@/parkings';

	let { parking, now }: { parking: Parking; now: Date } = $props();

	let live = $derived(parking.live);
	let level = $derived(levelOf(live));
	let hasDetails = $derived(Boolean(parking.address || parking.phone || parking.web));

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
		</div>

		{#if live}
			<div class="shrink-0 text-right">
				<p class="font-display text-4xl leading-none font-bold {text[level]}">{live.free}</p>
				<p class="mt-0.5 text-xs text-muted">libres de {live.total}</p>
			</div>
		{/if}
	</div>

	{#if live}
		<div
			class="h-2.5 overflow-hidden rounded-full bg-track"
			role="meter"
			aria-label="Ocupación de {parking.name}"
			aria-valuemin="0"
			aria-valuemax="100"
			aria-valuenow={live.occupancy}
			aria-valuetext="{live.occupancy} % ocupado"
		>
			<div class="h-full rounded-full {bar[level]}" style="width: {live.occupancy}%"></div>
		</div>
	{/if}

	<div class="-my-2 flex items-center justify-between gap-3 text-[13px]">
		{#if live}
			<span class="font-semibold {text[level]}"
				>{LEVEL_LABEL[level]} · {live.occupancy} % ocupado</span
			>
		{:else}
			<span class="text-muted">Sin datos en tiempo real</span>
		{/if}
		<a
			href={directionsUrl(parking)}
			target="_blank"
			rel="noopener noreferrer"
			class="inline-flex min-h-11 shrink-0 items-center font-semibold"
		>
			Cómo llegar<span class="sr-only"> a {parking.name} (se abre en Google Maps)</span>
		</a>
	</div>

	{#if live && staleMinutes >= 30}
		<p class="text-[13px] text-almost">
			Este parking no se actualiza desde hace {staleMinutes >= 120
				? `${Math.floor(staleMinutes / 60)} horas`
				: `${staleMinutes} min`}.
		</p>
	{/if}

	{#if hasDetails}
		<details class="-mt-2 -mb-3 text-[13px] text-muted">
			<summary class="flex min-h-11 cursor-pointer items-center font-medium text-ink select-none">
				Dirección y contacto
			</summary>
			<dl class="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 pb-1">
				{#if parking.address}
					<dt>Dirección</dt>
					<dd class="text-ink">{parking.address}</dd>
				{/if}
				{#if parking.phone}
					<dt>Teléfono</dt>
					<dd><a href="tel:{parking.phone}">{parking.phone}</a></dd>
				{/if}
				{#if parking.web}
					<dt>Web</dt>
					<dd class="truncate">
						<a href={parking.web} target="_blank" rel="noopener noreferrer"
							>{parking.web.replace(/^https?:\/\//, '')}</a
						>
					</dd>
				{/if}
			</dl>
		</details>
	{/if}
</article>
