<script lang="ts">
	import { useI18n } from '#lib/i18n.ts';

	const i18n = useI18n();
	let m = $derived(i18n.m);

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
		<h2 id="privacy-title" class="font-display text-2xl font-bold">{m.privacyTitle}</h2>
		<button
			type="button"
			onclick={close}
			class="min-h-11 cursor-pointer rounded-full px-3 text-sm font-semibold text-link underline underline-offset-4 hover:text-link-hover"
		>
			{m.close}
		</button>
	</div>

	<div class="overflow-y-auto overscroll-contain px-6 py-5">
		<div class="space-y-4 text-sm leading-relaxed text-muted">
			<p><strong class="text-ink">{m.noTrackingTitle}</strong> {m.noTracking}</p>
			<p><strong class="text-ink">{m.locationTitle}</strong> {m.location}</p>
			<p><strong class="text-ink">{m.requestsTitle}</strong> {m.requests}</p>
			<p>
				<strong class="text-ink">{m.sourceTitle}</strong>
				{m.source.before}
				<a
					href="https://datos.vigo.org"
					class="font-semibold"
					target="_blank"
					rel="noopener noreferrer"
				>
					{m.source.link}
				</a>{m.source.after}
			</p>
			<p><strong class="text-ink">{m.noWarrantyTitle}</strong> {m.noWarranty}</p>
			<p class="pt-2 italic">
				{m.contact.before}
				<a
					href="https://rexwithluv.dev"
					class="font-semibold"
					target="_blank"
					rel="noopener noreferrer"
				>
					{m.contact.link}
				</a>{m.contact.after}
			</p>
		</div>
	</div>

	<div class="border-t border-line px-6 py-3">
		<button
			type="button"
			onclick={close}
			class="min-h-11 w-full cursor-pointer rounded-xl bg-ink px-4 py-3 font-semibold text-bg"
		>
			{m.understood}
		</button>
	</div>
</dialog>
