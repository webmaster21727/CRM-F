<script lang="ts">
	import { MapPin, MessageCircle, Pencil, Phone, ShoppingBag, X } from 'lucide-svelte';
	import { fade, fly } from 'svelte/transition';
	import StatusBadge from '#lib/components/shared/StatusBadge.svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { Customer } from '#lib/types/crm';
	import {
		formatFullAddress,
		formatINR,
		formatPhoneDisplay,
		formatShortDate,
		sanitizePhone
	} from '#lib/utils/formatters';

	interface Props {
		customer: Customer | null;
		onClose: () => void;
		onEdit: (customer: Customer) => void;
	}

	let { customer, onClose, onEdit }: Props = $props();

	const customerOrders = $derived.by(() => {
		if (!customer) return [];
		const phone = sanitizePhone(customer.mobile);
		return crmStore.orders
			.filter((o) => o.customerId === customer.id || sanitizePhone(o.mobile) === phone)
			.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
	});

	const totalSpend = $derived(
		customerOrders
			.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned')
			.reduce((sum, o) => sum + o.grandTotal, 0)
	);

	function money(v: number): string {
		return formatINR(
			v,
			crmStore.settings.currency.indianNumbering,
			crmStore.settings.currency.symbol
		);
	}
</script>

{#if customer}
	<div
		class="no-print fixed inset-0 z-50 flex justify-end bg-[#17243A]/40 backdrop-blur-[1px]"
		transition:fade={{ duration: 150 }}
		role="dialog"
		aria-modal="true"
	>
		<button
			type="button"
			class="flex-1 cursor-default"
			onclick={onClose}
			aria-label={crmStore.t('btn_close')}
		></button>

		<div
			transition:fly={{ x: 380, duration: 220 }}
			class="flex h-full w-full max-w-md flex-col border-l border-[#E5E9F0] bg-white shadow-2xl"
		>
			<div class="flex items-center justify-between border-b border-[#E5E9F0] px-6 py-4">
				<div>
					<h2 class="text-lg font-bold text-[#172033]">{customer.name}</h2>
					<p class="text-xs text-[#697586]">
						+{crmStore.settings.whatsapp.countryCode} {formatPhoneDisplay(customer.mobile)}
					</p>
				</div>
				<button
					type="button"
					onclick={onClose}
					class="rounded-xl p-2 text-[#697586] hover:bg-[#F5F7FB] hover:text-[#172033]"
					aria-label={crmStore.t('btn_close')}
				>
					<X class="h-5 w-5" strokeWidth={1.8} />
				</button>
			</div>

			<div class="flex-1 space-y-5 overflow-y-auto px-6 py-5">
				<!-- Metrics -->
				<div class="grid grid-cols-2 gap-3">
					<div class="rounded-2xl border border-[#E5E9F0] bg-[#F5F7FB]/70 p-4">
						<p class="text-xs text-[#697586]">{crmStore.t('customer_total_orders')}</p>
						<p class="mt-1 text-2xl font-bold text-[#172033]">{customerOrders.length}</p>
					</div>
					<div class="rounded-2xl border border-[#E5E9F0] bg-[#F5F7FB]/70 p-4">
						<p class="text-xs text-[#697586]">{crmStore.t('customer_total_purchases')}</p>
						<p class="mt-1 text-2xl font-bold text-[#168A55]">{money(totalSpend)}</p>
					</div>
				</div>

				<!-- Contact & Address -->
				<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4">
					<div class="flex items-start gap-2.5 text-sm text-[#172033]">
						<MapPin class="mt-0.5 h-4 w-4 shrink-0 text-[#8B1E62]" strokeWidth={1.8} />
						<span>
							{formatFullAddress(
								customer.address,
								customer.city,
								customer.state,
								customer.pincode
							)}
						</span>
					</div>
					{#if customer.notes}
						<p class="mt-3 rounded-xl bg-[#FFFBEB]/70 p-2.5 text-xs text-[#172033]">
							{customer.notes}
						</p>
					{/if}
					<div class="mt-4 flex gap-2">
						<a
							href={`tel:+${crmStore.settings.whatsapp.countryCode}${sanitizePhone(customer.mobile)}`}
							class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#3975D7]/25 bg-[#3975D7]/10 px-3 py-2 text-xs font-semibold text-[#3975D7] hover:bg-[#3975D7] hover:text-white"
						>
							<Phone class="h-3.5 w-3.5" strokeWidth={1.8} />
							<span>{crmStore.t('action_call')}</span>
						</a>
						<a
							href={`https://wa.me/${crmStore.settings.whatsapp.countryCode}${sanitizePhone(customer.mobile)}`}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#168A55]/25 bg-[#168A55]/10 px-3 py-2 text-xs font-semibold text-[#168A55] hover:bg-[#168A55] hover:text-white"
						>
							<MessageCircle class="h-3.5 w-3.5" strokeWidth={1.8} />
							<span>WhatsApp</span>
						</a>
					</div>
				</div>

				<!-- Order History -->
				<div>
					<h3 class="mb-3 flex items-center gap-2 text-xs font-bold tracking-wider text-[#697586] uppercase">
						<ShoppingBag class="h-3.5 w-3.5" strokeWidth={1.8} />
						<span>{crmStore.t('customer_order_history')} ({customerOrders.length})</span>
					</h3>

					{#if customerOrders.length === 0}
						<div class="rounded-2xl border border-dashed border-[#E5E9F0] p-6 text-center text-xs text-[#697586]">
							{crmStore.t('customer_no_orders')}
						</div>
					{:else}
						<div class="space-y-2.5">
							{#each customerOrders as ord (ord.id)}
								<button
									type="button"
									onclick={() => crmStore.openOrderDrawer(ord.id)}
									class="w-full rounded-xl border border-[#E5E9F0] bg-white p-3.5 text-left transition-all hover:border-[#8B1E62]/30 hover:bg-[#F5F7FB]/50"
								>
									<div class="flex items-center justify-between gap-2">
										<span class="text-xs font-bold text-[#17243A]">{ord.orderNumber}</span>
										<StatusBadge status={ord.status} />
									</div>
									<p class="mt-1.5 text-xs font-medium text-[#172033]">
										{ord.productName} × {ord.quantity}
									</p>
									<div class="mt-1.5 flex items-center justify-between text-xs text-[#697586]">
										<span>{formatShortDate(ord.createdAt, crmStore.lang)}</span>
										<span class="font-bold text-[#172033]">{money(ord.grandTotal)}</span>
									</div>
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<div class="flex items-center gap-2 border-t border-[#E5E9F0] bg-[#F5F7FB]/50 px-6 py-4">
				<button
					type="button"
					onclick={() => onEdit(customer)}
					class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#17243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24364D]"
				>
					<Pencil class="h-3.5 w-3.5" strokeWidth={1.8} />
					<span>{crmStore.t('btn_edit')}</span>
				</button>
				<button
					type="button"
					onclick={onClose}
					class="rounded-xl border border-[#E5E9F0] bg-white px-4 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F5F7FB]"
				>
					{crmStore.t('btn_close')}
				</button>
			</div>
		</div>
	</div>
{/if}
