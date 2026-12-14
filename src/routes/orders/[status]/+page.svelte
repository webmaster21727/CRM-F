<script lang="ts">
	import { page } from '$app/state';
	import OrderTable from '#lib/components/orders/OrderTable.svelte';
	import PageHeader from '#lib/components/shared/PageHeader.svelte';
	import type { TranslationKey } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { OrderStatus } from '#lib/types/crm';

	interface StatusRouteConfig {
		titleKey: TranslationKey;
		filter: OrderStatus | 'All' | 'PendingGroup' | 'CancelledGroup';
	}

	const routeMap: Record<string, StatusRouteConfig> = {
		'new-orders': { titleKey: 'nav_new_orders', filter: 'New Order' },
		pending: { titleKey: 'nav_pending_orders', filter: 'PendingGroup' },
		confirmed: { titleKey: 'nav_confirmed_orders', filter: 'Confirmed' },
		processing: { titleKey: 'nav_processing_orders', filter: 'Processing' },
		dispatched: { titleKey: 'nav_dispatched_orders', filter: 'Dispatched' },
		delivered: { titleKey: 'nav_delivered_orders', filter: 'Delivered' },
		cancelled: { titleKey: 'nav_cancelled_orders', filter: 'CancelledGroup' }
	};

	const slug = $derived(page.params.status ?? 'all');
	const config = $derived<StatusRouteConfig>(
		routeMap[slug] ?? { titleKey: 'nav_all_orders', filter: 'All' }
	);
</script>

<PageHeader
	title={crmStore.t(config.titleKey)}
	description={crmStore.t('page_orders_desc')}
	breadcrumbs={[
		{ label: crmStore.t('brand_name'), href: '/dashboard' },
		{ label: crmStore.t('nav_all_orders'), href: '/orders' },
		{ label: crmStore.t(config.titleKey) }
	]}
/>

<OrderTable
	title={crmStore.t(config.titleKey)}
	subtitle={crmStore.t('page_orders_desc')}
	defaultStatusFilter={config.filter}
	lockStatusFilter={config.filter !== 'All'}
	defaultPageSize={10}
	syncGlobalSearch={true}
/>
