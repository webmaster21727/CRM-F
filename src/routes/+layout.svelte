<script lang="ts">
	import './layout.css';
	import { Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-svelte';
	import favicon from '#lib/assets/femora-logo.png';
	import loginBackground from '#lib/assets/femora-login-bg.png';
	import femoraMark from '#lib/assets/femora-mark.png';
	import Sidebar from '#lib/components/layout/Sidebar.svelte';
	import Topbar from '#lib/components/layout/Topbar.svelte';
	import InvoicePrintModal from '#lib/components/orders/InvoicePrintModal.svelte';
	import OrderDetailsDrawer from '#lib/components/orders/OrderDetailsDrawer.svelte';
	import OrderFormModal from '#lib/components/orders/OrderFormModal.svelte';
	import ToastContainer from '#lib/components/shared/ToastContainer.svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';

	let { children } = $props();
	let loginUsername = $state('');
	let loginPassword = $state('');
	let loginError = $state(false);
	let showPassword = $state(false);

	$effect(() => {
		crmStore.init();
	});

	async function handleLogin(event: SubmitEvent) {
		event.preventDefault();
		loginError = !(await crmStore.login(loginUsername, loginPassword));
	}
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>{crmStore.t('brand_name')} — {crmStore.t('brand_subtitle')}</title>
</svelte:head>

{#if !crmStore.hydrated || crmStore.authRestoring}
	<div class="flex min-h-screen items-center justify-center bg-[#F5F7FB]">
		<div class="flex flex-col items-center gap-3">
			<img src={femoraMark} alt="Femora" class="h-16 w-16 object-contain" />
			<p class="text-sm font-medium text-[#697586]">Femora CRM</p>
		</div>
	</div>
{:else if crmStore.isLocked}
	<div
		class="relative flex min-h-screen items-center justify-center overflow-hidden bg-cover bg-center p-4 sm:p-8"
		style={`background-image: linear-gradient(rgba(6, 28, 28, 0.18), rgba(6, 28, 28, 0.28)), url("${loginBackground}")`}
	>
		<div class="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(255,255,255,0.12),transparent_38%)]"></div>
		<form
			onsubmit={handleLogin}
			class="relative w-full max-w-[420px] rounded-[22px] border border-[#DFD49A]/35 bg-[#435B5A]/78 p-7 text-white shadow-[0_24px_70px_rgba(5,25,24,0.38)] backdrop-blur-[16px] sm:p-8"
		>
			<div class="mx-auto flex h-20 w-20 items-center justify-center">
				<img src={femoraMark} alt="Femora" class="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.18)]" />
			</div>
			<h1 class="mt-1 text-center text-[30px] font-bold tracking-tight text-white drop-shadow-[0_2px_5px_rgba(0,0,0,0.35)]">Femora CRM</h1>
			<p class="mt-1.5 text-center text-[13px] leading-relaxed text-white/90">
				{crmStore.t('session_locked_desc')}
			</p>
			<div class="mt-6 space-y-4">
				<label class="block">
					<span class="mb-1.5 block text-xs font-semibold text-white">
						{crmStore.t('login_username')}
					</span>
					<div class="relative">
						<UserRound
							class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/75"
							strokeWidth={1.8}
						/>
						<input
							type="text"
							autocomplete="username"
							bind:value={loginUsername}
							class="w-full rounded-xl border border-white/30 bg-white/10 py-3 pr-4 pl-11 text-sm text-white outline-none transition-all placeholder:text-white/50 focus:border-[#E4C76B]/70 focus:bg-white/12 focus:ring-4 focus:ring-[#E4C76B]/10"
						/>
					</div>
				</label>
				<label class="block">
					<span class="mb-1.5 block text-xs font-semibold text-white">
						{crmStore.t('login_password')}
					</span>
					<div class="relative">
						<LockKeyhole
							class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/75"
							strokeWidth={1.8}
						/>
						<input
							type={showPassword ? 'text' : 'password'}
							autocomplete="current-password"
							bind:value={loginPassword}
							class="w-full rounded-xl border border-white/30 bg-white/10 py-3 pr-11 pl-11 text-sm text-white outline-none transition-all focus:border-[#E4C76B]/70 focus:bg-white/12 focus:ring-4 focus:ring-[#E4C76B]/10"
						/>
						<button
							type="button"
							onclick={() => (showPassword = !showPassword)}
							class="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-white/70 hover:text-white"
							aria-label={showPassword ? 'Hide password' : 'Show password'}
						>
							{#if showPassword}
								<EyeOff class="h-4 w-4" />
							{:else}
								<Eye class="h-4 w-4" />
							{/if}
						</button>
					</div>
				</label>
				{#if loginError}
					<p class="rounded-lg bg-[#D64545]/8 px-3 py-2 text-center text-xs font-medium text-[#B62F49]">
						{crmStore.t('login_error')}
					</p>
				{/if}
				<button
					type="submit"
					class="flex w-full items-center justify-center gap-2 rounded-xl border border-[#EBCB72]/35 bg-[#981C58] px-4 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(152,28,88,0.30)] transition-all hover:bg-[#821748]"
				>
					{crmStore.t('login_submit')}
				</button>
			</div>
		</form>
	</div>
{:else}
	<div class="min-h-screen bg-[#F5F7FB]">
		<Sidebar />

		<div
			class="flex min-h-screen flex-col transition-all duration-200 {crmStore.sidebarCollapsed
				? 'lg:pl-[76px]'
				: 'lg:pl-[250px]'}"
		>
			<Topbar />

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

	</div>
{/if}
