<script lang="ts">
	import { useI18n } from '#lib/i18n.ts';
	import PrivacyModal from '#lib/privacy-modal.svelte';
	import { theme, type ThemeChoice } from '#lib/theme.svelte.ts';
	import { mapsApp, MAPS_APP_NAME, type MapsApp } from '#lib/maps-app.svelte.ts';
	import { onMount } from 'svelte';

	const i18n = useI18n();
	let m = $derived(i18n.m);

	let privacy: PrivacyModal | undefined = $state();

	const themeChoices: ThemeChoice[] = ['auto', 'light', 'dark'];
	const mapsApps: MapsApp[] = ['google', 'apple'];
	onMount(() => {
		const stopTheme = theme.load();
		const stopMapsApp = mapsApp.load();
		return () => {
			stopTheme();
			stopMapsApp();
		};
	});
</script>

{#snippet options<T extends string>(
	id: string,
	label: string,
	items: { value: T; label: string }[],
	current: T,
	select: (value: T) => void
)}
	<span {id}>{label}</span>
	<div
		class="inline-flex w-fit rounded-full border border-line bg-card p-0.5"
		role="group"
		aria-labelledby={id}
	>
		{#each items as item (item.value)}
			<button
				type="button"
				aria-pressed={current === item.value}
				onclick={() => select(item.value)}
				class="inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 font-semibold {current ===
				item.value
					? 'bg-ink text-bg'
					: 'text-ink'}"
			>
				{item.label}
			</button>
		{/each}
	</div>
{/snippet}

<footer class="mx-auto w-full max-w-5xl px-5 pb-8 sm:px-8">
	<p class="border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
		{m.madeBy}
		<a href="https://rexwithluv.dev" class="font-semibold">@rexwithluv</a>. {m.dataSource}
		<a href="https://datos.vigo.org">Concello de Vigo</a>
		{m.openData} ·
		<button
			type="button"
			onclick={() => privacy?.open()}
			class="inline-flex min-h-11 cursor-pointer items-center text-link underline hover:text-link-hover"
		>
			{m.privacy}
		</button>
	</p>

	<!-- Preferencias: solo se guardan si se cambian -->
	<div class="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-[13px] text-muted">
		{@render options(
			'tema',
			m.theme,
			themeChoices.map((choice) => ({ value: choice, label: m.themes[choice] })),
			theme.choice,
			(choice) => theme.set(choice)
		)}
		{@render options(
			'rutas',
			m.directionsApp,
			mapsApps.map((app) => ({ value: app, label: MAPS_APP_NAME[app] })),
			mapsApp.app,
			(app) => mapsApp.set(app)
		)}
	</div>
</footer>

<PrivacyModal bind:this={privacy} />
