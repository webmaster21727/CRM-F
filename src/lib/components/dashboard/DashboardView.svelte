<script lang="ts">
	import { ArrowRight } from 'lucide-svelte';
	import { slide } from 'svelte/transition';
	import AnalyticsChart from '#lib/components/charts/AnalyticsChart.svelte';
	import KpiCards from '#lib/components/dashboard/KpiCards.svelte';
	import OrderTable from '#lib/components/orders/OrderTable.svelte';
	import PageHeader from '#lib/components/shared/PageHeader.svelte';
	import { getStatusLabel, STATUS_ORDER } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { OrderStatus } from '#lib/types/crm';

	let showQuickFilters = $state(false);
	let quickStatus = $state<OrderStatus | 'All'>('All');

	// Weekly Orders Chart (last 7 days calculated from actual orders)
	const weeklyOrdersData = $derived.by(() => {
		const labels: string[] = [];
		const counts: number[] = [];
		const locale = crmStore.lang === 'gu' ? 'gu-IN' : 'en-IN';

		for (let i = 6; i >= 0; i--) {
			const d = new Date();
			d.setDate(d.getDate() - i);
			const key = d.toISOString().slice(0, 10);
			labels.push(new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d));
			const count = crmStore.orders.filter((o) => o.createdAt.slice(0, 10) === key).length;
			counts.push(count);
		}

		return {
			labels,
			datasets: [
				{
					label: crmStore.t('kpi_total_orders'),
					data: counts,
					backgroundColor: 'rgba(139, 30, 98, 0.85)',
					borderRadius: 8,
					barThickness: 22
				}
			]
		};
	});

	// Monthly Revenue Chart (last 6 months calculated from actual non-cancelled/returned orders)
	const monthlyRevenueData = $derived.by(() => {
		const labels: string[] = [];
		const totals: number[] = [];
		const locale = crmStore.lang === 'gu' ? 'gu-IN' : 'en-IN';

		for (let i = 5; i >= 0; i--) {
			const d = new Date();
			d.setMonth(d.getMonth() - i);
			const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
			labels.push(new Intl.DateTimeFormat(locale, { month: 'short' }).format(d));
			const rev = crmStore.orders
				.filter(
					(o) =>
						o.createdAt.slice(0, 7) === yearMonth &&
						o.status !== 'Cancelled' &&
						o.status !== 'Returned'
				)
				.reduce((sum, o) => sum + o.grandTotal, 0);
			totals.push(rev);
		}

		return {
			labels,
			datasets: [
				{
					label: crmStore.t('kpi_total_revenue'),
					data: totals,
					borderColor: '#3975D7',
					backgroundColor: 'rgba(57, 117, 215, 0.12)',
					fill: true,
					tension: 0.35,
					pointBackgroundColor: '#3975D7',
					pointRadius: 4
				}
			]
		};
	});

	// Order Status Distribution Doughnut
	const statusDistributionData = $derived.by(() => {
		const labels = STATUS_ORDER.map((s) => getStatusLabel(s, crmStore.lang));
		const values = STATUS_ORDER.map((s) => crmStore.statusCounts[s]);

		return {
			labels,
			datasets: [
				{
					data: values,
					backgroundColor: [
						'#3975D7',
						'#8B1E62',
						'#D69A25',
						'#0EA5E9',
						'#168A55',
						'#D64545',
						'#697586'
					],
					borderWidth: 2,
					borderColor: '#FFFFFF'
				}
			]
		};
	});
</script>

<PageHeader
	title={crmStore.t('page_dashboard_title')}
	description={crmStore.t('page_dashboard_desc')}
	breadcrumbs={[
		{ label: crmStore.t('brand_name') },
		{ label: crmStore.t('nav_dashboard') }
	]}
	showQuickFilters={true}
	quickFiltersActive={showQuickFilters}
	onToggleQuickFilters={() => (showQuickFilters = !showQuickFilters)}
/>

{#if showQuickFilters}
	<div
		transition:slide={{ duration: 180 }}
		class="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E9F0] bg-white p-3.5 shadow-xs"
	>
		<span class="mr-1 text-xs font-semibold text-[#697586]">{crmStore.t('filter_status')}:</span>
		<button
			type="button"
			onclick={() => (quickStatus = 'All')}
			class="rounded-full px-3 py-1 text-xs font-semibold transition-colors {quickStatus === 'All'
				? 'bg-[#17243A] text-white'
				: 'bg-[#F5F7FB] text-[#172033] hover:bg-[#E5E9F0]'}"
		>
			{crmStore.t('all_statuses')} ({crmStore.orders.length})
		</button>
		{#each STATUS_ORDER as st (st)}
			<button
				type="button"
				onclick={() => (quickStatus = st)}
				class="rounded-full px-3 py-1 text-xs font-semibold transition-colors {quickStatus === st
					? 'bg-[#8B1E62] text-white'
					: 'bg-[#F5F7FB] text-[#172033] hover:bg-[#E5E9F0]'}"
			>
				{getStatusLabel(st, crmStore.lang)} ({crmStore.statusCounts[st]})
			</button>
		{/each}
	</div>
{/if}

<!-- 5 KPI Cards -->
<KpiCards />

<!-- Interactive Analytics Charts -->
<div class="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-5 shadow-xs lg:col-span-4">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="text-sm font-bold text-[#172033]">{crmStore.t('chart_weekly_orders')}</h2>
		</div>
		<AnalyticsChart
			type="bar"
			data={weeklyOrdersData}
			heightClass="h-56"
			options={{
				plugins: { legend: { display: false } },
				scales: {
					y: { beginAtZero: true, ticks: { stepSize: 1, color: '#697586' }, grid: { color: '#F1F5F9' } },
					x: { ticks: { color: '#697586' }, grid: { display: false } }
				}
			}}
		/>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-5 shadow-xs lg:col-span-5">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="text-sm font-bold text-[#172033]">{crmStore.t('chart_monthly_revenue')}</h2>
			<a
				href="/reports"
				class="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E62] hover:underline"
			>
				<span>{crmStore.t('profile_reports')}</span>
				<ArrowRight class="h-3.5 w-3.5" strokeWidth={1.8} />
			</a>
		</div>
		<AnalyticsChart
			type="line"
			data={monthlyRevenueData}
			heightClass="h-56"
			options={{
				plugins: { legend: { display: false } },
				scales: {
					y: { beginAtZero: true, ticks: { color: '#697586' }, grid: { color: '#F1F5F9' } },
					x: { ticks: { color: '#697586' }, grid: { display: false } }
				}
			}}
		/>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-5 shadow-xs lg:col-span-3">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="text-sm font-bold text-[#172033]">{crmStore.t('chart_status_distribution')}</h2>
		</div>
		<AnalyticsChart
			type="doughnut"
			data={statusDistributionData}
			heightClass="h-56"
			options={{
				cutout: '64%',
				plugins: {
					legend: { position: 'bottom' }
				}
			}}
		/>
	</div>
</div>

<!-- Recent Orders / Order Lead Management Table -->
<div class="mt-6">
	<OrderTable
		title={crmStore.t('recent_orders_title')}
		subtitle={crmStore.t('recent_orders_subtitle')}
		defaultStatusFilter={quickStatus}
		defaultPageSize={5}
		syncGlobalSearch={true}
	/>
</div>
