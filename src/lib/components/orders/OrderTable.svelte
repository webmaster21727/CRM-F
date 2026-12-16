<script lang="ts">
	import {
		ArrowDownUp,
		ArrowUpDown,
		Calendar,
		ChevronLeft,
		ChevronRight,
		Download,
		Eye,
		MessageCircle,
		Pencil,
		Phone,
		Printer,
		Search,
		Trash2,
		X
	} from 'lucide-svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import StatusBadge from '#lib/components/shared/StatusBadge.svelte';
	import { getStatusLabel, STATUS_ORDER } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { DateRangePreset, Order, OrderStatus } from '#lib/types/crm';
	import {
		buildWhatsAppUrl,
		downloadCsv,
		formatDateTime,
		formatFullAddress,
		formatINR,
		formatPhoneDisplay,
		sanitizePhone
	} from '#lib/utils/formatters';

	interface Props {
		title?: string;
		subtitle?: string;
		defaultStatusFilter?: OrderStatus | 'All' | 'PendingGroup' | 'CancelledGroup';
		lockStatusFilter?: boolean;
		defaultPageSize?: number;
		showFiltersBar?: boolean;
		showExport?: boolean;
		syncGlobalSearch?: boolean;
	}

	let {
		title,
		subtitle,
		defaultStatusFilter = 'All',
		lockStatusFilter = false,
		defaultPageSize = 10,
		showFiltersBar = true,
		showExport = true,
		syncGlobalSearch = false
	}: Props = $props();

	let localSearch = $state('');
	let statusFilter = $state<OrderStatus | 'All' | 'PendingGroup' | 'CancelledGroup'>('All');
	let datePreset = $state<DateRangePreset>('all');
	let dateFrom = $state('');
	let dateTo = $state('');
	let sortBy = $state<'createdAt' | 'orderNumber' | 'customerName' | 'grandTotal' | 'status'>(
		'createdAt'
	);
	let sortDir = $state<'asc' | 'desc'>('desc');
	let page = $state(1);
	let pageSize = $state(10);
	let deleteTarget = $state<Order | null>(null);

	$effect(() => {
		statusFilter = defaultStatusFilter;
		page = 1;
	});

	$effect(() => {
		pageSize = defaultPageSize;
	});

	const effectiveSearch = $derived(
		syncGlobalSearch && crmStore.globalSearch.trim()
			? crmStore.globalSearch.trim()
			: localSearch.trim()
	);

	const filteredOrders = $derived.by(() => {
		const q = effectiveSearch.toLowerCase();
		const now = new Date();
		const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

		const list = crmStore.orders.filter((o) => {
			if (statusFilter === 'PendingGroup') {
				if (!['New Order', 'Confirmed', 'Processing'].includes(o.status)) return false;
			} else if (statusFilter === 'CancelledGroup') {
				if (!['Cancelled', 'Returned'].includes(o.status)) return false;
			} else if (statusFilter !== 'All') {
				if (o.status !== statusFilter) return false;
			}

			if (q) {
				const haystack = [
					o.orderNumber,
					o.customerName,
					o.mobile,
					o.address,
					o.city,
					o.pincode,
					o.productName,
					o.productSku
				]
					.join(' ')
					.toLowerCase();
				if (!haystack.includes(q)) return false;
			}

			const createdTs = new Date(o.createdAt).getTime();
			if (datePreset === 'today') {
				if (createdTs < startOfToday) return false;
			} else if (datePreset === '7d') {
				if (createdTs < Date.now() - 7 * 86_400_000) return false;
			} else if (datePreset === '30d') {
				if (createdTs < Date.now() - 30 * 86_400_000) return false;
			} else if (datePreset === 'custom') {
				if (dateFrom) {
					const fromTs = new Date(`${dateFrom}T00:00:00`).getTime();
					if (createdTs < fromTs) return false;
				}
				if (dateTo) {
					const toTs = new Date(`${dateTo}T23:59:59`).getTime();
					if (createdTs > toTs) return false;
				}
			}

			return true;
		});

		const dir = sortDir === 'asc' ? 1 : -1;
		return [...list].sort((a, b) => {
			switch (sortBy) {
				case 'createdAt':
					return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
				case 'orderNumber':
					return a.orderNumber.localeCompare(b.orderNumber) * dir;
				case 'customerName':
					return a.customerName.localeCompare(b.customerName) * dir;
				case 'grandTotal':
					return (a.grandTotal - b.grandTotal) * dir;
				case 'status':
					return a.status.localeCompare(b.status) * dir;
			}
		});
	});

	const totalPages = $derived(Math.max(1, Math.ceil(filteredOrders.length / pageSize)));
	const currentPage = $derived(Math.min(page, totalPages));
	const paginatedOrders = $derived(
		filteredOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize)
	);

	const startIdx = $derived(
		filteredOrders.length === 0 ? 0 : (currentPage - 1) * pageSize + 1
	);
	const endIdx = $derived(Math.min(filteredOrders.length, currentPage * pageSize));

	function toggleSort(col: typeof sortBy) {
		if (sortBy === col) {
			sortDir = sortDir === 'asc' ? 'desc' : 'asc';
		} else {
			sortBy = col;
			sortDir = col === 'createdAt' || col === 'grandTotal' ? 'desc' : 'asc';
		}
		page = 1;
	}

	function clearFilters() {
		localSearch = '';
		if (syncGlobalSearch) crmStore.globalSearch = '';
		if (!lockStatusFilter) statusFilter = defaultStatusFilter;
		datePreset = 'all';
		dateFrom = '';
		dateTo = '';
		page = 1;
	}

	function handleExportCsv() {
		const headers = [
			'Order ID',
			'Date',
			'Customer Name',
			'Mobile',
			'Address',
			'City',
			'State',
			'Pincode',
			'Product',
			'SKU',
			'Quantity',
			'Unit Price',
			'Discount',
			'Delivery',
			'Grand Total',
			'Payment',
			'Status'
		];
		const rows = filteredOrders.map((o) => [
			o.orderNumber,
			o.createdAt,
			o.customerName,
			o.mobile,
			o.address,
			o.city,
			o.state,
			o.pincode,
			o.productName,
			o.productSku,
			o.quantity,
			o.unitPrice,
			o.discount,
			o.deliveryCharges,
			o.grandTotal,
			o.paymentMethod,
			o.status
		]);
		downloadCsv(`curvi-more-orders-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
		crmStore.addToast(crmStore.t('toast_csv_exported'), 'success');
	}

	function money(v: number): string {
		return formatINR(
			v,
			crmStore.settings.currency.indianNumbering,
			crmStore.settings.currency.symbol
		);
	}

	function getWhatsAppLink(order: Order): string {
		return buildWhatsAppUrl(
			order.mobile,
			crmStore.settings.whatsapp.countryCode,
			crmStore.settings.whatsapp.messageTemplate,
			order,
			getStatusLabel(order.status, crmStore.lang)
		);
	}
</script>

<div class="rounded-2xl border border-[#E5E9F0] bg-white shadow-xs">
	<!-- Card Header + Controls -->
	<div class="border-b border-[#E5E9F0] px-5 py-4">
		<div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
			<div>
				<h2 class="text-base font-bold text-[#172033]">
					{title ?? crmStore.t('recent_orders_title')}
				</h2>
				<p class="mt-0.5 text-xs text-[#697586]">
					{subtitle ?? crmStore.t('recent_orders_subtitle')}
				</p>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				{#if showFiltersBar}
					<!-- Search input -->
					<div class="relative w-full sm:w-56">
						<Search
							class="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#697586]"
							strokeWidth={1.8}
						/>
						<input
							type="text"
							bind:value={localSearch}
							oninput={() => (page = 1)}
							placeholder={crmStore.t('search_global_placeholder')}
							class="w-full rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] py-1.5 pr-7 pl-8 text-xs text-[#172033] placeholder-[#697586] focus:border-[#8B1E62]/50 focus:bg-white focus:outline-none"
						/>
						{#if localSearch}
							<button
								type="button"
								onclick={() => (localSearch = '')}
								class="absolute top-1/2 right-2 -translate-y-1/2 text-[#697586] hover:text-[#172033]"
								aria-label="Clear"
							>
								<X class="h-3 w-3" strokeWidth={1.8} />
							</button>
						{/if}
					</div>

					<!-- Status Filter -->
					{#if !lockStatusFilter}
						<select
							bind:value={statusFilter}
							onchange={() => (page = 1)}
							aria-label={crmStore.t('filter_status')}
							class="rounded-xl border border-[#E5E9F0] bg-white px-3 py-1.5 text-xs font-medium text-[#172033] focus:border-[#8B1E62] focus:outline-none"
						>
							<option value="All">{crmStore.t('all_statuses')}</option>
							{#each STATUS_ORDER as st (st)}
								<option value={st}>{getStatusLabel(st, crmStore.lang)}</option>
							{/each}
						</select>
					{/if}

					<!-- Date Preset -->
					<div class="relative inline-flex items-center">
						<Calendar
							class="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#697586]"
							strokeWidth={1.8}
						/>
						<select
							bind:value={datePreset}
							onchange={() => (page = 1)}
							aria-label={crmStore.t('filter_date_range')}
							class="rounded-xl border border-[#E5E9F0] bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#172033] focus:border-[#8B1E62] focus:outline-none"
						>
							<option value="all">{crmStore.t('date_all')}</option>
							<option value="today">{crmStore.t('date_today')}</option>
							<option value="7d">{crmStore.t('date_7d')}</option>
							<option value="30d">{crmStore.t('date_30d')}</option>
							<option value="custom">{crmStore.t('date_custom')}</option>
						</select>
					</div>

					<!-- Sort Selector -->
					<div class="relative inline-flex items-center">
						<ArrowDownUp
							class="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#697586]"
							strokeWidth={1.8}
						/>
						<select
							bind:value={sortBy}
							onchange={() => (page = 1)}
							aria-label={crmStore.t('sort_by')}
							class="rounded-xl border border-[#E5E9F0] bg-white py-1.5 pr-3 pl-8 text-xs font-medium text-[#172033] focus:border-[#8B1E62] focus:outline-none"
						>
							<option value="createdAt">{crmStore.t('col_date_time')}</option>
							<option value="orderNumber">{crmStore.t('col_order_id')}</option>
							<option value="customerName">{crmStore.t('col_customer_name')}</option>
							<option value="grandTotal">{crmStore.t('col_total_amount')}</option>
							<option value="status">{crmStore.t('col_status')}</option>
						</select>
					</div>
				{/if}

				{#if showExport}
					<button
						type="button"
						onclick={handleExportCsv}
						class="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E9F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F5F7FB]"
					>
						<Download class="h-3.5 w-3.5 text-[#697586]" strokeWidth={1.8} />
						<span>{crmStore.t('btn_export_csv')}</span>
					</button>
				{/if}
			</div>
		</div>

		{#if showFiltersBar && datePreset === 'custom'}
			<div class="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-[#F5F7FB] p-3">
				<label class="flex items-center gap-2 text-xs font-medium text-[#697586]">
					<span>{crmStore.t('date_from')}:</span>
					<input
						type="date"
						bind:value={dateFrom}
						onchange={() => (page = 1)}
						class="rounded-lg border border-[#E5E9F0] bg-white px-2.5 py-1 text-xs text-[#172033]"
					/>
				</label>
				<label class="flex items-center gap-2 text-xs font-medium text-[#697586]">
					<span>{crmStore.t('date_to')}:</span>
					<input
						type="date"
						bind:value={dateTo}
						onchange={() => (page = 1)}
						class="rounded-lg border border-[#E5E9F0] bg-white px-2.5 py-1 text-xs text-[#172033]"
					/>
				</label>
				<button
					type="button"
					onclick={clearFilters}
					class="text-xs font-semibold text-[#8B1E62] hover:underline"
				>
					{crmStore.t('btn_clear_filters')}
				</button>
			</div>
		{/if}
	</div>

	<!-- Responsive Table Container -->
	<div class="overflow-x-auto">
		<table class="w-full min-w-[980px] border-collapse text-left">
			<thead>
				<tr class="border-b border-[#E5E9F0] bg-[#F5F7FB]/70 text-[11.5px] font-semibold text-[#697586]">
					<th class="px-4 py-3">
						<button
							type="button"
							onclick={() => toggleSort('orderNumber')}
							class="inline-flex items-center gap-1 hover:text-[#172033]"
						>
							<span>{crmStore.t('col_order_id')}</span>
							<ArrowUpDown class="h-3 w-3" strokeWidth={1.8} />
						</button>
					</th>
					<th class="px-4 py-3">
						<button
							type="button"
							onclick={() => toggleSort('createdAt')}
							class="inline-flex items-center gap-1 hover:text-[#172033]"
						>
							<span>{crmStore.t('col_date_time')}</span>
							<ArrowUpDown class="h-3 w-3" strokeWidth={1.8} />
						</button>
					</th>
					<th class="px-4 py-3">
						<button
							type="button"
							onclick={() => toggleSort('customerName')}
							class="inline-flex items-center gap-1 hover:text-[#172033]"
						>
							<span>{crmStore.t('col_customer_name')}</span>
							<ArrowUpDown class="h-3 w-3" strokeWidth={1.8} />
						</button>
					</th>
					<th class="px-4 py-3">{crmStore.t('col_mobile')}</th>
					<th class="px-4 py-3">{crmStore.t('col_address')}</th>
					<th class="px-4 py-3">{crmStore.t('col_product')}</th>
					<th class="px-4 py-3 text-center">{crmStore.t('col_quantity')}</th>
					<th class="px-4 py-3">
						<button
							type="button"
							onclick={() => toggleSort('grandTotal')}
							class="inline-flex items-center gap-1 hover:text-[#172033]"
						>
							<span>{crmStore.t('col_total_amount')}</span>
							<ArrowUpDown class="h-3 w-3" strokeWidth={1.8} />
						</button>
					</th>
					<th class="px-4 py-3">
						<button
							type="button"
							onclick={() => toggleSort('status')}
							class="inline-flex items-center gap-1 hover:text-[#172033]"
						>
							<span>{crmStore.t('col_status')}</span>
							<ArrowUpDown class="h-3 w-3" strokeWidth={1.8} />
						</button>
					</th>
					<th class="px-4 py-3 text-right">{crmStore.t('col_actions')}</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-[#E5E9F0] text-[13px]">
				{#if paginatedOrders.length === 0}
					<tr>
						<td colspan="10" class="px-6 py-12 text-center">
							<p class="text-sm font-semibold text-[#172033]">
								{crmStore.t('no_orders_found')}
							</p>
							<p class="mt-1 text-xs text-[#697586]">{crmStore.t('no_orders_hint')}</p>
							<button
								type="button"
								onclick={clearFilters}
								class="mt-4 rounded-xl border border-[#E5E9F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F5F7FB]"
							>
								{crmStore.t('btn_clear_filters')}
							</button>
						</td>
					</tr>
				{:else}
					{#each paginatedOrders as order (order.id)}
						{@const isSelected = crmStore.selectedOrderId === order.id}
						<tr
							onclick={() => crmStore.openOrderDrawer(order.id)}
							class="group cursor-pointer transition-colors duration-150 {isSelected
								? 'bg-[#3975D7]/[0.05] shadow-[inset_3px_0_0_#3975D7]'
								: 'hover:bg-[#F5F7FB]/80'}"
						>
							<td class="px-4 py-3.5 font-bold whitespace-nowrap text-[#17243A]">
								{order.orderNumber}
							</td>
							<td class="px-4 py-3.5 text-xs whitespace-nowrap text-[#697586]">
								{formatDateTime(
									order.createdAt,
									crmStore.lang,
									crmStore.settings.general.dateFormat
								)}
							</td>
							<td class="px-4 py-3.5 font-semibold text-[#172033]">
								{order.customerName}
							</td>
							<td class="px-4 py-3.5 font-medium whitespace-nowrap text-[#172033]">
								{formatPhoneDisplay(order.mobile)}
							</td>
							<td class="max-w-[210px] px-4 py-3.5 text-xs leading-snug text-[#697586]">
								<span class="line-clamp-2">
									{formatFullAddress(order.address, order.city, '', order.pincode)}
								</span>
							</td>
							<td class="px-4 py-3.5">
								<div class="font-medium text-[#172033]">{order.productName}</div>
								<div class="text-[11px] text-[#697586]">{order.productSku}</div>
							</td>
							<td class="px-4 py-3.5 text-center font-semibold text-[#172033]">
								{order.quantity}
							</td>
							<td class="px-4 py-3.5 font-bold whitespace-nowrap text-[#172033]">
								{money(order.grandTotal)}
							</td>
							<td class="px-4 py-3.5">
								<StatusBadge status={order.status} />
							</td>
							<td
								class="px-4 py-3.5 text-right whitespace-nowrap"
								onclick={(e) => e.stopPropagation()}
							>
								<div class="inline-flex items-center justify-end gap-1">
									<button
										type="button"
										onclick={() => crmStore.openOrderDrawer(order.id)}
										title={crmStore.t('action_view')}
										class="rounded-lg p-1.5 text-[#697586] transition-colors hover:bg-[#3975D7]/10 hover:text-[#3975D7]"
									>
										<Eye class="h-4 w-4" strokeWidth={1.8} />
									</button>
									<button
										type="button"
										onclick={() => crmStore.openEditOrderModal(order.id)}
										title={crmStore.t('action_edit')}
										class="rounded-lg p-1.5 text-[#697586] transition-colors hover:bg-[#8B1E62]/10 hover:text-[#8B1E62]"
									>
										<Pencil class="h-4 w-4" strokeWidth={1.8} />
									</button>
									<a
										href={`tel:+${crmStore.settings.whatsapp.countryCode}${sanitizePhone(order.mobile)}`}
										title={crmStore.t('action_call')}
										class="rounded-lg p-1.5 text-[#697586] transition-colors hover:bg-[#3975D7]/10 hover:text-[#3975D7]"
									>
										<Phone class="h-4 w-4" strokeWidth={1.8} />
									</a>
									<a
										href={getWhatsAppLink(order)}
										target="_blank"
										rel="noopener noreferrer"
										title={crmStore.t('action_whatsapp')}
										class="rounded-lg p-1.5 text-[#697586] transition-colors hover:bg-[#168A55]/10 hover:text-[#168A55]"
									>
										<MessageCircle class="h-4 w-4" strokeWidth={1.8} />
									</a>
									<button
										type="button"
										onclick={() => crmStore.openPrintInvoice(order.id)}
										title={crmStore.t('action_print_invoice')}
										class="rounded-lg p-1.5 text-[#697586] transition-colors hover:bg-[#17243A]/10 hover:text-[#17243A]"
									>
										<Printer class="h-4 w-4" strokeWidth={1.8} />
									</button>
									<button
										type="button"
										onclick={() => (deleteTarget = order)}
										title={crmStore.t('action_delete')}
										class="rounded-lg p-1.5 text-[#697586] transition-colors hover:bg-[#D64545]/10 hover:text-[#D64545]"
									>
										<Trash2 class="h-4 w-4" strokeWidth={1.8} />
									</button>
								</div>
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>

	<!-- Pagination Footer -->
	<div
		class="flex flex-col items-center justify-between gap-3 border-t border-[#E5E9F0] px-5 py-3.5 sm:flex-row"
	>
		<div class="flex items-center gap-3 text-xs text-[#697586]">
			<span>
				{crmStore.t('showing_entries', {
					start: startIdx,
					end: endIdx,
					total: filteredOrders.length
				})}
			</span>
			<label class="inline-flex items-center gap-1.5">
				<span>{crmStore.t('rows_per_page')}:</span>
				<select
					bind:value={pageSize}
					onchange={() => (page = 1)}
					class="rounded-lg border border-[#E5E9F0] bg-white px-2 py-1 text-xs font-medium text-[#172033]"
				>
					<option value={5}>5</option>
					<option value={10}>10</option>
					<option value={20}>20</option>
					<option value={50}>50</option>
				</select>
			</label>
		</div>

		<div class="flex items-center gap-1.5">
			<button
				type="button"
				disabled={currentPage <= 1}
				onclick={() => (page = Math.max(1, currentPage - 1))}
				class="rounded-lg border border-[#E5E9F0] bg-white p-1.5 text-[#172033] transition-colors hover:bg-[#F5F7FB] disabled:cursor-not-allowed disabled:opacity-40"
				aria-label="Previous page"
			>
				<ChevronLeft class="h-4 w-4" strokeWidth={1.8} />
			</button>
			<span class="px-2.5 text-xs font-semibold text-[#172033]">
				{currentPage} / {totalPages}
			</span>
			<button
				type="button"
				disabled={currentPage >= totalPages}
				onclick={() => (page = Math.min(totalPages, currentPage + 1))}
				class="rounded-lg border border-[#E5E9F0] bg-white p-1.5 text-[#172033] transition-colors hover:bg-[#F5F7FB] disabled:cursor-not-allowed disabled:opacity-40"
				aria-label="Next page"
			>
				<ChevronRight class="h-4 w-4" strokeWidth={1.8} />
			</button>
		</div>
	</div>
</div>

<ConfirmDialog
	open={Boolean(deleteTarget)}
	title={crmStore.t('confirm_delete_order_title')}
	message={crmStore.t('confirm_delete_order_msg', { id: deleteTarget?.orderNumber ?? '' })}
	confirmLabel={crmStore.t('btn_delete')}
	onCancel={() => (deleteTarget = null)}
	onConfirm={async () => {
		if (deleteTarget) {
			await crmStore.deleteOrder(deleteTarget.id);
			deleteTarget = null;
		}
	}}
/>
