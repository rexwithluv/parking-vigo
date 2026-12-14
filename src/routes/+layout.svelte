<script lang="ts">
	import { asset } from '$app/paths';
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
	<link rel="manifest" href={asset('manifest.json')} />

	<link rel="icon" href={asset('favicon-32.png')} type="image/png" sizes="32x32" />
	<link rel="apple-touch-icon" href={asset('apple-touch-icon.png')} type="image/png" />
	<meta name="apple-mobile-web-app-title" content="Parking Vigo" />
</svelte:head>

{@render children()}
