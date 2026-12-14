<script lang="ts">
	import { Users, X } from 'lucide-svelte';
	import { fade, scale } from 'svelte/transition';
	import type { TranslationKey } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { Customer } from '#lib/types/crm';
	import { customerFormSchema } from '#lib/utils/validators';

	interface Props {
		open: boolean;
		customer: Customer | null;
		onClose: () => void;
	}

	let { open, customer, onClose }: Props = $props();

	let name = $state('');
	let mobile = $state('');
	let alternateMobile = $state('');
	let address = $state('');
	let city = $state('');
	let stateName = $state('ગુજરાત');
	let pincode = $state('');
	let notes = $state('');
	let errors = $state<Record<string, string>>({});
	let submitting = $state(false);

	$effect(() => {
		if (!open) return;
		errors = {};
		submitting = false;
		if (customer) {
			name = customer.name;
			mobile = customer.mobile;
			alternateMobile = customer.alternateMobile ?? '';
			address = customer.address;
			city = customer.city;
			stateName = customer.state;
			pincode = customer.pincode;
			notes = customer.notes ?? '';
		} else {
			name = '';
			mobile = '';
			alternateMobile = '';
			address = '';
			city = '';
			stateName = crmStore.lang === 'gu' ? 'ગુજરાત' : 'Gujarat';
			pincode = '';
			notes = '';
		}
	});

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (submitting) return;

		const parsed = customerFormSchema.safeParse({
			name,
			mobile,
			alternateMobile,
			address,
			city,
			state: stateName,
			pincode,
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
		try {
			crmStore.saveCustomer(parsed.data, customer?.id);
			onClose();
		} finally {
			submitting = false;
		}
	}
</script>

{#if open}
	<div
		class="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#17243A]/55 p-4 backdrop-blur-[2px]"
		transition:fade={{ duration: 150 }}
		role="dialog"
		aria-modal="true"
	>
		<div
			transition:scale={{ duration: 180, start: 0.97 }}
			class="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white shadow-2xl"
		>
			<div class="flex items-center justify-between border-b border-[#E5E9F0] px-6 py-4">
				<div class="flex items-center gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#3975D7]/10 text-[#3975D7]">
						<Users class="h-5 w-5" strokeWidth={1.8} />
					</div>
					<h2 class="text-lg font-bold text-[#172033]">
						{customer ? crmStore.t('form_edit_customer_title') : crmStore.t('form_add_customer_title')}
					</h2>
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

			<form onsubmit={handleSubmit} class="flex-1 space-y-4 overflow-y-auto px-6 py-5">
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label for="cust-name" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_customer_name')} *
						</label>
						<input
							id="cust-name"
							type="text"
							bind:value={name}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.name
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.name}
							<p class="mt-1 text-xs text-[#D64545]">{errors.name}</p>
						{/if}
					</div>

					<div>
						<label for="cust-mobile" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_mobile')} *
						</label>
						<input
							id="cust-mobile"
							type="tel"
							maxlength="13"
							bind:value={mobile}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.mobile
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.mobile}
							<p class="mt-1 text-xs text-[#D64545]">{errors.mobile}</p>
						{/if}
					</div>

					<div>
						<label for="cust-alt" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_alt_mobile')}
						</label>
						<input
							id="cust-alt"
							type="tel"
							maxlength="13"
							bind:value={alternateMobile}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.alternateMobile
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.alternateMobile}
							<p class="mt-1 text-xs text-[#D64545]">{errors.alternateMobile}</p>
						{/if}
					</div>

					<div>
						<label for="cust-pin" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_pincode')} *
						</label>
						<input
							id="cust-pin"
							type="text"
							maxlength="6"
							bind:value={pincode}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.pincode
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.pincode}
							<p class="mt-1 text-xs text-[#D64545]">{errors.pincode}</p>
						{/if}
					</div>
				</div>

				<div>
					<label for="cust-addr" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('form_address')} *
					</label>
					<input
						id="cust-addr"
						type="text"
						bind:value={address}
						class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.address
							? 'border-[#D64545]'
							: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
					/>
					{#if errors.address}
						<p class="mt-1 text-xs text-[#D64545]">{errors.address}</p>
					{/if}
				</div>

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label for="cust-city" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_city')} *
						</label>
						<input
							id="cust-city"
							type="text"
							bind:value={city}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.city
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.city}
							<p class="mt-1 text-xs text-[#D64545]">{errors.city}</p>
						{/if}
					</div>

					<div>
						<label for="cust-state" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('form_state')} *
						</label>
						<input
							id="cust-state"
							type="text"
							bind:value={stateName}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.state
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.state}
							<p class="mt-1 text-xs text-[#D64545]">{errors.state}</p>
						{/if}
					</div>
				</div>

				<div>
					<label for="cust-notes" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('customer_notes')}
					</label>
					<textarea
						id="cust-notes"
						rows="2"
						bind:value={notes}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
					></textarea>
				</div>

				<div class="flex items-center justify-end gap-2.5 border-t border-[#E5E9F0] pt-4">
					<button
						type="button"
						onclick={onClose}
						class="rounded-xl border border-[#E5E9F0] bg-white px-4 py-2 text-sm font-medium text-[#172033] hover:bg-[#F5F7FB]"
					>
						{crmStore.t('btn_cancel')}
					</button>
					<button
						type="submit"
						disabled={submitting}
						class="rounded-xl bg-[#8B1E62] px-5 py-2 text-sm font-semibold text-white hover:bg-[#751752]"
					>
						{crmStore.t('btn_save')}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
