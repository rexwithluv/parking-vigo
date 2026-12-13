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
	class="m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-gray-900/60 backdrop:backdrop-blur-sm dark:bg-gray-800"
>
	<div class="p-6">
		<h2 id="privacy-title" class="mb-4 text-2xl font-bold text-gray-900 dark:text-white">
			Privacidad y Datos
		</h2>

		<div class="space-y-4 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
			<p>
				<strong class="text-gray-800 underline dark:text-gray-100">Cero rastreo:</strong>
				Esta aplicación no utiliza cookies, no requiere registro y no almacena ningún dato personal de
				sus usuarios.
			</p>

			<p>
				<strong class="text-gray-800 underline dark:text-gray-100">Origen de los datos:</strong>
				La información mostrada proviene de las APIs públicas de
				<strong>Datos Abertos del Concello de Vigo</strong>. Esta app solo actúa como un visor
				amigable para facilitar la consulta.
			</p>

			<p>
				<strong class="text-gray-800 underline dark:text-gray-100">Infraestructura:</strong>
				El proveedor de hosting puede registrar la dirección IP de forma técnica para prevenir ataques
				o errores, pero nosotros no tenemos acceso ni interés en procesar esa información para identificarte.
			</p>

			<p class="pt-2 italic">
				Como desarrollador, mi intención es aportar una herramienta útil a la comunidad de Vigo. Si
				tienes dudas, puedes contactarme
				<a
					href="https://rexwithluv.dev"
					class="text-red-700 underline transition-colors hover:text-red-600 dark:text-red-400"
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
			class="mt-6 w-full cursor-pointer rounded-xl bg-gray-900 px-4 py-3 font-bold text-white transition-colors hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-white"
		>
			Entendido
		</button>
	</div>
</dialog>
