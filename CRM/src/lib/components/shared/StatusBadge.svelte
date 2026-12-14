<script lang="ts">
	import { getStatusLabel } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { OrderStatus } from '#lib/types/crm';
	import { getStatusStyle } from '#lib/utils/formatters';

	interface Props {
		status: OrderStatus;
		size?: 'sm' | 'md';
	}

	let { status, size = 'sm' }: Props = $props();

	const style = $derived(getStatusStyle(status));
	const label = $derived(getStatusLabel(status, crmStore.lang));
</script>

<span
	class="inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap transition-colors {style.bg} {style.text} {style.border} {size === 'sm'
		? 'px-2.5 py-0.5 text-xs'
		: 'px-3 py-1 text-xs'}"
>
	<span class="h-1.5 w-1.5 rounded-full {style.dot}"></span>
	{label}
</span>
