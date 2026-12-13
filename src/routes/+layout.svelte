<script lang="ts">
	import { base } from '$app/paths';
	import '../app.css';

	// El service worker (src/service-worker.ts) lo registra SvelteKit solo

	let { children } = $props();
</script>

<svelte:head>
	<link rel="manifest" href="{base}/manifest.json" />

	<link
		rel="icon"
		href="{base}/favicon-black.png"
		type="image/png"
		media="(prefers-color-scheme: light)"
	/>
	<link
		rel="icon"
		href="{base}/favicon-white.png"
		type="image/png"
		media="(prefers-color-scheme: dark)"
	/>
	<link rel="apple-touch-icon" href="{base}/apple-touch-icon.png" type="image/png" />
</svelte:head>

{@render children()}
