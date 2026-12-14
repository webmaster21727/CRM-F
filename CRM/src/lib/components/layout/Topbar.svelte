<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		BarChart3,
		Bell,
		ChevronDown,
		Globe,
		LogOut,
		Menu,
		Package,
		RotateCcw,
		Search,
		Settings,
		ShoppingCart,
		Truck,
		User,
		X
	} from 'lucide-svelte';
	import { fly } from 'svelte/transition';
	import StatusBadge from '#lib/components/shared/StatusBadge.svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import { formatDateTime, formatINR } from '#lib/utils/formatters';

	interface Props {
		onRequestResetDemo: () => void;
	}

	let { onRequestResetDemo }: Props = $props();

	let searchFocused = $state(false);
	let notifOpen = $state(false);
	let profileOpen = $state(false);

	const quickResults = $derived.by(() => {
		const q = crmStore.globalSearch.trim().toLowerCase();
		if (!q) return [];
		return crmStore.orders
			.filter(
				(o) =>
					o.orderNumber.toLowerCase().includes(q) ||
					o.customerName.toLowerCase().includes(q) ||
					o.mobile.includes(q) ||
					o.city.toLowerCase().includes(q)
			)
			.slice(0, 6);
	});

	function selectSearchOrder(orderId: string) {
		searchFocused = false;
		crmStore.openOrderDrawer(orderId);
	}

	function handleSearchSubmit(e: SubmitEvent) {
		e.preventDefault();
		searchFocused = false;
		goto('/orders');
	}

	function toggleNotif() {
		notifOpen = !notifOpen;
		profileOpen = false;
	}

	function toggleProfile() {
		profileOpen = !profileOpen;
		notifOpen = false;
	}

	function handleNotifClick(notifId: string, orderId?: string, link?: string) {
		crmStore.markNotificationRead(notifId);
		notifOpen = false;
		if (orderId) {
			crmStore.openOrderDrawer(orderId);
		} else if (link) {
			goto(link);
		}
	}

	function toggleLanguage() {
		crmStore.setLanguage(crmStore.lang === 'gu' ? 'en' : 'gu');
	}
</script>

<svelte:window
	onclick={(e) => {
		const target = e.target as HTMLElement | null;
		if (!target?.closest('[data-dropdown-root]')) {
			notifOpen = false;
			profileOpen = false;
			searchFocused = false;
		}
	}}
/>

<header
	class="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E5E9F0] bg-white/95 px-4 backdrop-blur-sm sm:px-6"
>
	<!-- Left: Mobile Hamburger + Global Search -->
	<div class="flex min-w-0 flex-1 items-center gap-3">
		<button
			type="button"
			onclick={() => (crmStore.mobileSidebarOpen = true)}
			class="rounded-xl border border-[#E5E9F0] p-2 text-[#172033] transition-colors hover:bg-[#F5F7FB] lg:hidden"
			aria-label="Open menu"
		>
			<Menu class="h-5 w-5" strokeWidth={1.8} />
		</button>

		<div class="relative w-full max-w-md" data-dropdown-root>
			<form onsubmit={handleSearchSubmit}>
				<Search
					class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#697586]"
					strokeWidth={1.8}
				/>
				<input
					type="search"
					bind:value={crmStore.globalSearch}
					onfocus={() => (searchFocused = true)}
					placeholder={crmStore.t('search_global_placeholder')}
					class="w-full rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] py-2 pr-9 pl-10 text-sm text-[#172033] placeholder-[#697586] transition-all focus:border-[#8B1E62]/50 focus:bg-white focus:ring-2 focus:ring-[#8B1E62]/15 focus:outline-none"
				/>
				{#if crmStore.globalSearch}
					<button
						type="button"
						onclick={() => (crmStore.globalSearch = '')}
						class="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#697586] hover:bg-[#E5E9F0]/60 hover:text-[#172033]"
						aria-label="Clear search"
					>
						<X class="h-3.5 w-3.5" strokeWidth={1.8} />
					</button>
				{/if}
			</form>

			{#if searchFocused && crmStore.globalSearch.trim().length > 0}
				<div
					transition:fly={{ y: -6, duration: 150 }}
					class="absolute top-full right-0 left-0 z-40 mt-2 overflow-hidden rounded-xl border border-[#E5E9F0] bg-white shadow-xl"
				>
					{#if quickResults.length > 0}
						<div class="divide-y divide-[#E5E9F0]">
							{#each quickResults as order (order.id)}
								<button
									type="button"
									onclick={() => selectSearchOrder(order.id)}
									class="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F5F7FB]"
								>
									<div class="min-w-0">
										<div class="flex items-center gap-2">
											<span class="text-xs font-bold text-[#17243A]">{order.orderNumber}</span>
											<span class="truncate text-sm font-medium text-[#172033]">
												{order.customerName}
											</span>
										</div>
										<div class="mt-0.5 text-xs text-[#697586]">
											{order.mobile} • {order.city}
										</div>
									</div>
									<div class="flex shrink-0 flex-col items-end gap-1">
										<span class="text-xs font-semibold text-[#172033]">
											{formatINR(
												order.grandTotal,
												crmStore.settings.currency.indianNumbering,
												crmStore.settings.currency.symbol
											)}
										</span>
										<StatusBadge status={order.status} />
									</div>
								</button>
							{/each}
						</div>
					{:else}
						<div class="px-4 py-5 text-center text-xs text-[#697586]">
							{crmStore.t('no_orders_found')}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>

	<!-- Right: Language Switch, Notifications, Admin Profile -->
	<div class="flex items-center gap-2 sm:gap-3">
		<!-- Quick Language Switcher -->
		<button
			type="button"
			onclick={toggleLanguage}
			class="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E9F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#172033] transition-colors hover:bg-[#F5F7FB]"
			title="Switch Gujarati / English"
		>
			<Globe class="h-3.5 w-3.5 text-[#8B1E62]" strokeWidth={1.9} />
			<span>{crmStore.lang === 'gu' ? 'ગુજરાતી' : 'English'}</span>
		</button>

		<!-- Notifications Dropdown -->
		<div class="relative" data-dropdown-root>
			<button
				type="button"
				onclick={toggleNotif}
				class="relative rounded-xl border border-[#E5E9F0] bg-white p-2 text-[#172033] transition-colors hover:bg-[#F5F7FB]"
				aria-label={crmStore.t('notifications')}
			>
				<Bell class="h-[18px] w-[18px]" strokeWidth={1.8} />
				{#if crmStore.unreadNotificationsCount > 0}
					<span
						class="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D64545] px-1 text-[10px] font-bold text-white"
					>
						{crmStore.unreadNotificationsCount}
					</span>
				{/if}
			</button>

			{#if notifOpen}
				<div
					transition:fly={{ y: -6, duration: 150 }}
					class="absolute top-full right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white shadow-xl sm:w-96"
				>
					<div class="flex items-center justify-between border-b border-[#E5E9F0] px-4 py-3">
						<span class="text-sm font-semibold text-[#172033]">
							{crmStore.t('notifications')}
						</span>
						{#if crmStore.unreadNotificationsCount > 0}
							<button
								type="button"
								onclick={() => crmStore.markAllNotificationsRead()}
								class="text-xs font-medium text-[#8B1E62] hover:underline"
							>
								{crmStore.t('mark_all_read')}
							</button>
						{/if}
					</div>
					<div class="max-h-80 divide-y divide-[#E5E9F0] overflow-y-auto">
						{#if crmStore.notifications.length === 0}
							<div class="px-4 py-8 text-center text-sm text-[#697586]">
								{crmStore.t('no_notifications')}
							</div>
						{:else}
							{#each crmStore.notifications as notif (notif.id)}
								<button
									type="button"
									onclick={() => handleNotifClick(notif.id, notif.orderId, notif.link)}
									class="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F5F7FB] {!notif.read
										? 'bg-[#8B1E62]/[0.03]'
										: ''}"
								>
									<div
										class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg {notif.type ===
										'order'
											? 'bg-[#3975D7]/10 text-[#3975D7]'
											: notif.type === 'stock'
												? 'bg-[#D69A25]/15 text-[#D69A25]'
												: 'bg-[#168A55]/10 text-[#168A55]'}"
									>
										{#if notif.type === 'order'}
											<ShoppingCart class="h-4 w-4" strokeWidth={1.8} />
										{:else if notif.type === 'stock'}
											<Package class="h-4 w-4" strokeWidth={1.8} />
										{:else}
											<Truck class="h-4 w-4" strokeWidth={1.8} />
										{/if}
									</div>
									<div class="min-w-0 flex-1">
										<div class="flex items-center justify-between gap-2">
											<p class="truncate text-xs font-semibold text-[#172033]">
												{crmStore.lang === 'gu' ? notif.titleGu : notif.title}
											</p>
											{#if !notif.read}
												<span class="h-2 w-2 shrink-0 rounded-full bg-[#8B1E62]"></span>
											{/if}
										</div>
										<p class="mt-0.5 text-xs leading-snug text-[#697586]">
											{crmStore.lang === 'gu' ? notif.messageGu : notif.message}
										</p>
										<p class="mt-1 text-[11px] text-[#94A3B8]">
											{formatDateTime(notif.createdAt, crmStore.lang, 'relative')}
										</p>
									</div>
								</button>
							{/each}
						{/if}
					</div>
				</div>
			{/if}
		</div>

		<!-- Admin Profile Dropdown -->
		<div class="relative" data-dropdown-root>
			<button
				type="button"
				onclick={toggleProfile}
				class="flex items-center gap-2.5 rounded-xl border border-[#E5E9F0] bg-white py-1.5 pr-2.5 pl-1.5 transition-colors hover:bg-[#F5F7FB]"
			>
				<div
					class="flex h-8 w-8 items-center justify-center rounded-lg bg-[#17243A] text-white"
				>
					<User class="h-4 w-4" strokeWidth={1.9} />
				</div>
				<div class="hidden text-left sm:block">
					<div class="text-xs font-semibold text-[#172033]">
						{crmStore.settings.admin.role}
					</div>
					<div class="text-[11px] text-[#697586]">{crmStore.settings.admin.name}</div>
				</div>
				<ChevronDown class="h-3.5 w-3.5 text-[#697586]" strokeWidth={1.8} />
			</button>

			{#if profileOpen}
				<div
					transition:fly={{ y: -6, duration: 150 }}
					class="absolute top-full right-0 z-40 mt-2 w-56 overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white py-1.5 shadow-xl"
				>
					<div class="border-b border-[#E5E9F0] px-4 py-2.5">
						<p class="text-xs font-semibold text-[#172033]">
							{crmStore.settings.admin.name}
						</p>
						<p class="truncate text-[11px] text-[#697586]">
							{crmStore.settings.admin.email}
						</p>
					</div>

					<a
						href="/settings"
						onclick={() => (profileOpen = false)}
						class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#172033] transition-colors hover:bg-[#F5F7FB]"
					>
						<Settings class="h-4 w-4 text-[#697586]" strokeWidth={1.8} />
						<span>{crmStore.t('profile_settings')}</span>
					</a>

					<a
						href="/reports"
						onclick={() => (profileOpen = false)}
						class="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-[#172033] transition-colors hover:bg-[#F5F7FB]"
					>
						<BarChart3 class="h-4 w-4 text-[#697586]" strokeWidth={1.8} />
						<span>{crmStore.t('profile_reports')}</span>
					</a>

					<button
						type="button"
						onclick={() => {
							profileOpen = false;
							onRequestResetDemo();
						}}
						class="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-[#172033] transition-colors hover:bg-[#F5F7FB]"
					>
						<RotateCcw class="h-4 w-4 text-[#697586]" strokeWidth={1.8} />
						<span>{crmStore.t('profile_reset_demo')}</span>
					</button>

					<div class="my-1 border-t border-[#E5E9F0]"></div>

					<button
						type="button"
						onclick={() => {
							profileOpen = false;
							crmStore.lockSession();
						}}
						class="flex w-full items-center gap-2.5 px-4 py-2 text-left text-xs font-medium text-[#D64545] transition-colors hover:bg-[#D64545]/8"
					>
						<LogOut class="h-4 w-4" strokeWidth={1.8} />
						<span>{crmStore.t('profile_logout')}</span>
					</button>
				</div>
			{/if}
		</div>
	</div>
</header>
