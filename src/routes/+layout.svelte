<script lang="ts">
	import './layout.css';
	import { Lock, RotateCcw } from 'lucide-svelte';
	import favicon from '#lib/assets/favicon.svg';
	import Sidebar from '#lib/components/layout/Sidebar.svelte';
	import Topbar from '#lib/components/layout/Topbar.svelte';
	import InvoicePrintModal from '#lib/components/orders/InvoicePrintModal.svelte';
	import OrderDetailsDrawer from '#lib/components/orders/OrderDetailsDrawer.svelte';
	import OrderFormModal from '#lib/components/orders/OrderFormModal.svelte';
	import ConfirmDialog from '#lib/components/shared/ConfirmDialog.svelte';
	import ToastContainer from '#lib/components/shared/ToastContainer.svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';

	let { children } = $props();
	let resetConfirmOpen = $state(false);

	$effect(() => {
		crmStore.init();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{crmStore.t('brand_name')} — {crmStore.t('brand_subtitle')}</title>
</svelte:head>

{#if crmStore.isLocked}
	<div class="flex min-h-screen items-center justify-center bg-[#17243A] p-4">
		<div class="w-full max-w-md rounded-2xl border border-white/10 bg-white p-8 text-center shadow-2xl">
			<div
				class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B1E62]/10 text-[#8B1E62]"
			>
				<Lock class="h-7 w-7" strokeWidth={1.8} />
			</div>
			<h1 class="mt-4 text-xl font-bold text-[#172033]">{crmStore.t('session_locked_title')}</h1>
			<p class="mt-1.5 text-sm text-[#697586]">{crmStore.t('session_locked_desc')}</p>
			<div class="mt-6 flex flex-col gap-2.5">
				<button
					type="button"
					onclick={() => crmStore.unlockSession()}
					class="w-full rounded-xl bg-[#8B1E62] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#751752]"
				>
					{crmStore.t('session_unlock_btn')}
				</button>
				<button
					type="button"
					onclick={() => crmStore.resetDemoData()}
					class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E9F0] bg-white px-4 py-2 text-xs font-medium text-[#697586] hover:bg-[#F5F7FB] hover:text-[#172033]"
				>
					<RotateCcw class="h-3.5 w-3.5" strokeWidth={1.8} />
					<span>{crmStore.t('profile_reset_demo')}</span>
				</button>
			</div>
		</div>
	</div>
{:else}
	<div class="min-h-screen bg-[#F5F7FB]">
		<Sidebar />

		<div
			class="flex min-h-screen flex-col transition-all duration-200 {crmStore.sidebarCollapsed
				? 'lg:pl-[76px]'
				: 'lg:pl-[250px]'}"
		>
			<Topbar onRequestResetDemo={() => (resetConfirmOpen = true)} />

			<main class="no-print flex-1 p-4 sm:p-6">
				<div class="mx-auto max-w-[1440px]">
					{@render children()}
				</div>
			</main>
		</div>

		<OrderDetailsDrawer />
		<OrderFormModal />
		<InvoicePrintModal />
		<ToastContainer />

		<ConfirmDialog
			open={resetConfirmOpen}
			title={crmStore.t('confirm_reset_title')}
			message={crmStore.t('confirm_reset_msg')}
			danger={false}
			onCancel={() => (resetConfirmOpen = false)}
			onConfirm={() => {
				crmStore.resetDemoData();
				resetConfirmOpen = false;
			}}
		/>
	</div>
{/if}
