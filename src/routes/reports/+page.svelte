<script lang="ts">
	import {
		Calendar,
		CheckCircle,
		Clock,
		Download,
		Printer,
		ShoppingCart,
		TrendingUp,
		Wallet,
		XCircle
	} from 'lucide-svelte';
	import AnalyticsChart from '#lib/components/charts/AnalyticsChart.svelte';
	import PageHeader from '#lib/components/shared/PageHeader.svelte';
	import { getStatusLabel, STATUS_ORDER } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { DateRangePreset } from '#lib/types/crm';
	import { downloadCsv, formatINR } from '#lib/utils/formatters';

	let datePreset = $state<DateRangePreset>('all');
	let dateFrom = $state('');
	let dateTo = $state('');

	const filteredOrders = $derived.by(() => {
		const now = new Date();
		const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

		return crmStore.orders.filter((o) => {
			const ts = new Date(o.createdAt).getTime();
			if (datePreset === 'today') return ts >= startOfToday;
			if (datePreset === '7d') return ts >= Date.now() - 7 * 86_400_000;
			if (datePreset === '30d') return ts >= Date.now() - 30 * 86_400_000;
			if (datePreset === 'custom') {
				if (dateFrom && ts < new Date(`${dateFrom}T00:00:00`).getTime()) return false;
				if (dateTo && ts > new Date(`${dateTo}T23:59:59`).getTime()) return false;
			}
			return true;
		});
	});

	const metrics = $derived.by(() => {
		const validOrders = filteredOrders.filter(
			(o) => o.status !== 'Cancelled' && o.status !== 'Returned'
		);
		const revenue = validOrders.reduce((s, o) => s + o.grandTotal, 0);
		const delivered = filteredOrders.filter((o) => o.status === 'Delivered').length;
		const cancelled = filteredOrders.filter(
			(o) => o.status === 'Cancelled' || o.status === 'Returned'
		).length;
		const pending = filteredOrders.filter((o) =>
			['New Order', 'Confirmed', 'Processing'].includes(o.status)
		).length;
		const avgValue = validOrders.length > 0 ? Math.round(revenue / validOrders.length) : 0;

		return {
			total: filteredOrders.length,
			revenue,
			delivered,
			cancelled,
			pending,
			avgValue
		};
	});

	const productPerformance = $derived.by(() => {
		const map = new Map<
			string,
			{ id: string; name: string; sku: string; units: number; orders: number; revenue: number }
		>();
		for (const o of filteredOrders) {
			if (o.status === 'Cancelled' || o.status === 'Returned') continue;
			const cur = map.get(o.productId) ?? {
				id: o.productId,
				name: o.productName,
				sku: o.productSku,
				units: 0,
				orders: 0,
				revenue: 0
			};
			cur.units += o.quantity;
			cur.orders += 1;
			cur.revenue += o.grandTotal;
			map.set(o.productId, cur);
		}
		return [...map.values()].sort((a, b) => b.revenue - a.revenue);
	});

	const customerPerformance = $derived.by(() => {
		const map = new Map<
			string,
			{ name: string; mobile: string; city: string; orders: number; revenue: number }
		>();
		for (const o of filteredOrders) {
			if (o.status === 'Cancelled' || o.status === 'Returned') continue;
			const key = o.mobile;
			const cur = map.get(key) ?? {
				name: o.customerName,
				mobile: o.mobile,
				city: o.city,
				orders: 0,
				revenue: 0
			};
			cur.orders += 1;
			cur.revenue += o.grandTotal;
			map.set(key, cur);
		}
		return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10);
	});

	const productChartData = $derived({
		labels: productPerformance.map((p) => p.sku),
		datasets: [
			{
				label: crmStore.t('report_revenue_generated'),
				data: productPerformance.map((p) => p.revenue),
				backgroundColor: ['#8B1E62', '#3975D7', '#168A55', '#D69A25', '#17243A'],
				borderRadius: 8,
				barThickness: 32
			}
		]
	});

	const statusChartData = $derived({
		labels: STATUS_ORDER.map((s) => getStatusLabel(s, crmStore.lang)),
		datasets: [
			{
				data: STATUS_ORDER.map(
					(s) => filteredOrders.filter((o) => o.status === s).length
				),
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
	});

	function money(v: number): string {
		return formatINR(
			v,
			crmStore.settings.currency.indianNumbering,
			crmStore.settings.currency.symbol
		);
	}

	function exportReportCsv() {
		const headers = ['Category', 'Name', 'Identifier', 'Orders', 'Units', 'Revenue'];
		const rows: (string | number)[][] = [
			['Summary', 'Total Orders', datePreset, metrics.total, '', ''],
			['Summary', 'Total Revenue', datePreset, '', '', metrics.revenue],
			['Summary', 'Delivered Orders', datePreset, metrics.delivered, '', ''],
			['Summary', 'Cancelled/Returned', datePreset, metrics.cancelled, '', ''],
			['Summary', 'Pending Orders', datePreset, metrics.pending, '', ''],
			...productPerformance.map((p) => [
				'Product',
				p.name,
				p.sku,
				p.orders,
				p.units,
				p.revenue
			]),
			...customerPerformance.map((c) => [
				'Customer',
				c.name,
				c.mobile,
				c.orders,
				'',
				c.revenue
			])
		];
		downloadCsv(`curvi-more-report-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
		crmStore.addToast(crmStore.t('toast_csv_exported'), 'success');
	}
</script>

<PageHeader
	title={crmStore.t('page_reports_title')}
	description={crmStore.t('page_reports_desc')}
	breadcrumbs={[
		{ label: crmStore.t('brand_name'), href: '/dashboard' },
		{ label: crmStore.t('nav_reports') }
	]}
	showNewOrderButton={false}
>
	{#snippet extraActions()}
		<button
			type="button"
			onclick={exportReportCsv}
			class="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#172033] hover:bg-[#F5F7FB]"
		>
			<Download class="h-4 w-4 text-[#697586]" strokeWidth={1.8} />
			<span>{crmStore.t('btn_export_csv')}</span>
		</button>
		<button
			type="button"
			onclick={() => window.print()}
			class="inline-flex items-center gap-1.5 rounded-xl bg-[#17243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24364D]"
		>
			<Printer class="h-4 w-4" strokeWidth={1.8} />
			<span>{crmStore.t('btn_print')}</span>
		</button>
	{/snippet}
</PageHeader>

<!-- Date Filter Bar -->
<div class="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs">
	<div class="flex items-center gap-2 text-xs font-semibold text-[#697586]">
		<Calendar class="h-4 w-4 text-[#8B1E62]" strokeWidth={1.8} />
		<span>{crmStore.t('filter_date_range')}:</span>
	</div>
	<div class="flex flex-wrap gap-2">
		{#each ['all', 'today', '7d', '30d', 'custom'] as DateRangePreset[] as preset (preset)}
			<button
				type="button"
				onclick={() => (datePreset = preset)}
				class="rounded-full px-3 py-1 text-xs font-semibold transition-colors {datePreset === preset
					? 'bg-[#8B1E62] text-white'
					: 'bg-[#F5F7FB] text-[#697586] hover:text-[#172033]'}"
			>
				{crmStore.t(
					preset === 'all'
						? 'date_all'
						: preset === 'today'
							? 'date_today'
							: preset === '7d'
								? 'date_7d'
								: preset === '30d'
									? 'date_30d'
									: 'date_custom'
				)}
			</button>
		{/each}
	</div>

	{#if datePreset === 'custom'}
		<div class="flex flex-wrap items-center gap-2 sm:ml-auto">
			<input
				type="date"
				bind:value={dateFrom}
				class="rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] px-3 py-1.5 text-xs text-[#172033]"
			/>
			<span class="text-xs text-[#697586]">—</span>
			<input
				type="date"
				bind:value={dateTo}
				class="rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] px-3 py-1.5 text-xs text-[#172033]"
			/>
		</div>
	{/if}
</div>

<!-- 6 Report Metric Cards -->
<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs">
		<div class="flex items-center justify-between text-xs text-[#697586]">
			<span>{crmStore.t('kpi_total_orders')}</span>
			<ShoppingCart class="h-4 w-4 text-[#3975D7]" strokeWidth={1.8} />
		</div>
		<p class="mt-2 text-2xl font-bold text-[#172033]">{metrics.total}</p>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs">
		<div class="flex items-center justify-between text-xs text-[#697586]">
			<span>{crmStore.t('kpi_total_revenue')}</span>
			<Wallet class="h-4 w-4 text-[#168A55]" strokeWidth={1.8} />
		</div>
		<p class="mt-2 text-2xl font-bold text-[#168A55]">{money(metrics.revenue)}</p>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs">
		<div class="flex items-center justify-between text-xs text-[#697586]">
			<span>{crmStore.t('report_delivered_orders')}</span>
			<CheckCircle class="h-4 w-4 text-[#168A55]" strokeWidth={1.8} />
		</div>
		<p class="mt-2 text-2xl font-bold text-[#172033]">{metrics.delivered}</p>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs">
		<div class="flex items-center justify-between text-xs text-[#697586]">
			<span>{crmStore.t('report_pending_orders')}</span>
			<Clock class="h-4 w-4 text-[#D69A25]" strokeWidth={1.8} />
		</div>
		<p class="mt-2 text-2xl font-bold text-[#172033]">{metrics.pending}</p>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs">
		<div class="flex items-center justify-between text-xs text-[#697586]">
			<span>{crmStore.t('report_cancelled_orders')}</span>
			<XCircle class="h-4 w-4 text-[#D64545]" strokeWidth={1.8} />
		</div>
		<p class="mt-2 text-2xl font-bold text-[#D64545]">{metrics.cancelled}</p>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-4 shadow-xs">
		<div class="flex items-center justify-between text-xs text-[#697586]">
			<span>{crmStore.t('report_avg_order_value')}</span>
			<TrendingUp class="h-4 w-4 text-[#8B1E62]" strokeWidth={1.8} />
		</div>
		<p class="mt-2 text-2xl font-bold text-[#172033]">{money(metrics.avgValue)}</p>
	</div>
</div>

<!-- Charts Row -->
<div class="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-5 shadow-xs lg:col-span-7">
		<h2 class="mb-4 text-sm font-bold text-[#172033]">
			{crmStore.t('report_product_performance')}
		</h2>
		<AnalyticsChart
			type="bar"
			data={productChartData}
			heightClass="h-64"
			options={{
				plugins: { legend: { display: false } },
				scales: {
					y: { beginAtZero: true, grid: { color: '#F1F5F9' } },
					x: { grid: { display: false } }
				}
			}}
		/>
	</div>

	<div class="rounded-2xl border border-[#E5E9F0] bg-white p-5 shadow-xs lg:col-span-5">
		<h2 class="mb-4 text-sm font-bold text-[#172033]">
			{crmStore.t('chart_status_distribution')}
		</h2>
		<AnalyticsChart
			type="doughnut"
			data={statusChartData}
			heightClass="h-64"
			options={{
				cutout: '60%',
				plugins: { legend: { position: 'bottom' } }
			}}
		/>
	</div>
</div>

<!-- Performance Tables -->
<div class="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
	<!-- Product Performance Table -->
	<div class="rounded-2xl border border-[#E5E9F0] bg-white shadow-xs">
		<div class="border-b border-[#E5E9F0] px-5 py-4">
			<h3 class="text-sm font-bold text-[#172033]">
				{crmStore.t('report_product_performance')}
			</h3>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full border-collapse text-left text-[13px]">
				<thead>
					<tr class="border-b border-[#E5E9F0] bg-[#F5F7FB]/70 text-xs font-semibold text-[#697586]">
						<th class="px-5 py-3">{crmStore.t('col_product')}</th>
						<th class="px-4 py-3 text-center">{crmStore.t('report_orders_count')}</th>
						<th class="px-4 py-3 text-center">{crmStore.t('report_units_sold')}</th>
						<th class="px-5 py-3 text-right">{crmStore.t('report_revenue_generated')}</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[#E5E9F0]">
					{#each productPerformance as row (row.id)}
						<tr class="hover:bg-[#F5F7FB]/70">
							<td class="px-5 py-3">
								<p class="font-semibold text-[#172033]">{row.name}</p>
								<p class="text-[11px] text-[#697586]">{row.sku}</p>
							</td>
							<td class="px-4 py-3 text-center font-medium">{row.orders}</td>
							<td class="px-4 py-3 text-center font-medium">{row.units}</td>
							<td class="px-5 py-3 text-right font-bold text-[#168A55]">
								{money(row.revenue)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>

	<!-- Customer Performance Table -->
	<div class="rounded-2xl border border-[#E5E9F0] bg-white shadow-xs">
		<div class="border-b border-[#E5E9F0] px-5 py-4">
			<h3 class="text-sm font-bold text-[#172033]">
				{crmStore.t('report_customer_performance')}
			</h3>
		</div>
		<div class="overflow-x-auto">
			<table class="w-full border-collapse text-left text-[13px]">
				<thead>
					<tr class="border-b border-[#E5E9F0] bg-[#F5F7FB]/70 text-xs font-semibold text-[#697586]">
						<th class="px-5 py-3">{crmStore.t('col_customer_name')}</th>
						<th class="px-4 py-3">{crmStore.t('form_city')}</th>
						<th class="px-4 py-3 text-center">{crmStore.t('report_orders_count')}</th>
						<th class="px-5 py-3 text-right">{crmStore.t('report_revenue_generated')}</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-[#E5E9F0]">
					{#each customerPerformance as row (row.mobile)}
						<tr class="hover:bg-[#F5F7FB]/70">
							<td class="px-5 py-3">
								<p class="font-semibold text-[#172033]">{row.name}</p>
								<p class="text-[11px] text-[#697586]">{row.mobile}</p>
							</td>
							<td class="px-4 py-3 text-xs text-[#697586]">{row.city}</td>
							<td class="px-4 py-3 text-center font-medium">{row.orders}</td>
							<td class="px-5 py-3 text-right font-bold text-[#172033]">
								{money(row.revenue)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</div>
