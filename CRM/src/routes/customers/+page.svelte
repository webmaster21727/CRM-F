<script lang="ts">
	import {
		ChevronLeft,
		ChevronRight,
		Eye,
		MessageCircle,
		Pencil,
		Phone,
		Plus,
		Search,
		Trash2,
		X
	} from 'lucide-svelte';
	import CustomerDetailsDrawer from '#lib/components/customers/CustomerDetailsDrawer.svelte';
	import CustomerFormModal from '#lib/components/customers/CustomerFormModal.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import PageHeader from '#lib/components/shared/PageHeader.svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { Customer } from '#lib/types/crm';
	import {
		formatINR,
		formatPhoneDisplay,
		sanitizePhone
	} from '#lib/utils/formatters';

	let searchQuery = $state('');
	let page = $state(1);
	let pageSize = $state(10);

	let modalOpen = $state(false);
	let editingCustomer = $state<Customer | null>(null);
	let viewingCustomerId = $state<string | null>(null);
	let deleteTarget = $state<Customer | null>(null);

	const viewingCustomer = $derived(
		crmStore.customers.find((c) => c.id === viewingCustomerId) ?? null
	);

	function getCustomerStats(customer: Customer) {
		const phone = sanitizePhone(customer.mobile);
		const orders = crmStore.orders.filter(
			(o) => o.customerId === customer.id || sanitizePhone(o.mobile) === phone
		);
		const spend = orders
			.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned')
			.reduce((sum, o) => sum + o.grandTotal, 0);
		return { count: orders.length, spend };
	}

	const filteredCustomers = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return crmStore.customers;
		return crmStore.customers.filter((c) =>
			[c.name, c.mobile, c.city, c.address, c.pincode].join(' ').toLowerCase().includes(q)
		);
	});

	const totalPages = $derived(Math.max(1, Math.ceil(filteredCustomers.length / pageSize)));
	const currentPage = $derived(Math.min(page, totalPages));
	const paginated = $derived(
		filteredCustomers.slice((currentPage - 1) * pageSize, currentPage * pageSize)
	);

	function openAdd() {
		editingCustomer = null;
		modalOpen = true;
	}

	function openEdit(c: Customer) {
		editingCustomer = c;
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
	title={crmStore.t('page_customers_title')}
	description={crmStore.t('page_customers_desc')}
	breadcrumbs={[
		{ label: crmStore.t('brand_name'), href: '/dashboard' },
		{ label: crmStore.t('nav_customers') }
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
			<span>{crmStore.t('btn_add_customer')}</span>
		</button>
	{/snippet}
</PageHeader>

<div class="rounded-2xl border border-[#E5E9F0] bg-white shadow-xs">
	<div class="flex flex-col gap-3 border-b border-[#E5E9F0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
		<div class="text-sm font-bold text-[#172033]">
			{crmStore.t('nav_customers')} ({filteredCustomers.length})
		</div>
		<div class="relative w-full sm:w-72">
			<Search
				class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#697586]"
				strokeWidth={1.8}
			/>
			<input
				type="text"
				bind:value={searchQuery}
				oninput={() => (page = 1)}
				placeholder={crmStore.t('customer_search_placeholder')}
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
		<table class="w-full min-w-[780px] border-collapse text-left">
			<thead>
				<tr class="border-b border-[#E5E9F0] bg-[#F5F7FB]/70 text-xs font-semibold text-[#697586]">
					<th class="px-5 py-3">{crmStore.t('col_customer_name')}</th>
					<th class="px-5 py-3">{crmStore.t('col_mobile')}</th>
					<th class="px-5 py-3">{crmStore.t('form_city')}</th>
					<th class="px-5 py-3 text-center">{crmStore.t('customer_total_orders')}</th>
					<th class="px-5 py-3 text-right">{crmStore.t('customer_total_purchases')}</th>
					<th class="px-5 py-3 text-right">{crmStore.t('col_actions')}</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-[#E5E9F0] text-[13px]">
				{#if paginated.length === 0}
					<tr>
						<td colspan="6" class="px-6 py-12 text-center text-sm text-[#697586]">
							{crmStore.t('no_orders_found')}
						</td>
					</tr>
				{:else}
					{#each paginated as customer (customer.id)}
						{@const stats = getCustomerStats(customer)}
						<tr
							onclick={() => (viewingCustomerId = customer.id)}
							class="cursor-pointer transition-colors hover:bg-[#F5F7FB]/80"
						>
							<td class="px-5 py-3.5">
								<p class="font-semibold text-[#172033]">{customer.name}</p>
								<p class="line-clamp-1 text-xs text-[#697586]">{customer.address}</p>
							</td>
							<td class="px-5 py-3.5 font-medium whitespace-nowrap text-[#17243A]">
								{formatPhoneDisplay(customer.mobile)}
							</td>
							<td class="px-5 py-3.5 text-xs text-[#697586]">
								{customer.city}, {customer.state} - {customer.pincode}
							</td>
							<td class="px-5 py-3.5 text-center">
								<span
									class="inline-flex rounded-full bg-[#3975D7]/10 px-2.5 py-0.5 text-xs font-semibold text-[#3975D7]"
								>
									{stats.count}
								</span>
							</td>
							<td class="px-5 py-3.5 text-right font-bold text-[#168A55]">
								{money(stats.spend)}
							</td>
							<td class="px-5 py-3.5 text-right" onclick={(e) => e.stopPropagation()}>
								<div class="inline-flex items-center justify-end gap-1">
									<button
										type="button"
										onclick={() => (viewingCustomerId = customer.id)}
										title={crmStore.t('btn_view')}
										class="rounded-lg p-1.5 text-[#697586] hover:bg-[#3975D7]/10 hover:text-[#3975D7]"
									>
										<Eye class="h-4 w-4" strokeWidth={1.8} />
									</button>
									<button
										type="button"
										onclick={() => openEdit(customer)}
										title={crmStore.t('btn_edit')}
										class="rounded-lg p-1.5 text-[#697586] hover:bg-[#8B1E62]/10 hover:text-[#8B1E62]"
									>
										<Pencil class="h-4 w-4" strokeWidth={1.8} />
									</button>
									<a
										href={`tel:+${crmStore.settings.whatsapp.countryCode}${sanitizePhone(customer.mobile)}`}
										title={crmStore.t('action_call')}
										class="rounded-lg p-1.5 text-[#697586] hover:bg-[#3975D7]/10 hover:text-[#3975D7]"
									>
										<Phone class="h-4 w-4" strokeWidth={1.8} />
									</a>
									<a
										href={`https://wa.me/${crmStore.settings.whatsapp.countryCode}${sanitizePhone(customer.mobile)}`}
										target="_blank"
										rel="noopener noreferrer"
										title="WhatsApp"
										class="rounded-lg p-1.5 text-[#697586] hover:bg-[#168A55]/10 hover:text-[#168A55]"
									>
										<MessageCircle class="h-4 w-4" strokeWidth={1.8} />
									</a>
									<button
										type="button"
										onclick={() => (deleteTarget = customer)}
										title={crmStore.t('btn_delete')}
										class="rounded-lg p-1.5 text-[#697586] hover:bg-[#D64545]/10 hover:text-[#D64545]"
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

	<div class="flex items-center justify-between border-t border-[#E5E9F0] px-5 py-3 text-xs text-[#697586]">
		<span>
			{currentPage} / {totalPages} ({filteredCustomers.length})
		</span>
		<div class="flex items-center gap-1.5">
			<button
				type="button"
				disabled={currentPage <= 1}
				onclick={() => (page = Math.max(1, currentPage - 1))}
				class="rounded-lg border border-[#E5E9F0] bg-white p-1.5 text-[#172033] disabled:opacity-40"
				aria-label="Previous"
			>
				<ChevronLeft class="h-4 w-4" strokeWidth={1.8} />
			</button>
			<button
				type="button"
				disabled={currentPage >= totalPages}
				onclick={() => (page = Math.min(totalPages, currentPage + 1))}
				class="rounded-lg border border-[#E5E9F0] bg-white p-1.5 text-[#172033] disabled:opacity-40"
				aria-label="Next"
			>
				<ChevronRight class="h-4 w-4" strokeWidth={1.8} />
			</button>
		</div>
	</div>
</div>

<CustomerFormModal
	open={modalOpen}
	customer={editingCustomer}
	onClose={() => (modalOpen = false)}
/>

<CustomerDetailsDrawer
	customer={viewingCustomer}
	onClose={() => (viewingCustomerId = null)}
	onEdit={(c) => {
		viewingCustomerId = null;
		openEdit(c);
	}}
/>

<ConfirmDialog
	open={Boolean(deleteTarget)}
	title={crmStore.t('confirm_delete_customer_title')}
	message={crmStore.t('confirm_delete_customer_msg', { name: deleteTarget?.name ?? '' })}
	confirmLabel={crmStore.t('btn_delete')}
	onCancel={() => (deleteTarget = null)}
	onConfirm={() => {
		if (deleteTarget) {
			if (viewingCustomerId === deleteTarget.id) viewingCustomerId = null;
			crmStore.deleteCustomer(deleteTarget.id);
			deleteTarget = null;
		}
	}}
/>
