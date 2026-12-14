<script lang="ts">
	import { Printer, X } from 'lucide-svelte';
	import { fade, scale } from 'svelte/transition';
	import { getStatusLabel } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import {
		formatFullAddress,
		formatINR,
		formatPhoneDisplay,
		formatShortDate
	} from '#lib/utils/formatters';

	const order = $derived(crmStore.printableOrder);
	const company = $derived(crmStore.settings.company);

	function money(v: number): string {
		return formatINR(
			v,
			crmStore.settings.currency.indianNumbering,
			crmStore.settings.currency.symbol
		);
	}

	function triggerPrint() {
		window.print();
	}
</script>

{#if order}
	<div
		class="fixed inset-0 z-[60] flex items-center justify-center bg-[#17243A]/60 p-4 backdrop-blur-[2px] print:static print:bg-white print:p-0"
		transition:fade={{ duration: 150 }}
		role="dialog"
		aria-modal="true"
	>
		<div
			transition:scale={{ duration: 180, start: 0.97 }}
			class="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white shadow-2xl print:max-h-none print:rounded-none print:border-0 print:shadow-none"
		>
			<div class="no-print flex items-center justify-between border-b border-[#E5E9F0] px-6 py-4">
				<h3 class="text-base font-bold text-[#172033]">
					{crmStore.t('action_print_invoice')} • {order.orderNumber}
				</h3>
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={triggerPrint}
						class="inline-flex items-center gap-1.5 rounded-xl bg-[#8B1E62] px-4 py-2 text-xs font-semibold text-white hover:bg-[#751752]"
					>
						<Printer class="h-4 w-4" strokeWidth={1.8} />
						<span>{crmStore.t('btn_print')}</span>
					</button>
					<button
						type="button"
						onclick={() => crmStore.closePrintInvoice()}
						class="rounded-xl p-2 text-[#697586] hover:bg-[#F5F7FB] hover:text-[#172033]"
						aria-label={crmStore.t('btn_close')}
					>
						<X class="h-5 w-5" strokeWidth={1.8} />
					</button>
				</div>
			</div>

			<div class="overflow-y-auto p-8 text-[#172033]">
				<!-- Company Header -->
				<div class="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E9F0] pb-6">
					<div>
						<div class="flex items-center gap-2.5">
							<div
								class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#17243A] text-lg font-bold text-white"
							>
								C
							</div>
							<div>
								<h1 class="text-xl font-bold text-[#17243A]">{company.name}</h1>
								<p class="text-xs text-[#697586]">{company.tagline}</p>
							</div>
						</div>
						<p class="mt-3 text-xs text-[#697586]">
							{formatFullAddress(company.address, company.city, company.state, company.pincode)}
						</p>
						<p class="mt-0.5 text-xs text-[#697586]">
							Ph: +91 {formatPhoneDisplay(company.phone)} • {company.email}
						</p>
						{#if company.gstin}
							<p class="mt-0.5 text-xs font-medium text-[#172033]">GSTIN: {company.gstin}</p>
						{/if}
					</div>

					<div class="text-right">
						<p class="text-xs font-semibold tracking-wider text-[#8B1E62] uppercase">
							TAX INVOICE / SHIPPING LABEL
						</p>
						<p class="mt-1 text-lg font-bold text-[#17243A]">{order.orderNumber}</p>
						<p class="mt-1 text-xs text-[#697586]">
							{formatShortDate(order.createdAt, crmStore.lang)}
						</p>
						<p class="mt-1 text-xs font-semibold text-[#172033]">
							{getStatusLabel(order.status, crmStore.lang)} • {order.paymentMethod}
						</p>
					</div>
				</div>

				<!-- Ship To -->
				<div class="mt-6 rounded-xl border border-[#E5E9F0] bg-[#F5F7FB]/50 p-4">
					<p class="text-[11px] font-semibold tracking-wider text-[#697586] uppercase">
						{crmStore.t('drawer_shipping_address')}
					</p>
					<p class="mt-1 text-sm font-bold text-[#172033]">{order.customerName}</p>
					<p class="mt-0.5 text-xs text-[#172033]">
						{formatFullAddress(order.address, order.city, order.state, order.pincode)}
					</p>
					<p class="mt-1 text-xs font-medium text-[#17243A]">
						Mobile: +{crmStore.settings.whatsapp.countryCode} {formatPhoneDisplay(order.mobile)}
					</p>
				</div>

				<!-- Items Table -->
				<table class="mt-6 w-full border-collapse text-sm">
					<thead>
						<tr class="border-b border-[#E5E9F0] text-left text-xs text-[#697586] uppercase">
							<th class="py-2.5">{crmStore.t('col_product')}</th>
							<th class="py-2.5 text-right">{crmStore.t('drawer_unit_price')}</th>
							<th class="py-2.5 text-right">{crmStore.t('col_quantity')}</th>
							<th class="py-2.5 text-right">{crmStore.t('col_total_amount')}</th>
						</tr>
					</thead>
					<tbody>
						<tr class="border-b border-[#E5E9F0]">
							<td class="py-3.5">
								<p class="font-semibold text-[#172033]">{order.productName}</p>
								<p class="text-xs text-[#697586]">SKU: {order.productSku}</p>
							</td>
							<td class="py-3.5 text-right">{money(order.unitPrice)}</td>
							<td class="py-3.5 text-right">{order.quantity}</td>
							<td class="py-3.5 text-right font-semibold">{money(order.subtotal)}</td>
						</tr>
					</tbody>
				</table>

				<!-- Totals -->
				<div class="mt-6 flex justify-end">
					<div class="w-full max-w-xs space-y-2 text-sm">
						<div class="flex justify-between text-[#697586]">
							<span>{crmStore.t('drawer_subtotal')}</span>
							<span class="font-medium text-[#172033]">{money(order.subtotal)}</span>
						</div>
						<div class="flex justify-between text-[#697586]">
							<span>{crmStore.t('drawer_discount')}</span>
							<span class="font-medium text-[#168A55]">-{money(order.discount)}</span>
						</div>
						<div class="flex justify-between text-[#697586]">
							<span>{crmStore.t('drawer_delivery')}</span>
							<span class="font-medium text-[#172033]">
								{order.deliveryCharges === 0
									? crmStore.t('drawer_free_delivery')
									: money(order.deliveryCharges)}
							</span>
						</div>
						<div
							class="flex justify-between border-t border-[#E5E9F0] pt-2.5 text-base font-bold text-[#17243A]"
						>
							<span>{crmStore.t('drawer_grand_total')}</span>
							<span class="text-[#8B1E62]">{money(order.grandTotal)}</span>
						</div>
					</div>
				</div>

				{#if order.notes}
					<div class="mt-6 border-t border-dashed border-[#E5E9F0] pt-4 text-xs text-[#697586]">
						<span class="font-semibold text-[#172033]">{crmStore.t('drawer_notes')}: </span>
						{order.notes}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
