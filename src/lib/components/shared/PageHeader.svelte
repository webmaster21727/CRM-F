<script lang="ts">
	import { ChevronRight, Filter, Plus } from 'lucide-svelte';
	import type { Snippet } from 'svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';

	interface BreadcrumbItem {
		label: string;
		href?: string;
	}

	interface Props {
		title: string;
		description: string;
		breadcrumbs: BreadcrumbItem[];
		showQuickFilters?: boolean;
		quickFiltersActive?: boolean;
		onToggleQuickFilters?: () => void;
		showNewOrderButton?: boolean;
		extraActions?: Snippet;
	}

	let {
		title,
		description,
		breadcrumbs,
		showQuickFilters = false,
		quickFiltersActive = false,
		onToggleQuickFilters,
		showNewOrderButton = true,
		extraActions
	}: Props = $props();
</script>

<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
	<div>
		<nav class="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs text-[#697586]" aria-label="Breadcrumb">
			{#each breadcrumbs as item, index (item.label)}
				{#if index > 0}
					<ChevronRight class="h-3.5 w-3.5 text-[#94A3B8]" strokeWidth={1.8} />
				{/if}
				{#if item.href}
					<a href={item.href} class="transition-colors hover:text-[#8B1E62]">
						{item.label}
					</a>
				{:else}
					<span class="font-medium text-[#172033]">{item.label}</span>
				{/if}
			{/each}
		</nav>
		<h1 class="text-xl font-bold tracking-tight text-[#172033] sm:text-2xl">{title}</h1>
		<p class="mt-0.5 text-sm text-[#697586]">{description}</p>
	</div>

	<div class="flex flex-wrap items-center gap-2.5">
		{#if showQuickFilters && onToggleQuickFilters}
			<button
				type="button"
				onclick={onToggleQuickFilters}
				class="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all active:scale-[0.98] {quickFiltersActive
					? 'border-[#8B1E62]/30 bg-[#8B1E62]/8 text-[#8B1E62]'
					: 'border-[#E5E9F0] bg-white text-[#172033] hover:bg-[#F5F7FB]'}"
			>
				<Filter class="h-4 w-4" strokeWidth={1.8} />
				<span>{crmStore.t('quick_filters')}</span>
			</button>
		{/if}

		{#if extraActions}
			{@render extraActions()}
		{/if}

		{#if showNewOrderButton}
			<button
				type="button"
				onclick={() => crmStore.openNewOrderModal()}
				class="inline-flex items-center gap-2 rounded-xl bg-[#8B1E62] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#751752] active:scale-[0.98]"
			>
				<Plus class="h-4 w-4" strokeWidth={2.2} />
				<span>{crmStore.t('btn_new_order')}</span>
			</button>
		{/if}
	</div>
</div>
