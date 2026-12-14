<script lang="ts">
	import {
		CheckCircle,
		Clock,
		MapPin,
		MessageCircle,
		Package,
		Pencil,
		Phone,
		Printer,
		X
	} from 'lucide-svelte';
	import { fade, fly } from 'svelte/transition';
	import StatusBadge from '#lib/components/shared/StatusBadge.svelte';
	import { getStatusLabel, STATUS_ORDER } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { OrderStatus } from '#lib/types/crm';
	import {
		buildWhatsAppUrl,
		formatDateTime,
		formatFullAddress,
		formatINR,
		formatPhoneDisplay,
		sanitizePhone
	} from '#lib/utils/formatters';

	let selectedStatus = $state<OrderStatus>('New Order');

	const order = $derived(crmStore.selectedOrder);

	$effect(() => {
		if (order) {
			selectedStatus = order.status;
		}
	});

	function handleStatusUpdate() {
		if (!order) return;
		crmStore.updateOrderStatus(order.id, selectedStatus);
	}

	function money(val: number): string {
		return formatINR(
			val,
			crmStore.settings.currency.indianNumbering,
			crmStore.settings.currency.symbol
		);
	}

	const waHref = $derived(
		order
			? buildWhatsAppUrl(
					order.mobile,
					crmStore.settings.whatsapp.countryCode,
					crmStore.settings.whatsapp.messageTemplate,
					order,
					getStatusLabel(order.status, crmStore.lang)
				)
			: '#'
	);
</script>

{#if order}
	<div
		class="no-print fixed inset-0 z-50 flex justify-end bg-[#17243A]/40 backdrop-blur-[1px]"
		transition:fade={{ duration: 160 }}
		role="dialog"
		aria-modal="true"
		aria-label={crmStore.t('drawer_order_title')}
	>
		<button
			type="button"
			class="flex-1 cursor-default"
			onclick={() => crmStore.closeOrderDrawer()}
			aria-label={crmStore.t('btn_close')}
		></button>

		<div
			transition:fly={{ x: 380, duration: 220 }}
			class="flex h-full w-full max-w-md flex-col border-l border-[#E5E9F0] bg-white shadow-2xl"
		>
			<!-- Drawer Header -->
			<div class="flex items-center justify-between border-b border-[#E5E9F0] px-6 py-4">
				<div>
					<div class="flex items-center gap-2.5">
						<h2 class="text-lg font-bold text-[#172033]">
							Order {order.orderNumber}
						</h2>
						<StatusBadge status={order.status} />
					</div>
					<p class="mt-0.5 text-xs text-[#697586]">
						{formatDateTime(order.createdAt, crmStore.lang, crmStore.settings.general.dateFormat)}
					</p>
				</div>
				<button
					type="button"
					onclick={() => crmStore.closeOrderDrawer()}
					class="rounded-xl p-2 text-[#697586] transition-colors hover:bg-[#F5F7FB] hover:text-[#172033]"
					aria-label={crmStore.t('btn_close')}
				>
					<X class="h-5 w-5" strokeWidth={1.8} />
				</button>
			</div>

			<!-- Drawer Content -->
			<div class="flex-1 space-y-5 overflow-y-auto px-6 py-5">
				<!-- Customer Info -->
				<div class="rounded-2xl border border-[#E5E9F0] bg-[#F5F7FB]/60 p-4">
					<div class="flex items-start justify-between gap-3">
						<div>
							<p class="text-[11px] font-semibold tracking-wide text-[#697586] uppercase">
								{crmStore.t('drawer_customer_info')}
							</p>
							<h3 class="mt-1 text-base font-semibold text-[#172033]">
								{order.customerName}
							</h3>
							<p class="mt-1 text-sm font-medium text-[#17243A]">
								+{crmStore.settings.whatsapp.countryCode} {formatPhoneDisplay(order.mobile)}
							</p>
							{#if order.alternateMobile}
								<p class="text-xs text-[#697586]">
									Alt: +{crmStore.settings.whatsapp.countryCode}
									{formatPhoneDisplay(order.alternateMobile)}
								</p>
							{/if}
						</div>

						<div class="flex items-center gap-1.5">
							<a
								href={waHref}
								target="_blank"
								rel="noopener noreferrer"
								class="flex h-9 w-9 items-center justify-center rounded-xl border border-[#168A55]/25 bg-[#168A55]/10 text-[#168A55] transition-colors hover:bg-[#168A55] hover:text-white"
								title={crmStore.t('action_whatsapp')}
							>
								<MessageCircle class="h-4 w-4" strokeWidth={1.9} />
							</a>
							<a
								href={`tel:+${crmStore.settings.whatsapp.countryCode}${sanitizePhone(order.mobile)}`}
								class="flex h-9 w-9 items-center justify-center rounded-xl border border-[#3975D7]/25 bg-[#3975D7]/10 text-[#3975D7] transition-colors hover:bg-[#3975D7] hover:text-white"
								title={crmStore.t('action_call')}
							>
								<Phone class="h-4 w-4" strokeWidth={1.9} />
							</a>
						</div>
					</div>

					<div class="mt-3.5 border-t border-[#E5E9F0] pt-3">
						<div class="flex items-start gap-2 text-xs text-[#697586]">
							<MapPin class="mt-0.5 h-4 w-4 shrink-0 text-[#8B1E62]" strokeWidth={1.8} />
							<span class="leading-relaxed text-[#172033]">
								{formatFullAddress(order.address, order.city, order.state, order.pincode)}
							</span>
						</div>
					</div>
				</div>

				<!-- Product & Pricing Summary -->
				<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4">
					<p class="text-[11px] font-semibold tracking-wide text-[#697586] uppercase">
						{crmStore.t('drawer_order_summary')}
					</p>

					<div class="mt-3 flex items-start justify-between gap-3 border-b border-[#E5E9F0] pb-3">
						<div class="flex items-start gap-2.5">
							<div
								class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#8B1E62]/10 text-[#8B1E62]"
							>
								<Package class="h-4 w-4" strokeWidth={1.8} />
							</div>
							<div>
								<p class="text-sm font-semibold text-[#172033]">{order.productName}</p>
								<p class="text-xs text-[#697586]">
									SKU: {order.productSku} • {crmStore.t('col_quantity')}: {order.quantity}
								</p>
							</div>
						</div>
						<p class="text-sm font-semibold text-[#172033]">{money(order.unitPrice)}</p>
					</div>

					<div class="mt-3 space-y-2 text-sm">
						<div class="flex items-center justify-between text-[#697586]">
							<span>{crmStore.t('drawer_subtotal')}</span>
							<span class="font-medium text-[#172033]">{money(order.subtotal)}</span>
						</div>
						{#if order.discount > 0}
							<div class="flex items-center justify-between text-[#697586]">
								<span>{crmStore.t('drawer_discount')}</span>
								<span class="font-medium text-[#168A55]">-{money(order.discount)}</span>
							</div>
						{/if}
						<div class="flex items-center justify-between text-[#697586]">
							<span>{crmStore.t('drawer_delivery')}</span>
							<span class="font-medium text-[#168A55]">
								{order.deliveryCharges === 0
									? crmStore.t('drawer_free_delivery')
									: money(order.deliveryCharges)}
							</span>
						</div>
						<div class="flex items-center justify-between text-[#697586]">
							<span>{crmStore.t('drawer_payment_method')}</span>
							<span class="rounded-md bg-[#F5F7FB] px-2 py-0.5 text-xs font-semibold text-[#17243A]">
								{order.paymentMethod}
							</span>
						</div>
						<div
							class="flex items-center justify-between border-t border-[#E5E9F0] pt-2.5 text-base font-bold text-[#172033]"
						>
							<span>{crmStore.t('drawer_grand_total')}</span>
							<span class="text-[#8B1E62]">{money(order.grandTotal)}</span>
						</div>
					</div>
				</div>

				<!-- Order Notes -->
				{#if order.notes}
					<div class="rounded-2xl border border-[#E5E9F0] bg-[#FFFBEB]/60 p-4">
						<p class="text-[11px] font-semibold tracking-wide text-[#A67412] uppercase">
							{crmStore.t('drawer_notes')}
						</p>
						<p class="mt-1 text-sm leading-relaxed text-[#172033]">{order.notes}</p>
					</div>
				{/if}

				<!-- Status Update Controls -->
				<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4">
					<label
						for="drawer-status-select"
						class="block text-xs font-semibold text-[#172033]"
					>
						{crmStore.t('drawer_update_status')}
					</label>
					<div class="mt-2 flex flex-col gap-2.5">
						<select
							id="drawer-status-select"
							bind:value={selectedStatus}
							class="w-full rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] px-3.5 py-2.5 text-sm font-medium text-[#172033] focus:border-[#8B1E62] focus:bg-white focus:ring-2 focus:ring-[#8B1E62]/15 focus:outline-none"
						>
							{#each STATUS_ORDER as st (st)}
								<option value={st}>{getStatusLabel(st, crmStore.lang)}</option>
							{/each}
						</select>

						<button
							type="button"
							disabled={selectedStatus === order.status}
							onclick={handleStatusUpdate}
							class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#8B1E62] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#751752] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
						>
							<CheckCircle class="h-4 w-4" strokeWidth={2} />
							<span>{crmStore.t('drawer_btn_update_status')}</span>
						</button>
					</div>
				</div>

				<!-- Order Timeline -->
				<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4">
					<p class="mb-3 text-[11px] font-semibold tracking-wide text-[#697586] uppercase">
						{crmStore.t('drawer_timeline')}
					</p>
					<div class="relative space-y-4 pl-5 before:absolute before:top-1.5 before:bottom-1.5 before:left-[7px] before:w-[2px] before:bg-[#E5E9F0]">
						{#each [...order.timeline].reverse() as item (item.id)}
							<div class="relative">
								<span
									class="absolute top-1 -left-5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-[#8B1E62]"
								></span>
								<div class="flex items-center justify-between gap-2">
									<span class="text-xs font-semibold text-[#172033]">
										{getStatusLabel(item.status, crmStore.lang)}
									</span>
									<span class="flex items-center gap-1 text-[11px] text-[#697586]">
										<Clock class="h-3 w-3" strokeWidth={1.8} />
										{formatDateTime(item.timestamp, crmStore.lang, 'relative')}
									</span>
								</div>
								<p class="mt-0.5 text-xs text-[#697586]">{item.note}</p>
								<p class="mt-0.5 text-[10px] text-[#94A3B8]">{item.actor}</p>
							</div>
						{/each}
					</div>
				</div>
			</div>

			<!-- Drawer Footer Actions -->
			<div class="space-y-2 border-t border-[#E5E9F0] bg-[#F5F7FB]/50 px-6 py-4">
				<div class="grid grid-cols-2 gap-2">
					<button
						type="button"
						onclick={() => crmStore.openEditOrderModal(order.id)}
						class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E9F0] bg-white px-3 py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F5F7FB]"
					>
						<Pencil class="h-3.5 w-3.5" strokeWidth={1.8} />
						<span>{crmStore.t('action_edit')}</span>
					</button>

					<button
						type="button"
						onclick={() => crmStore.openPrintInvoice(order.id)}
						class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E9F0] bg-white px-3 py-2 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F5F7FB]"
					>
						<Printer class="h-3.5 w-3.5" strokeWidth={1.8} />
						<span>{crmStore.t('action_print_invoice')}</span>
					</button>
				</div>

				<div class="grid grid-cols-2 gap-2">
					<a
						href={waHref}
						target="_blank"
						rel="noopener noreferrer"
						class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#168A55]/30 bg-[#168A55]/10 px-3 py-2 text-xs font-semibold text-[#168A55] transition-colors hover:bg-[#168A55] hover:text-white"
					>
						<MessageCircle class="h-3.5 w-3.5" strokeWidth={1.8} />
						<span>{crmStore.t('action_whatsapp')}</span>
					</a>

					<button
						type="button"
						onclick={() => crmStore.closeOrderDrawer()}
						class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E9F0] bg-white px-3 py-2 text-xs font-semibold text-[#697586] transition-colors hover:bg-[#F5F7FB] hover:text-[#172033]"
					>
						<span>{crmStore.t('btn_close')}</span>
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}
