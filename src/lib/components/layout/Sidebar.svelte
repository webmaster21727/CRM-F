<script lang="ts">
	import { page } from '$app/state';
	import {
		ChartNoAxesCombined,
		CheckCircle,
		ChevronLeft,
		ChevronRight,
		ClipboardList,
		Clock,
		LayoutDashboard,
		Package,
		PackageCheck,
		RefreshCw,
		Settings,
		ShoppingCart,
		Truck,
		Users,
		X,
		XCircle
	} from 'lucide-svelte';
	import type { TranslationKey } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import femoraMark from '#lib/assets/femora-mark.png';

	interface NavItem {
		key: TranslationKey;
		href: string;
		icon: typeof LayoutDashboard;
		matchPaths?: string[];
		count?: () => number;
		pill?: () => string | null;
	}

	const navGroups: { items: NavItem[] }[] = [
		{
			items: [
				{
					key: 'nav_dashboard',
					href: '/dashboard',
					icon: LayoutDashboard,
					matchPaths: ['/', '/dashboard']
				}
			]
		},
		{
			items: [
				{
					key: 'nav_new_orders',
					href: '/orders/new-orders',
					icon: ShoppingCart,
					count: () => crmStore.statusCounts['New Order'],
					pill: () =>
						crmStore.statusCounts['New Order'] > 0 ? crmStore.t('nav_badge_new') : null
				},
				{
					key: 'nav_all_orders',
					href: '/orders',
					icon: ClipboardList,
					count: () => crmStore.orders.length
				},
				{
					key: 'nav_pending_orders',
					href: '/orders/pending',
					icon: Clock,
					count: () => crmStore.pendingGroupCount
				},
				{
					key: 'nav_confirmed_orders',
					href: '/orders/confirmed',
					icon: CheckCircle,
					count: () => crmStore.statusCounts.Confirmed
				},
				{
					key: 'nav_processing_orders',
					href: '/orders/processing',
					icon: RefreshCw,
					count: () => crmStore.statusCounts.Processing
				},
				{
					key: 'nav_dispatched_orders',
					href: '/orders/dispatched',
					icon: Truck,
					count: () => crmStore.statusCounts.Dispatched
				},
				{
					key: 'nav_delivered_orders',
					href: '/orders/delivered',
					icon: PackageCheck,
					count: () => crmStore.statusCounts.Delivered
				},
				{
					key: 'nav_cancelled_orders',
					href: '/orders/cancelled',
					icon: XCircle,
					count: () => crmStore.statusCounts.Cancelled + crmStore.statusCounts.Returned
				}
			]
		},
		{
			items: [
				{
					key: 'nav_customers',
					href: '/customers',
					icon: Users,
					count: () => crmStore.customers.length
				},
				{
					key: 'nav_products',
					href: '/products',
					icon: Package,
					count: () => crmStore.products.length
				},
				{
					key: 'nav_reports',
					href: '/reports',
					icon: ChartNoAxesCombined
				},
				{
					key: 'nav_settings',
					href: '/settings',
					icon: Settings
				}
			]
		}
	];

	function isActive(item: NavItem): boolean {
		const path = page.url.pathname;
		if (item.matchPaths) {
			return item.matchPaths.includes(path);
		}
		return path === item.href;
	}

	function closeMobile() {
		crmStore.mobileSidebarOpen = false;
	}
</script>

<!-- Mobile Backdrop -->
{#if crmStore.mobileSidebarOpen}
	<button
		type="button"
		onclick={closeMobile}
		class="no-print fixed inset-0 z-40 bg-[#17243A]/55 backdrop-blur-[1px] lg:hidden"
		aria-label="Close navigation"
	></button>
{/if}

<aside
	class="no-print fixed top-0 left-0 z-50 flex h-screen flex-col border-r border-white/8 bg-[#17243A] text-white transition-all duration-200 {crmStore.sidebarCollapsed
		? 'lg:w-[76px]'
		: 'lg:w-[250px]'} {crmStore.mobileSidebarOpen
		? 'w-[250px] translate-x-0'
		: 'w-[250px] -translate-x-full lg:translate-x-0'}"
	aria-label="Sidebar Navigation"
>
	<!-- Brand Header -->
	<div class="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-4">
		<a
			href="/dashboard"
			onclick={closeMobile}
			class="flex min-w-0 items-center {crmStore.sidebarCollapsed
				? 'justify-center'
				: 'gap-2.5'}"
		>
			{#if !crmStore.sidebarCollapsed || crmStore.mobileSidebarOpen}
				<div class="flex h-12 items-center gap-2.5">
					<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
						<img src={femoraMark} alt="Femora" class="h-9 w-9 object-contain" />
					</div>
					<div class="min-w-0 leading-none">
						<div class="text-[19px] font-extrabold tracking-tight text-white">Femora</div>
						<div class="mt-1 text-[9px] font-medium tracking-wide text-slate-400 uppercase">CRM</div>
					</div>
				</div>
			{:else}
				<div class="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
					<img src={femoraMark} alt="Femora" class="h-9 w-9 object-contain" />
				</div>
			{/if}
		</a>

		<button
			type="button"
			onclick={closeMobile}
			class="rounded-lg p-1.5 text-slate-300 hover:bg-[#24364D] hover:text-white lg:hidden"
			aria-label={crmStore.t('btn_close')}
		>
			<X class="h-4 w-4" strokeWidth={1.8} />
		</button>
	</div>

	<!-- Navigation List -->
	<nav class="flex-1 space-y-4 overflow-y-auto px-3 py-4">
		{#each navGroups as group, groupIdx (groupIdx)}
			<div class="space-y-1 {groupIdx > 0 ? 'border-t border-white/10 pt-3' : ''}">
				{#each group.items as item (item.href)}
					{@const active = isActive(item)}
					{@const Icon = item.icon}
					{@const pillText = item.pill?.()}
					{@const countVal = item.count?.()}
					<a
						href={item.href}
						onclick={closeMobile}
						title={crmStore.sidebarCollapsed ? crmStore.t(item.key) : undefined}
						class="group relative flex items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-all duration-150 {active
							? 'bg-[#24364D] text-white shadow-sm'
							: 'text-slate-300 hover:bg-[#24364D]/60 hover:text-white'}"
					>
						{#if active}
							<span
								class="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#8B1E62]"
							></span>
						{/if}

						<div class="flex min-w-0 items-center gap-3">
							<Icon
								class="h-[18px] w-[18px] shrink-0 transition-colors {active
									? 'text-white'
									: 'text-slate-400 group-hover:text-white'}"
								strokeWidth={1.8}
							/>
							{#if !crmStore.sidebarCollapsed || crmStore.mobileSidebarOpen}
								<span class="truncate">{crmStore.t(item.key)}</span>
							{/if}
						</div>

						{#if !crmStore.sidebarCollapsed || crmStore.mobileSidebarOpen}
							{#if pillText}
								<span
									class="ml-2 shrink-0 rounded-full bg-[#8B1E62] px-2 py-0.5 text-[10px] font-semibold text-white"
								>
									{pillText}
								</span>
							{:else if countVal !== undefined}
								<span
									class="ml-2 shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-medium {active
										? 'bg-white/12 text-white'
										: 'text-slate-400'}"
								>
									{countVal}
								</span>
							{/if}
						{/if}
					</a>
				{/each}
			</div>
		{/each}
	</nav>

	<!-- Collapse Footer (Desktop) -->
	<div class="hidden shrink-0 border-t border-white/10 p-3 lg:block">
		<button
			type="button"
			onclick={() => crmStore.toggleSidebarCollapsed()}
			class="flex w-full items-center justify-center gap-2 rounded-xl bg-[#24364D]/70 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-[#24364D] hover:text-white"
			aria-label={crmStore.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
		>
			{#if crmStore.sidebarCollapsed}
				<ChevronRight class="h-4 w-4" strokeWidth={1.8} />
			{:else}
				<ChevronLeft class="h-4 w-4" strokeWidth={1.8} />
				<span>{crmStore.lang === 'gu' ? 'સાઇડબાર સંકોચો' : 'Collapse Sidebar'}</span>
			{/if}
		</button>
	</div>
</aside>
