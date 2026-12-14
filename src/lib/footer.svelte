<script lang="ts">
	import PrivacyModal from '#lib/privacy-modal.svelte';

	let privacy: PrivacyModal | undefined = $state();
</script>

<footer class="mx-auto w-full max-w-5xl px-5 pb-8 sm:px-8">
	<p class="border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
		Hecho con cariño desde Vigo por
		<a href="https://rexwithluv.dev" class="font-semibold">@rexwithluv</a>. Fuente de los datos:
		<a href="https://datos.vigo.org">Concello de Vigo</a> (datos abiertos). No es una web del
		Concello. ·
		<button
			type="button"
			onclick={() => privacy?.open()}
			class="inline-flex min-h-11 cursor-pointer items-center text-link underline hover:text-link-hover"
		>
			Privacidad
		</button>
	</p>
</footer>

<PrivacyModal bind:this={privacy} />
