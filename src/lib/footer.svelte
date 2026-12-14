<script lang="ts">
	import { useI18n } from '#lib/i18n.ts';
	import PrivacyModal from '#lib/privacy-modal.svelte';

	const i18n = useI18n();
	let m = $derived(i18n.m);

	let privacy: PrivacyModal | undefined = $state();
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
</footer>

<PrivacyModal bind:this={privacy} />
