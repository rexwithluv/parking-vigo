<script lang="ts">
	import { useI18n } from '#lib/i18n.ts';
	import PrivacyModal from '#lib/privacy-modal.svelte';
	import { theme, type ThemeChoice } from '#lib/theme.svelte.ts';
	import { onMount } from 'svelte';

	const i18n = useI18n();
	let m = $derived(i18n.m);

	let privacy: PrivacyModal | undefined = $state();

	const choices: ThemeChoice[] = ['auto', 'light', 'dark'];
	onMount(() => theme.load());
</script>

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

	<div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
		<span id="tema">{m.theme}</span>
		<div
			class="inline-flex rounded-full border border-line bg-card p-0.5"
			role="group"
			aria-labelledby="tema"
		>
			{#each choices as choice (choice)}
				<button
					type="button"
					aria-pressed={theme.choice === choice}
					onclick={() => theme.set(choice)}
					class="inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 font-semibold {theme.choice ===
					choice
						? 'bg-ink text-bg'
						: 'text-ink'}"
				>
					{m.themes[choice]}
				</button>
			{/each}
		</div>
	</div>
</footer>

<PrivacyModal bind:this={privacy} />
