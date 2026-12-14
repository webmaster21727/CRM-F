<script lang="ts">
	import { Package, X } from 'lucide-svelte';
	import { fade, scale } from 'svelte/transition';
	import type { TranslationKey } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { Product, ProductStatus } from '#lib/types/crm';
	import { productFormSchema } from '#lib/utils/validators';

	interface Props {
		open: boolean;
		product: Product | null;
		onClose: () => void;
	}

	let { open, product, onClose }: Props = $props();

	let name = $state('');
	let nameGu = $state('');
	let sku = $state('');
	let price = $state(1250);
	let stock = $state(25);
	let courseLabel = $state('');
	let description = $state('');
	let image = $state('');
	let status = $state<ProductStatus>('Active');
	let errors = $state<Record<string, string>>({});
	let submitting = $state(false);

	$effect(() => {
		if (!open) return;
		errors = {};
		submitting = false;
		if (product) {
			name = product.name;
			nameGu = product.nameGu;
			sku = product.sku;
			price = product.price;
			stock = product.stock;
			courseLabel = product.courseLabel;
			description = product.description;
			image = product.image;
			status = product.status;
		} else {
			name = '';
			nameGu = '';
			sku = '';
			price = 1250;
			stock = 25;
			courseLabel = '';
			description = '';
			image = '';
			status = 'Active';
		}
	});

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (submitting) return;

		const parsed = productFormSchema.safeParse({
			name,
			nameGu,
			sku,
			price,
			stock,
			courseLabel,
			description,
			image,
			status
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
			crmStore.saveProduct(parsed.data, product?.id);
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
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B1E62]/10 text-[#8B1E62]">
						<Package class="h-5 w-5" strokeWidth={1.8} />
					</div>
					<h2 class="text-lg font-bold text-[#172033]">
						{product ? crmStore.t('form_edit_product_title') : crmStore.t('form_add_product_title')}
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
						<label for="prod-name-en" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_name_en')} *
						</label>
						<input
							id="prod-name-en"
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
						<label for="prod-name-gu" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_name_gu')} *
						</label>
						<input
							id="prod-name-gu"
							type="text"
							bind:value={nameGu}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.nameGu
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.nameGu}
							<p class="mt-1 text-xs text-[#D64545]">{errors.nameGu}</p>
						{/if}
					</div>

					<div>
						<label for="prod-sku" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_sku')} *
						</label>
						<input
							id="prod-sku"
							type="text"
							bind:value={sku}
							placeholder="CM-KIT-1M"
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm uppercase text-[#172033] focus:outline-none {errors.sku
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.sku}
							<p class="mt-1 text-xs text-[#D64545]">{errors.sku}</p>
						{/if}
					</div>

					<div>
						<label for="prod-course" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_course_label')} *
						</label>
						<input
							id="prod-course"
							type="text"
							bind:value={courseLabel}
							placeholder="1 મહિનો (1 કિટ)"
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.courseLabel
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.courseLabel}
							<p class="mt-1 text-xs text-[#D64545]">{errors.courseLabel}</p>
						{/if}
					</div>

					<div>
						<label for="prod-price" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_price')} *
						</label>
						<input
							id="prod-price"
							type="number"
							min="1"
							bind:value={price}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.price
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.price}
							<p class="mt-1 text-xs text-[#D64545]">{errors.price}</p>
						{/if}
					</div>

					<div>
						<label for="prod-stock" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_stock')} *
						</label>
						<input
							id="prod-stock"
							type="number"
							min="0"
							bind:value={stock}
							class="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#172033] focus:outline-none {errors.stock
								? 'border-[#D64545]'
								: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
						/>
						{#if errors.stock}
							<p class="mt-1 text-xs text-[#D64545]">{errors.stock}</p>
						{/if}
					</div>

					<div>
						<label for="prod-status" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_status')}
						</label>
						<select
							id="prod-status"
							bind:value={status}
							class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
						>
							<option value="Active">{crmStore.t('product_active')}</option>
							<option value="Inactive">{crmStore.t('product_inactive')}</option>
						</select>
					</div>

					<div>
						<label for="prod-img" class="block text-xs font-semibold text-[#172033]">
							{crmStore.t('product_image_url')}
						</label>
						<input
							id="prod-img"
							type="text"
							bind:value={image}
							placeholder="https://..."
							class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
						/>
					</div>
				</div>

				<div>
					<label for="prod-desc" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('product_description')} *
					</label>
					<textarea
						id="prod-desc"
						rows="3"
						bind:value={description}
						class="mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm text-[#172033] focus:outline-none {errors.description
							? 'border-[#D64545]'
							: 'border-[#E5E9F0] focus:border-[#8B1E62]'}"
					></textarea>
					{#if errors.description}
						<p class="mt-1 text-xs text-[#D64545]">{errors.description}</p>
					{/if}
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
