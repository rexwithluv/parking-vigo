<script lang="ts">
	let dialog: HTMLDialogElement | undefined = $state();

	export function open(): void {
		dialog?.showModal();
	}

	function close(): void {
		dialog?.close();
	}

	// Un clic en el fondo (fuera de la caja) también cierra
	function onBackdropClick(event: MouseEvent): void {
		if (event.target === dialog) close();
	}
</script>

<!-- Esc ya lo gestiona <dialog>; el clic en el fondo es un extra para ratón -->
<dialog
	bind:this={dialog}
	onclick={onBackdropClick}
	aria-labelledby="privacy-title"
	class="m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-[18px] border border-line bg-card p-0 text-ink backdrop:bg-black/50"
>
	<div class="p-6">
		<h2 id="privacy-title" class="mb-4 font-display text-2xl font-bold">Privacidad y Datos</h2>

		<div class="space-y-4 text-sm leading-relaxed text-muted">
			<p>
				<strong class="text-ink">Cero rastreo:</strong>
				Esta aplicación no utiliza cookies, no requiere registro y no almacena ningún dato personal de
				sus usuarios.
			</p>

			<p>
				<strong class="text-ink">Origen de los datos:</strong>
				La información mostrada proviene de las APIs públicas de
				<strong>Datos Abertos del Concello de Vigo</strong>. Esta app solo actúa como un visor
				amigable para facilitar la consulta.
			</p>

			<p>
				<strong class="text-ink">Infraestructura:</strong>
				El servidor que aloja la web no guarda registros de visitas. Los datos de los parkings los pide
				tu navegador directamente a datos.vigo.org, así que el Concello ve esa petición como con cualquier
				otra web suya.
			</p>

			<p>
				<strong class="text-ink">Mapa:</strong>
				Solo si abres la vista de mapa, tu navegador descarga las imágenes del mapa de los servidores
				de OpenStreetMap, que reciben tu dirección IP como cualquier web que visitas. La vista de lista
				no hace esa petición.
			</p>

			<p class="pt-2 italic">
				Como desarrollador, mi intención es aportar una herramienta útil a la comunidad de Vigo. Si
				tienes dudas, puedes contactarme
				<a
					href="https://rexwithluv.dev"
					class="font-semibold"
					target="_blank"
					rel="noopener noreferrer"
				>
					en mi web personal &lt;3
				</a>
			</p>
		</div>

		<button
			type="button"
			onclick={close}
			class="mt-6 min-h-11 w-full cursor-pointer rounded-xl bg-ink px-4 py-3 font-semibold text-bg"
		>
			Entendido
		</button>
	</div>
</dialog>
