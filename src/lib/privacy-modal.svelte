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

<!-- Esc ya lo gestiona <dialog>; el clic en el fondo es un extra para ratón. En móvil el texto no
     cabe: el cuerpo hace scroll y la cabecera y el botón de abajo quedan siempre a la vista. -->
<dialog
	bind:this={dialog}
	onclick={onBackdropClick}
	aria-labelledby="privacy-title"
	class="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg flex-col overflow-hidden rounded-[18px] border border-line bg-card p-0 text-ink backdrop:bg-black/50 open:flex"
>
	<div class="flex items-center justify-between gap-4 border-b border-line py-2 pr-3 pl-6">
		<h2 id="privacy-title" class="font-display text-2xl font-bold">Privacidad y datos</h2>
		<button
			type="button"
			onclick={close}
			class="min-h-11 cursor-pointer rounded-full px-3 text-sm font-semibold text-link underline underline-offset-4 hover:text-link-hover"
		>
			Cerrar
		</button>
	</div>

	<div class="overflow-y-auto overscroll-contain px-6 py-5">
		<div class="space-y-4 text-sm leading-relaxed text-muted">
			<p>
				<strong class="text-ink">Sin cookies ni rastreo:</strong>
				esta web no usa cookies, no tiene registro ni analítica y no guarda registros de visitas. Por
				eso no hay aviso de cookies. Lo único que guarda es la lista de parkings que marcas como favoritos,
				y la guarda en tu propio navegador: no sale de tu dispositivo y se borra al quitarlos o al borrar
				los datos del sitio. Las visitas pasan por Cloudflare, que protege el servidor y por eso recibe
				tu dirección IP.
			</p>

			<p>
				<strong class="text-ink">Qué pide tu navegador a otros sitios:</strong>
				los datos de los parkings los descarga directamente de datos.vigo.org, del Concello. Si abres
				el mapa, descarga sus imágenes de los servidores de OpenStreetMap. Si tocas «Cómo llegar», se
				abre Google Maps. En cada caso ese servicio recibe tu dirección IP, como con cualquier web, y
				aplica su propia política de privacidad. Las tipografías están en este mismo servidor.
			</p>

			<p>
				<strong class="text-ink">Origen de los datos:</strong>
				los publica como datos abiertos el
				<a
					href="https://datos.vigo.org"
					class="font-semibold"
					target="_blank"
					rel="noopener noreferrer"
				>
					Concello de Vigo
				</a>, con licencia Open Data Commons Attribution. Se muestran adaptados: se juntan la
				ocupación y la ficha de cada parking, se da formato a las direcciones y se ocultan las
				lecturas que llevan más de dos horas sin actualizarse. La hora de la última actualización
				aparece arriba. Esta web no es del Concello ni está respaldada por él.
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
	</div>

	<div class="border-t border-line px-6 py-3">
		<button
			type="button"
			onclick={close}
			class="min-h-11 w-full cursor-pointer rounded-xl bg-ink px-4 py-3 font-semibold text-bg"
		>
			Entendido
		</button>
	</div>
</dialog>
