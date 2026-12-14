<script lang="ts">
	import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-svelte';
	import { fly } from 'svelte/transition';
	import { crmStore } from '#lib/stores/crmStore.svelte';

	function variantStyles(variant: 'success' | 'error' | 'warning' | 'info') {
		switch (variant) {
			case 'success':
				return 'border-[#168A55]/25 bg-white text-[#172033] icon-success';
			case 'error':
				return 'border-[#D64545]/25 bg-white text-[#172033] icon-error';
			case 'warning':
				return 'border-[#D69A25]/30 bg-white text-[#172033] icon-warning';
			case 'info':
				return 'border-[#3975D7]/25 bg-white text-[#172033] icon-info';
		}
	}
</script>

<div
	class="no-print pointer-events-none fixed right-4 bottom-4 z-[70] flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
	aria-live="polite"
>
	{#each crmStore.toasts as toast (toast.id)}
		<div
			transition:fly={{ x: 24, duration: 200 }}
			class="pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg {variantStyles(
				toast.variant
			)}"
		>
			<div class="mt-0.5 shrink-0">
				{#if toast.variant === 'success'}
					<CheckCircle2 class="h-5 w-5 text-[#168A55]" strokeWidth={1.9} />
				{:else if toast.variant === 'error'}
					<AlertCircle class="h-5 w-5 text-[#D64545]" strokeWidth={1.9} />
				{:else if toast.variant === 'warning'}
					<AlertTriangle class="h-5 w-5 text-[#D69A25]" strokeWidth={1.9} />
				{:else}
					<Info class="h-5 w-5 text-[#3975D7]" strokeWidth={1.9} />
				{/if}
			</div>
			<div class="min-w-0 flex-1">
				<p class="text-sm font-semibold text-[#172033]">{toast.title}</p>
				{#if toast.description}
					<p class="mt-0.5 text-xs text-[#697586]">{toast.description}</p>
				{/if}
			</div>
			<button
				type="button"
				onclick={() => crmStore.dismissToast(toast.id)}
				class="rounded-md p-1 text-[#697586] transition-colors hover:bg-[#F5F7FB] hover:text-[#172033]"
				aria-label="Dismiss"
			>
				<X class="h-3.5 w-3.5" strokeWidth={1.8} />
			</button>
		</div>
	{/each}
</div>
