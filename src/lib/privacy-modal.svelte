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
		<h2 id="privacy-title" class="mb-4 font-display text-2xl font-bold">Privacidad y datos</h2>

		<div class="space-y-4 text-sm leading-relaxed text-muted">
			<p>
				<strong class="text-ink">Sin cookies ni rastreo:</strong>
				esta web no usa cookies, no guarda nada en tu navegador, no tiene registro ni analítica y no guarda
				registros de visitas. Por eso no hay aviso de cookies. Las visitas pasan por Cloudflare, que protege
				el servidor y por eso recibe tu dirección IP.
			</p>

			<p>
				<strong class="text-ink">Qué pide tu navegador a otros sitios:</strong>
				los datos de los parkings los descarga directamente de datos.vigo.org, del Concello. Si abres
				el mapa, descarga sus imágenes de los servidores de OpenStreetMap. Si tocas "Cómo llegar", se
				abre Google Maps. En cada caso ese servicio recibe tu dirección IP, como con cualquier web, y
				aplica su propia política de privacidad. Las tipografías están en este mismo servidor.
			</p>

			<p>
				<strong class="text-ink">Origen de los datos:</strong>
				Fuente de los datos:
				<a
					href="https://datos.vigo.org"
					class="font-semibold"
					target="_blank"
					rel="noopener noreferrer">Concello de Vigo</a
				>, con licencia Open Data Commons Attribution. Se muestran adaptados: se juntan la ocupación
				y la ficha de cada parking, se da formato a las direcciones y se ocultan las lecturas que
				llevan más de dos horas sin actualizarse. La hora de la última actualización aparece arriba.
				Esta web no es del Concello ni está respaldada por él.
			</p>

			<p>
				<strong class="text-ink">Sin garantías:</strong>
				los datos pueden llegar con retraso o tener errores. Úsalos como orientación.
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
