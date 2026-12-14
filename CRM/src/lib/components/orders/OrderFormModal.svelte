<script lang="ts">
	import { X, ShoppingCart, AlertCircle } from 'lucide-svelte';
	import { fade, scale } from 'svelte/transition';
	import { getStatusLabel, STATUS_ORDER, type TranslationKey } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { OrderStatus, PaymentMethod } from '#lib/types/crm';
	import { formatINR } from '#lib/utils/formatters';
	import { orderFormSchema } from '#lib/utils/validators';

	let selectedCustomerId = $state('');
	let customerName = $state('');
	let mobile = $state('');
	let alternateMobile = $state('');
	let address = $state('');
	let city = $state('');
	let stateName = $state('ગુજરાત');
	let pincode = $state('');
	let productId = $state('');
	let unitPrice = $state(0);
	let quantity = $state(1);
	let discount = $state(0);
	let deliveryCharges = $state(0);
	let paymentMethod = $state<PaymentMethod>('COD');
	let status = $state<OrderStatus>('New Order');
	let notes = $state('');

	let errors = $state<Record<string, string>>({});
	let submitting = $state(false);

	const editingOrder = $derived(crmStore.editingOrder);
	const isEdit = $derived(Boolean(editingOrder));

	const activeProducts = $derived(
		crmStore.products.filter((p) => p.status === 'Active' || p.id === productId)
	);

	const selectedProduct = $derived(crmStore.products.find((p) => p.id === productId) ?? null);

	const subtotal = $derived(Math.max(0, (Number(unitPrice) || 0) * (Number(quantity) || 0)));
	const safeDiscount = $derived(Math.min(subtotal, Math.max(0, Number(discount) || 0)));
	const grandTotal = $derived(
		Math.max(0, subtotal - safeDiscount + Math.max(0, Number(deliveryCharges) || 0))
	);

	$effect(() => {
		if (!crmStore.orderModalOpen) return;
		errors = {};
		submitting = false;

		if (editingOrder) {
			selectedCustomerId = editingOrder.customerId;
			customerName = editingOrder.customerName;
			mobile = editingOrder.mobile;
			alternateMobile = editingOrder.alternateMobile ?? '';
			address = editingOrder.address;
			city = editingOrder.city;
			stateName = editingOrder.state;
			pincode = editingOrder.pincode;
			productId = editingOrder.productId;
			unitPrice = editingOrder.unitPrice;
			quantity = editingOrder.quantity;
			discount = editingOrder.discount;
			deliveryCharges = editingOrder.deliveryCharges;
			paymentMethod = editingOrder.paymentMethod;
			status = editingOrder.status;
			notes = editingOrder.notes;
		} else {
			const firstActive = crmStore.products.find((p) => p.status === 'Active') ?? crmStore.products[0];
			selectedCustomerId = '';
			customerName = '';
			mobile = '';
			alternateMobile = '';
			address = '';
			city = '';
			stateName = crmStore.lang === 'gu' ? 'ગુજરાત' : 'Gujarat';
			pincode = '';
			productId = firstActive?.id ?? '';
			unitPrice = firstActive?.price ?? 0;
			quantity = 1;
			discount = 0;
			deliveryCharges = crmStore.settings.order.defaultDeliveryCharges;
			paymentMethod = crmStore.settings.order.defaultPaymentMethod;
			status = 'New Order';
			notes = '';
		}
	});

	function handleCustomerPick() {
		if (!selectedCustomerId) return;
		const c = crmStore.customers.find((item) => item.id === selectedCustomerId);
		if (!c) return;
		customerName = c.name;
		mobile = c.mobile;
		alternateMobile = c.alternateMobile ?? '';
		address = c.address;
		city = c.city;
		stateName = c.state;
		pincode = c.pincode;
	}

	function handleProductChange() {
		const p = crmStore.products.find((item) => item.id === productId);
		if (p) {
			unitPrice = p.price;
			if (!isEdit) {
				const currentSub = p.price * Math.max(1, quantity);
				deliveryCharges =
					currentSub >= crmStore.settings.order.freeDeliveryAbove
						? 0
						: crmStore.settings.order.defaultDeliveryCharges;
			}
		}
	}

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (submitting) return;

		const parsed = orderFormSchema.safeParse({
			customerName,
			mobile,
			alternateMobile,
			address,
			city,
			state: stateName,
			pincode,
			productId,
			unitPrice,
			quantity,
			discount,
			deliveryCharges,
			paymentMethod,
			status,
			notes
		});

		if (!parsed.success) {
			const fieldErrors: Record<string, string> = {};
			for (const issue of parsed.error.issues) {
				const key = String(issue.path[0] ?? 'form');
				if (!fieldErrors[key]) {
					fieldErrors[key] = crmStore.t(issue.message as TranslationKey);
				}
			}
			errors = fieldErrors;
			return;
		}

		submitting = true;
		errors = {};

		try {
			if (isEdit && editingOrder) {
				crmStore.updateOrder(editingOrder.id, parsed.data);
			} else {
				const created = crmStore.createOrder(parsed.data);
				crmStore.openOrderDrawer(created.id);
			}
			crmStore.closeOrderModal();
		} finally {
			submitting = false;
		}
	}

	function money(v: number): string {
		return formatINR(
			v,
			crmStore.settings.currency.indianNumbering,
			crmStore.settings.currency.symbol
		);
	}
</script>

{#if crmStore.orderModalOpen}
	<div
		class="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#17243A]/55 p-3 backdrop-blur-[2px] sm:p-5"
		transition:fade={{ duration: 150 }}
		role="dialog"
		aria-modal="true"
		aria-label={isEdit ? crmStore.t('form_edit_order_title') : crmStore.t('form_new_order_title')}
	>
		<div
			transition:scale={{ duration: 180, start: 0.97 }}
			class="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white shadow-2xl"
		>
			<!-- Modal Header -->
			<div class="flex items-center justify-between border-b border-[#E5E9F0] px-6 py-4">
				<div class="flex items-center gap-3">
					<div
						class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B1E62]/10 text-[#8B1E62]"
					>
						<ShoppingCart class="h-5 w-5" strokeWidth={1.8} />
					</div>
					<div>
						<h2 class="text-lg font-bold text-[#172033]">
							{isEdit ? crmStore.t('form_edit_order_title') : crmStore.t('form_new_order_title')}
						</h2>
						{#if editingOrder}
							<p class="text-xs font-medium text-[#697586]">{editingOrder.orderNumber}</p>
						{/if}
					</div>
				</div>
				<button
					type="button"
					onclick={() => crmStore.closeOrderModal()}
					class="rounded-xl p-2 text-[#697586] transition-colors hover:bg-[#F5F7FB] hover:text-[#172033]"
					aria-label={crmStore.t('btn_close')}
				>
					<X class="h-5 w-5" strokeWidth={1.8} />
				</button>
			</div>

			<!-- Modal Body -->
			<form onsubmit={handleSubmit} class="flex-1 overflow-y-auto px-6 py-5">
				<div class="space-y-4">
					{#if !isEdit && crmStore.customers.length > 0}
						<div class="rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] p-3">
							<label for="order-existing-cust" class="block text-xs font-semibold text-[#172033]">
								{crmStore.t('form_select_existing_customer')}
							</label>
							<select
								id="order-existing-cust"
								bind:value={selectedCustomerId}
								onchange={handleCustomerPick}
								class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3 py-2 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
							>
								<option value="">--</option>
								{#each crmStore.customers as c (c.id)}
									<option value={c.id}>{c.name} ({c.mobile}) - {c.city}</option>
								{/each}
							</select>
						</div>
					{/if}

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="ord-cust-name" class="block text-xs font-semibold text-[#172033]">
								{crmStore.t('form_customer_name')} *
							</label>
							<input
								id="ord-cust-name"
								type="text"
								bind:value={customerName}
								class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.customerName
									? 'border-[#D64545] focus:ring-2 focus:ring-[#D64545]/15'
									: 'border-[#E5E9F0] focus:border-[#8B1E62] focus:ring-2 focus:ring-[#8B1E62]/15'}"
							/>
							{#if errors.customerName}
								<p class="mt-1 text-xs text-[#D64545]">{errors.customerName}</p>
							{/if}
						</div>

						<div>
							<label for="ord-mobile" class="block text-xs font-semibold text-[#172033]">
								{crmStore.t('form_mobile')} *
							</label>
							<input
								id="ord-mobile"
								type="tel"
								maxlength="13"
								bind:value={mobile}
								placeholder="9876543210"
								class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.mobile
									? 'border-[#D64545] focus:ring-2 focus:ring-[#D64545]/15'
									: 'border-[#E5E9F0] focus:border-[#8B1E62] focus:ring-2 focus:ring-[#8B1E62]/15'}"
							/>
							{#if errors.mobile}
								<p class="mt-1 text-xs text-[#D64545]">{errors.mobile}</p>
							{/if}
						</div>

						<div>
							<label for="ord-alt-mobile" class="block text-xs font-semibold text-[#172033]">
								{crmStore.t('form_alt_mobile')}
							</label>
							<input
								id="ord-alt-mobile"
								type="tel"
								maxlength="13"
								bind:value={alternateMobile}
								class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.alternateMobile
									? 'border-[#D64545] focus:ring-2 focus:ring-[#D64545]/15'
									: 'border-[#E5E9F0] focus:border-[#8B1E62] focus:ring-2 focus:ring-[#8B1E62]/15'}"
							/>
							{#if errors.alternateMobile}
								<p class="mt-1 text-xs text-[#D64545]">{errors.alternateMobile}</p>
							{/if}
						</div>

						<div>
							<label for="ord-pincode" class="block text-xs font-semibold text-[#172033]">
								{crmStore.t('form_pincode')} *
							</label>
							<input
								id="ord-pincode"
								type="text"
								maxlength="6"
								bind:value={pincode}
								placeholder="380054"
								class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.pincode
									? 'border-[#D64545] focus:ring-2 focus:ring-[#D64545]/15'
									: 'border-[#E5E9F0] focus:border-[#8B1E62] focus:ring-2 focus:ring-[#8B1E62]/15'}"
							/>
							{#if errors.pincode}
								<p class="mt-1 text-xs text-[#D64545]">{errors.pincode}</p>
							{/if}
						</div>
					</div>

					<div>
						<label for="ord-address" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_address')} *
						</label>
						<input
							id="ord-address"
							type="text"
							bind:value={address}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.address
								? 'border-[#D64545] focus:ring-2 focus:ring-[#D64545]/15'
								: 'border-[#E5E9F0] focus:border-[#8B1E62] focus:ring-2 focus:ring-[#8B1E62]/15'}"
						/>
						{#if errors.address}
							<p class="mt-1 text-xs text-[#D64545]">{errors.address}</p>
						{/if}
					</div>

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="ord-city" class="block text-xs font-semibold text-[#172033]">
								{crmStore.t('form_city')} *
							</label>
							<input
								id="ord-city"
								type="text"
								bind:value={city}
								class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.city
									? 'border-[#D64545] focus:ring-2 focus:ring-[#D64545]/15'
									: 'border-[#E5E9F0] focus:border-[#8B1E62] focus:ring-2 focus:ring-[#8B1E62]/15'}"
							/>
							{#if errors.city}
								<p class="mt-1 text-xs text-[#D64545]">{errors.city}</p>
							{/if}
						</div>

						<div>
							<label for="ord-state" class="block text-xs font-semibold text-[#172033]">
								{crmStore.t('form_state')} *
							</label>
							<input
								id="ord-state"
								type="text"
								bind:value={stateName}
								class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.state
									? 'border-[#D64545] focus:ring-2 focus:ring-[#D64545]/15'
									: 'border-[#E5E9F0] focus:border-[#8B1E62] focus:ring-2 focus:ring-[#8B1E62]/15'}"
							/>
							{#if errors.state}
								<p class="mt-1 text-xs text-[#D64545]">{errors.state}</p>
							{/if}
						</div>
					</div>

					<!-- Product & Calculation -->
					<div class="border-t border-[#E5E9F0] pt-4">
						<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<div class="sm:col-span-2">
								<label for="ord-product" class="block text-xs font-semibold text-[#172033]">
									{crmStore.t('form_product')} *
								</label>
								<select
									id="ord-product"
									bind:value={productId}
									onchange={handleProductChange}
									class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
								>
									{#each activeProducts as p (p.id)}
										<option value={p.id}>
											{crmStore.lang === 'gu' ? p.nameGu : p.name} ({money(p.price)} • Stock: {p.stock})
										</option>
									{/each}
								</select>
								{#if selectedProduct && quantity > selectedProduct.stock && !isEdit}
									<p class="mt-1 flex items-center gap-1 text-xs text-[#D69A25]">
										<AlertCircle class="h-3.5 w-3.5" strokeWidth={1.8} />
										<span>
											{crmStore.lang === 'gu'
												? `ચેતવણી: સ્ટોક માત્ર ${selectedProduct.stock} નંગ છે.`
												: `Notice: Only ${selectedProduct.stock} units currently in stock.`}
										</span>
									</p>
								{/if}
							</div>

							<div>
								<label for="ord-price" class="block text-xs font-semibold text-[#172033]">
									{crmStore.t('form_unit_price')} *
								</label>
								<input
									id="ord-price"
									type="number"
									min="1"
									bind:value={unitPrice}
									class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
								/>
							</div>

							<div>
								<label for="ord-qty" class="block text-xs font-semibold text-[#172033]">
									{crmStore.t('form_quantity')} *
								</label>
								<input
									id="ord-qty"
									type="number"
									min="1"
									max="999"
									bind:value={quantity}
									class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
								/>
							</div>

							<div>
								<label for="ord-discount" class="block text-xs font-semibold text-[#172033]">
									{crmStore.t('form_discount')}
								</label>
								<input
									id="ord-discount"
									type="number"
									min="0"
									bind:value={discount}
									class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
								/>
							</div>

							<div>
								<label for="ord-delivery" class="block text-xs font-semibold text-[#172033]">
									{crmStore.t('form_delivery_charges')}
								</label>
								<input
									id="ord-delivery"
									type="number"
									min="0"
									bind:value={deliveryCharges}
									class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
								/>
							</div>

							<div>
								<label for="ord-payment" class="block text-xs font-semibold text-[#172033]">
									{crmStore.t('form_payment_method')}
								</label>
								<select
									id="ord-payment"
									bind:value={paymentMethod}
									class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
								>
									<option value="COD">COD (Cash on Delivery)</option>
									<option value="UPI">UPI</option>
									<option value="Bank Transfer">Bank Transfer</option>
									<option value="Card">Card</option>
								</select>
							</div>

							<div>
								<label for="ord-status" class="block text-xs font-semibold text-[#172033]">
									{crmStore.t('form_order_status')}
								</label>
								<select
									id="ord-status"
									bind:value={status}
									class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
								>
									{#each STATUS_ORDER as st (st)}
										<option value={st}>{getStatusLabel(st, crmStore.lang)}</option>
									{/each}
								</select>
							</div>
						</div>
					</div>

					<div>
						<label for="ord-notes" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_order_notes')}
						</label>
						<textarea
							id="ord-notes"
							rows="2"
							bind:value={notes}
							class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
						></textarea>
					</div>

					<!-- Live Calculation Card -->
					<div class="rounded-2xl border border-[#E5E9F0] bg-[#F5F7FB] p-4">
						<div class="space-y-1.5 text-sm">
							<div class="flex justify-between text-[#697586]">
								<span>{crmStore.t('drawer_subtotal')}</span>
								<span class="font-medium text-[#172033]">{money(subtotal)}</span>
							</div>
							<div class="flex justify-between text-[#697586]">
								<span>{crmStore.t('drawer_discount')}</span>
								<span class="font-medium text-[#168A55]">-{money(safeDiscount)}</span>
							</div>
							<div class="flex justify-between text-[#697586]">
								<span>{crmStore.t('drawer_delivery')}</span>
								<span class="font-medium text-[#172033]">
									{Number(deliveryCharges) === 0
										? crmStore.t('drawer_free_delivery')
										: money(Number(deliveryCharges) || 0)}
								</span>
							</div>
							<div
								class="flex justify-between border-t border-[#E5E9F0] pt-2 text-base font-bold text-[#172033]"
							>
								<span>{crmStore.t('drawer_grand_total')}</span>
								<span class="text-[#8B1E62]">{money(grandTotal)}</span>
							</div>
						</div>
					</div>
				</div>

				<!-- Footer -->
				<div class="mt-6 flex items-center justify-end gap-2.5 border-t border-[#E5E9F0] pt-4">
					<button
						type="button"
						onclick={() => crmStore.closeOrderModal()}
						class="rounded-xl border border-[#E5E9F0] bg-white px-4 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F5F7FB]"
					>
						{crmStore.t('btn_cancel')}
					</button>
					<button
						type="submit"
						disabled={submitting}
						class="rounded-xl bg-[#8B1E62] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#751752] active:scale-[0.98] disabled:opacity-60"
					>
						{isEdit ? crmStore.t('form_update_order') : crmStore.t('form_submit_order')}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
