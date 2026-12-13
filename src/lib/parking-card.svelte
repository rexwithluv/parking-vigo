<script lang="ts">
	import { directionsUrl, LEVEL_LABEL, levelOf, type Parking } from '@/parkings';

	let { parking, now }: { parking: Parking; now: Date } = $props();

	let live = $derived(parking.live);
	let level = $derived(levelOf(live));
	let hasDetails = $derived(Boolean(parking.address || parking.phone || parking.web));

	// Algún parking deja de actualizarse mientras el resto sigue: se avisa en su tarjeta
	let staleMinutes = $derived(
		live?.updatedAt ? Math.floor((now.getTime() - live.updatedAt.getTime()) / 60_000) : 0
	);

	const stripe: Record<string, string> = {
		free: 'bg-green-500',
		busy: 'bg-yellow-400',
		'almost-full': 'bg-orange-500',
		full: 'bg-red-600',
		unknown: 'bg-gray-300 dark:bg-gray-600'
	};
	const number: Record<string, string> = {
		free: 'text-green-700 dark:text-green-400',
		busy: 'text-yellow-700 dark:text-yellow-300',
		'almost-full': 'text-orange-700 dark:text-orange-400',
		full: 'text-red-700 dark:text-red-400',
		unknown: 'text-gray-500'
	};
</script>

<article
	class="relative overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700"
>
	<div class="absolute inset-y-0 left-0 w-2 {stripe[level]}" aria-hidden="true"></div>

	<div class="flex items-start gap-4 py-4 pr-4 pl-6">
		<div class="min-w-0 flex-grow">
			<h3 class="text-lg leading-tight font-semibold text-gray-900 dark:text-gray-50">
				{parking.name}
			</h3>

			{#if live}
				<p class="mt-1 text-sm text-gray-600 dark:text-gray-300">
					<span class="font-medium {number[level]}">{LEVEL_LABEL[level]}</span>
					· {live.occupancy}% ocupado
				</p>

				<div
					class="mt-2 h-2 w-full max-w-xs overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
					role="meter"
					aria-label="Ocupación"
					aria-valuemin="0"
					aria-valuemax="100"
					aria-valuenow={live.occupancy}
					aria-valuetext="{live.occupancy}% ocupado"
				>
					<div class="h-full rounded-full {stripe[level]}" style="width: {live.occupancy}%"></div>
				</div>

				{#if staleMinutes >= 30}
					<p class="mt-2 text-xs text-orange-700 dark:text-orange-400">
						Este parking no se actualiza desde hace {staleMinutes >= 120
							? `${Math.floor(staleMinutes / 60)} horas`
							: `${staleMinutes} min`}
					</p>
				{/if}
			{/if}
		</div>

		<div class="flex-shrink-0 text-right">
			{#if live}
				<p class="text-3xl leading-none font-extrabold {number[level]}">{live.free}</p>
				<p class="mt-1 text-xs text-gray-600 dark:text-gray-400">
					libres de {live.total}
				</p>
			{:else}
				<p class="mt-1 text-xs text-gray-600 dark:text-gray-400">Sin datos en tiempo real</p>
			{/if}
		</div>
	</div>

	<div
		class="flex flex-wrap items-start gap-x-4 gap-y-2 border-t border-gray-100 py-2 pr-4 pl-6 text-sm dark:border-gray-700"
	>
		<a
			href={directionsUrl(parking)}
			target="_blank"
			rel="noopener noreferrer"
			class="font-medium text-red-700 underline-offset-2 hover:underline dark:text-red-400"
		>
			Cómo llegar<span class="sr-only"> a {parking.name} (se abre en Google Maps)</span>
		</a>

		{#if hasDetails}
			<details class="group w-full sm:w-auto sm:flex-grow">
				<summary
					class="cursor-pointer text-gray-600 select-none hover:text-gray-900 dark:text-gray-300 dark:hover:text-white"
				>
					Dirección y contacto
				</summary>
				<dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-gray-700 dark:text-gray-300">
					{#if parking.address}
						<dt class="text-gray-500 dark:text-gray-400">Dirección</dt>
						<dd>{parking.address}</dd>
					{/if}
					{#if parking.phone}
						<dt class="text-gray-500 dark:text-gray-400">Teléfono</dt>
						<dd>
							<a class="underline" href="tel:{parking.phone}">{parking.phone}</a>
						</dd>
					{/if}
					{#if parking.web}
						<dt class="text-gray-500 dark:text-gray-400">Web</dt>
						<dd class="truncate">
							<a class="underline" href={parking.web} target="_blank" rel="noopener noreferrer"
								>{parking.web.replace(/^https?:\/\//, '')}</a
							>
						</dd>
					{/if}
				</dl>
			</details>
		{/if}
	</div>
</article>
