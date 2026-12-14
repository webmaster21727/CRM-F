<script lang="ts">
	import {
		ArrowDownRight,
		ArrowUpRight,
		Clock,
		Package,
		ShoppingCart,
		Truck,
		Wallet
	} from 'lucide-svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import { formatINR } from '#lib/utils/formatters';

	const stats = $derived.by(() => {
		const totalOrders = crmStore.orders.length;
		const newOrders = crmStore.statusCounts['New Order'];
		const pendingOrders = crmStore.pendingGroupCount;
		const dispatchedOrders = crmStore.statusCounts.Dispatched;
		const totalRevenue = crmStore.totalRevenue;

		return [
			{
				label: crmStore.t('kpi_total_orders'),
				value: totalOrders.toLocaleString('en-IN'),
				trend: '+12.4%',
				positive: true,
				href: '/orders',
				icon: ShoppingCart,
				iconBg: 'bg-[#3975D7]/10',
				iconColor: 'text-[#3975D7]'
			},
			{
				label: crmStore.t('kpi_new_orders'),
				value: newOrders.toLocaleString('en-IN'),
				trend: '+8.2%',
				positive: true,
				href: '/orders/new-orders',
				icon: Clock,
				iconBg: 'bg-[#8B1E62]/10',
				iconColor: 'text-[#8B1E62]'
			},
			{
				label: crmStore.t('kpi_pending_orders'),
				value: pendingOrders.toLocaleString('en-IN'),
				trend: pendingOrders > 5 ? '+4.1%' : '-3.5%',
				positive: pendingOrders <= 5,
				href: '/orders/pending',
				icon: Package,
				iconBg: 'bg-[#D69A25]/15',
				iconColor: 'text-[#D69A25]'
			},
			{
				label: crmStore.t('kpi_dispatched_orders'),
				value: dispatchedOrders.toLocaleString('en-IN'),
				trend: '+14.8%',
				positive: true,
				href: '/orders/dispatched',
				icon: Truck,
				iconBg: 'bg-[#0EA5E9]/10',
				iconColor: 'text-[#0284C7]'
			},
			{
				label: crmStore.t('kpi_total_revenue'),
				value: formatINR(
					totalRevenue,
					crmStore.settings.currency.indianNumbering,
					crmStore.settings.currency.symbol
				),
				trend: '+18.6%',
				positive: true,
				href: '/reports',
				icon: Wallet,
				iconBg: 'bg-[#168A55]/10',
				iconColor: 'text-[#168A55]'
			}
		];
	});
</script>

<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
	{#each stats as card (card.label)}
		{@const Icon = card.icon}
		<a
			href={card.href}
			class="group rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B1E62]/25 hover:shadow-md"
		>
			<div class="flex items-start gap-3.5">
				<div
					class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 {card.iconBg} {card.iconColor}"
				>
					<Icon class="h-5 w-5" strokeWidth={1.9} />
				</div>
				<div class="min-w-0 flex-1">
					<p class="truncate text-xs font-medium text-[#697586]">{card.label}</p>
					<p class="mt-1 truncate text-2xl font-bold tracking-tight text-[#172033]">
						{card.value}
					</p>
				</div>
			</div>

			<div class="mt-3 flex items-center justify-between border-t border-[#E5E9F0]/70 pt-2.5 text-[11px]">
				<span class="text-[#697586]">{crmStore.t('kpi_vs_last_month')}</span>
				<span
					class="inline-flex items-center gap-0.5 font-semibold {card.positive
						? 'text-[#168A55]'
						: 'text-[#D64545]'}"
				>
					{#if card.positive}
						<ArrowUpRight class="h-3.5 w-3.5" strokeWidth={2} />
					{:else}
						<ArrowDownRight class="h-3.5 w-3.5" strokeWidth={2} />
					{/if}
					{card.trend}
				</span>
			</div>
		</a>
	{/each}
</div>
