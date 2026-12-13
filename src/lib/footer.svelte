<script lang="ts">
	import PrivacyModal from '@/privacy-modal.svelte';

	let privacy: PrivacyModal | undefined = $state();
</script>

<footer
	class="border-t border-gray-200 bg-gray-100 p-4 text-center text-sm text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400"
>
	Este sitio web no está relacionado de ninguna forma con el
	<a
		href="https://hoxe.vigo.org/"
		class="text-blue-700 underline transition-colors hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
		target="_blank"
		rel="noopener noreferrer"
	>
		Ayuntamiento de Vigo</a
	>. |

	<button
		type="button"
		onclick={() => privacy?.open()}
		class="cursor-pointer underline transition-colors hover:text-gray-900 dark:hover:text-white"
	>
		Privacidad y Transparencia
	</button>
</footer>

<PrivacyModal bind:this={privacy} />
