<script lang="ts">
	import { AlertTriangle, X } from 'lucide-svelte';
	import { fade, scale } from 'svelte/transition';
	import { crmStore } from '#lib/stores/crmStore.svelte';

	interface Props {
		open: boolean;
		title: string;
		message: string;
		confirmLabel?: string;
		danger?: boolean;
		onConfirm: () => void;
		onCancel: () => void;
	}

	let {
		open,
		title,
		message,
		confirmLabel,
		danger = true,
		onConfirm,
		onCancel
	}: Props = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-[#17243A]/50 p-4 backdrop-blur-[2px]"
		transition:fade={{ duration: 150 }}
		role="dialog"
		aria-modal="true"
		aria-labelledby="confirm-dialog-title"
	>
		<div
			class="w-full max-w-md rounded-2xl border border-[#E5E9F0] bg-white p-6 shadow-2xl"
			transition:scale={{ duration: 180, start: 0.96 }}
		>
			<div class="flex items-start justify-between gap-4">
				<div class="flex items-start gap-3">
					<div
						class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl {danger
							? 'bg-[#D64545]/10 text-[#D64545]'
							: 'bg-[#D69A25]/15 text-[#D69A25]'}"
					>
						<AlertTriangle class="h-5 w-5" strokeWidth={1.8} />
					</div>
					<div>
						<h3 id="confirm-dialog-title" class="text-base font-semibold text-[#172033]">
							{title}
						</h3>
						<p class="mt-1.5 text-sm leading-relaxed text-[#697586]">{message}</p>
					</div>
				</div>
				<button
					type="button"
					onclick={onCancel}
					class="rounded-lg p-1 text-[#697586] transition-colors hover:bg-[#F5F7FB] hover:text-[#172033]"
					aria-label={crmStore.t('btn_close')}
				>
					<X class="h-4 w-4" strokeWidth={1.8} />
				</button>
			</div>

			<div class="mt-6 flex items-center justify-end gap-2.5">
				<button
					type="button"
					onclick={onCancel}
					class="rounded-xl border border-[#E5E9F0] bg-white px-4 py-2 text-sm font-medium text-[#172033] transition-all hover:bg-[#F5F7FB] active:scale-[0.98]"
				>
					{crmStore.t('btn_cancel')}
				</button>
				<button
					type="button"
					onclick={onConfirm}
					class="rounded-xl px-4 py-2 text-sm font-medium text-white shadow-sm transition-all active:scale-[0.98] {danger
						? 'bg-[#D64545] hover:bg-[#bf3b3b]'
						: 'bg-[#8B1E62] hover:bg-[#751752]'}"
				>
					{confirmLabel ?? crmStore.t('btn_confirm')}
				</button>
			</div>
		</div>
	</div>
{/if}
