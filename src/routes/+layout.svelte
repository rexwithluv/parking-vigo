<script lang="ts">
	import { base } from '$app/paths';
	// Fuentes servidas desde la propia app (sin peticiones a Google)
	import '@fontsource/fraunces/latin-600.css';
	import '@fontsource/fraunces/latin-700.css';
	import '@fontsource/figtree/latin-400.css';
	import '@fontsource/figtree/latin-500.css';
	import '@fontsource/figtree/latin-600.css';
	import '../app.css';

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
