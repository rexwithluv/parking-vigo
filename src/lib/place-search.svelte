<script lang="ts">
	import { useI18n } from '#lib/i18n.ts';
	import { searchPlaces, type Place } from '#lib/places.ts';

	let {
		selected,
		onselect,
		onclear
	}: { selected: Place | null; onselect: (place: Place) => void; onclear: () => void } = $props();

	const i18n = useI18n();
	let m = $derived(i18n.m);

	let query = $state('');
	let results: Place[] = $state([]);
	let status: 'searching' | 'none' | 'error' | 'chosen' | null = $state(null);
	let controller: AbortController | undefined;

	let message = $derived(
		status === 'searching'
			? m.searching
			: status === 'none'
				? m.searchNone
				: status === 'error'
					? m.searchError
					: status === 'chosen' && selected
						? m.sortedNearPlace(selected.name)
						: ''
	);

	// Solo al enviar (Intro o el botón): Nominatim no permite buscar mientras se escribe
	async function search(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const text = query.trim();
		if (text.length < 3 || status === 'searching') return;
		controller?.abort();
		controller = new AbortController();
		status = 'searching';
		results = [];
		try {
			results = await searchPlaces(text, i18n.lang, controller.signal);
			status = results.length > 0 ? null : 'none';
		} catch (error) {
			if ((error as Error).name === 'AbortError') return;
			status = 'error';
		}
	}

	function choose(place: Place): void {
		results = [];
		// Se anuncia el nuevo orden; a la vista ya está el texto de arriba
		status = 'chosen';
		onselect(place);
	}
</script>

<div class="flex flex-col gap-2">
	<form role="search" class="flex flex-col gap-1.5" onsubmit={search}>
		<label for="buscar-sitio" class="text-sm font-semibold">{m.searchLabel}</label>
		<div class="flex gap-2">
			<input
				id="buscar-sitio"
				type="search"
				bind:value={query}
				minlength="3"
				required
				autocomplete="off"
				enterkeyhint="search"
				placeholder={m.searchPlaceholder}
				class="min-h-11 w-full min-w-0 flex-1 rounded-full border border-line bg-card px-4 text-base text-ink placeholder:text-muted"
			/>
			<button
				type="submit"
				disabled={status === 'searching'}
				class="inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full bg-ink px-5 text-sm font-semibold text-bg disabled:cursor-wait"
			>
				{m.searchButton}
			</button>
		</div>
	</form>

	{#if results.length > 0}
		<ul aria-label={m.searchResults} class="overflow-hidden rounded-2xl border border-line bg-card">
			{#each results as place, i (i)}
				<li class={i > 0 ? 'border-t border-line' : ''}>
					<button
						type="button"
						onclick={() => choose(place)}
						class="flex min-h-11 w-full cursor-pointer flex-col items-start px-4 py-2 text-left"
					>
						<span class="font-semibold">{place.name}</span>
						{#if place.detail}
							<span class="text-[13px] text-muted">{place.detail}</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if selected}
		<div class="flex items-center gap-2 text-sm">
			<span class="font-semibold">{m.sortedNearPlace(selected.name)}</span>
			<button
				type="button"
				onclick={onclear}
				class="inline-flex min-h-11 shrink-0 cursor-pointer items-center text-link underline hover:text-link-hover"
			>
				{m.clearPlace}<span class="sr-only">{m.clearPlaceContext(selected.name)}</span>
			</button>
		</div>
	{/if}

	<!-- Siempre en la página (vacío, oculto), para que los lectores de pantalla anuncien los cambios -->
	<p
		role="status"
		class={message && status !== 'chosen'
			? `text-sm ${status === 'searching' ? 'text-muted' : 'text-full'}`
			: 'sr-only'}
	>
		{message}
	</p>
</div>
