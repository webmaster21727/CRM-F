<script lang="ts">
	import { AlertTriangle, Minus, Pencil, Plus, Search, Trash2, X } from 'lucide-svelte';
	import ProductFormModal from '#lib/components/products/ProductFormModal.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import PageHeader from '#lib/components/shared/PageHeader.svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { Product } from '#lib/types/crm';
	import { formatINR } from '#lib/utils/formatters';

	let searchQuery = $state('');
	let stockFilter = $state<'all' | 'low' | 'active'>('all');
	let modalOpen = $state(false);
	let editingProduct = $state<Product | null>(null);
	let deleteTarget = $state<Product | null>(null);

	const threshold = $derived(crmStore.settings.order.lowStockThreshold);

	const filteredProducts = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return crmStore.products.filter((p) => {
			if (stockFilter === 'low' && p.stock > threshold) return false;
			if (stockFilter === 'active' && p.status !== 'Active') return false;
			if (!q) return true;
			return [p.name, p.nameGu, p.sku, p.courseLabel, p.description]
				.join(' ')
				.toLowerCase()
				.includes(q);
		});
	});

	function openAdd() {
		editingProduct = null;
		modalOpen = true;
	}

	function openEdit(p: Product) {
		editingProduct = p;
		modalOpen = true;
	}

	function money(v: number): string {
		return formatINR(
			v,
			crmStore.settings.currency.indianNumbering,
			crmStore.settings.currency.symbol
		);
	}
</script>

<PageHeader
	title={crmStore.t('page_products_title')}
	description={crmStore.t('page_products_desc')}
	breadcrumbs={[
		{ label: crmStore.t('brand_name'), href: '/dashboard' },
		{ label: crmStore.t('nav_products') }
	]}
	showNewOrderButton={false}
>
	{#snippet extraActions()}
		<button
			type="button"
			onclick={openAdd}
			class="inline-flex items-center gap-2 rounded-xl bg-[#8B1E62] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#751752] active:scale-[0.98]"
		>
			<Plus class="h-4 w-4" strokeWidth={2.2} />
			<span>{crmStore.t('btn_add_product')}</span>
		</button>
	{/snippet}
</PageHeader>

{#if crmStore.lowStockProducts.length > 0}
	<div
		class="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D69A25]/30 bg-[#FFFBEB] px-4 py-3"
	>
		<div class="flex items-center gap-2.5 text-sm text-[#92600A]">
			<AlertTriangle class="h-5 w-5 shrink-0 text-[#D69A25]" strokeWidth={1.9} />
			<span class="font-medium">
				{crmStore.lang === 'gu'
					? `${crmStore.lowStockProducts.length} પ્રોડક્ટ્સમાં ઓછો સ્ટોક છે (${threshold} કે તેથી ઓછા નંગ).`
					: `${crmStore.lowStockProducts.length} active product(s) have low stock (${threshold} units or fewer).`}
			</span>
		</div>
		<button
			type="button"
			onclick={() => (stockFilter = stockFilter === 'low' ? 'all' : 'low')}
			class="rounded-xl border border-[#D69A25]/35 bg-white px-3 py-1.5 text-xs font-semibold text-[#92600A] hover:bg-[#FEF3C7]"
		>
			{stockFilter === 'low' ? crmStore.t('btn_clear_filters') : crmStore.t('product_low_stock')}
		</button>
	</div>
{/if}

<div class="rounded-2xl border border-[#E5E9F0] bg-white shadow-xs">
	<div class="flex flex-col gap-3 border-b border-[#E5E9F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={() => (stockFilter = 'all')}
				class="rounded-full px-3 py-1 text-xs font-semibold transition-colors {stockFilter === 'all'
					? 'bg-[#17243A] text-white'
					: 'bg-[#F5F7FB] text-[#697586] hover:text-[#172033]'}"
			>
				{crmStore.t('all_statuses')} ({crmStore.products.length})
			</button>
			<button
				type="button"
				onclick={() => (stockFilter = 'active')}
				class="rounded-full px-3 py-1 text-xs font-semibold transition-colors {stockFilter === 'active'
					? 'bg-[#168A55] text-white'
					: 'bg-[#F5F7FB] text-[#697586] hover:text-[#172033]'}"
			>
				{crmStore.t('product_active')}
			</button>
			<button
				type="button"
				onclick={() => (stockFilter = 'low')}
				class="rounded-full px-3 py-1 text-xs font-semibold transition-colors {stockFilter === 'low'
					? 'bg-[#D69A25] text-white'
					: 'bg-[#F5F7FB] text-[#697586] hover:text-[#172033]'}"
			>
				{crmStore.t('product_low_stock')}
			</button>
		</div>

		<div class="relative w-full sm:w-64">
			<Search
				class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#697586]"
				strokeWidth={1.8}
			/>
			<input
				type="text"
				bind:value={searchQuery}
				placeholder={crmStore.t('product_search_placeholder')}
				class="w-full rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] py-2 pr-8 pl-9 text-xs text-[#172033] placeholder-[#697586] focus:border-[#8B1E62] focus:bg-white focus:outline-none"
			/>
			{#if searchQuery}
				<button
					type="button"
					onclick={() => (searchQuery = '')}
					class="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#697586] hover:text-[#172033]"
					aria-label="Clear"
				>
					<X class="h-3.5 w-3.5" strokeWidth={1.8} />
				</button>
			{/if}
		</div>
	</div>

	<div class="overflow-x-auto">
		<table class="w-full min-w-[820px] border-collapse text-left">
			<thead>
				<tr class="border-b border-[#E5E9F0] bg-[#F5F7FB]/70 text-xs font-semibold text-[#697586]">
					<th class="px-5 py-3">{crmStore.t('col_product')}</th>
					<th class="px-5 py-3">{crmStore.t('product_sku')}</th>
					<th class="px-5 py-3">{crmStore.t('product_course_label')}</th>
					<th class="px-5 py-3">{crmStore.t('product_price')}</th>
					<th class="px-5 py-3">{crmStore.t('product_stock')}</th>
					<th class="px-5 py-3">{crmStore.t('product_status')}</th>
					<th class="px-5 py-3 text-right">{crmStore.t('col_actions')}</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-[#E5E9F0] text-[13px]">
				{#each filteredProducts as prod (prod.id)}
					<tr class="transition-colors hover:bg-[#F5F7FB]/80">
						<td class="px-5 py-3.5">
							<div class="flex items-center gap-3">
								<img
									src={prod.image}
									alt={prod.name}
									class="h-11 w-11 shrink-0 rounded-xl border border-[#E5E9F0] object-cover"
								/>
								<div class="min-w-0">
									<p class="font-semibold text-[#172033]">
										{crmStore.lang === 'gu' ? prod.nameGu : prod.name}
									</p>
									<p class="line-clamp-1 max-w-xs text-xs text-[#697586]">
										{prod.description}
									</p>
								</div>
							</div>
						</td>
						<td class="px-5 py-3.5 font-mono text-xs font-semibold text-[#17243A]">
							{prod.sku}
						</td>
						<td class="px-5 py-3.5 text-xs text-[#697586]">{prod.courseLabel}</td>
						<td class="px-5 py-3.5 font-bold text-[#172033]">{money(prod.price)}</td>
						<td class="px-5 py-3.5">
							<div class="flex items-center gap-2">
								<div class="inline-flex items-center rounded-lg border border-[#E5E9F0] bg-white">
									<button
										type="button"
										onclick={() => crmStore.adjustStock(prod.id, -1)}
										disabled={prod.stock <= 0}
										class="p-1 text-[#697586] hover:bg-[#F5F7FB] hover:text-[#172033] disabled:opacity-40"
										aria-label="Decrease stock"
									>
										<Minus class="h-3 w-3" strokeWidth={2} />
									</button>
									<span class="min-w-[32px] px-1.5 text-center text-xs font-bold text-[#172033]">
										{prod.stock}
									</span>
									<button
										type="button"
										onclick={() => crmStore.adjustStock(prod.id, 1)}
										class="p-1 text-[#697586] hover:bg-[#F5F7FB] hover:text-[#172033]"
										aria-label="Increase stock"
									>
										<Plus class="h-3 w-3" strokeWidth={2} />
									</button>
								</div>

								{#if prod.stock === 0}
									<span
										class="rounded-full bg-[#D64545]/10 px-2 py-0.5 text-[11px] font-semibold text-[#D64545]"
									>
										{crmStore.t('product_out_of_stock')}
									</span>
								{:else if prod.stock <= threshold}
									<span
										class="rounded-full bg-[#D69A25]/15 px-2 py-0.5 text-[11px] font-semibold text-[#A67412]"
									>
										{crmStore.t('product_low_stock')}
									</span>
								{/if}
							</div>
						</td>
						<td class="px-5 py-3.5">
							<span
								class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold {prod.status ===
								'Active'
									? 'bg-[#168A55]/10 text-[#168A55]'
									: 'bg-[#697586]/15 text-[#697586]'}"
							>
								{prod.status === 'Active'
									? crmStore.t('product_active')
									: crmStore.t('product_inactive')}
							</span>
						</td>
						<td class="px-5 py-3.5 text-right">
							<div class="inline-flex items-center justify-end gap-1">
								<button
									type="button"
									onclick={() => openEdit(prod)}
									title={crmStore.t('btn_edit')}
									class="rounded-lg p-1.5 text-[#697586] hover:bg-[#8B1E62]/10 hover:text-[#8B1E62]"
								>
									<Pencil class="h-4 w-4" strokeWidth={1.8} />
								</button>
								<button
									type="button"
									onclick={() => (deleteTarget = prod)}
									title={crmStore.t('btn_delete')}
									class="rounded-lg p-1.5 text-[#697586] hover:bg-[#D64545]/10 hover:text-[#D64545]"
								>
									<Trash2 class="h-4 w-4" strokeWidth={1.8} />
								</button>
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>

<ProductFormModal open={modalOpen} product={editingProduct} onClose={() => (modalOpen = false)} />

<ConfirmDialog
	open={Boolean(deleteTarget)}
	title={crmStore.t('confirm_delete_product_title')}
	message={crmStore.t('confirm_delete_product_msg', { name: deleteTarget?.name ?? '' })}
	confirmLabel={crmStore.t('btn_delete')}
	onCancel={() => (deleteTarget = null)}
	onConfirm={() => {
		if (deleteTarget) {
			crmStore.deleteProduct(deleteTarget.id);
			deleteTarget = null;
		}
	}}
/>
