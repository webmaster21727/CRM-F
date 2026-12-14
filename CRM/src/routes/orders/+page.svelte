<script lang="ts">
	import OrderTable from '#lib/components/orders/OrderTable.svelte';
	import PageHeader from '#lib/components/shared/PageHeader.svelte';
	import { crmStore } from '#lib/stores/crmStore.svelte';
</script>

<PageHeader
	title={crmStore.t('nav_all_orders')}
	description={crmStore.t('page_orders_desc')}
	breadcrumbs={[
		{ label: crmStore.t('brand_name'), href: '/dashboard' },
		{ label: crmStore.t('nav_all_orders') }
	]}
/>

<OrderTable
	title={crmStore.t('nav_all_orders')}
	subtitle={crmStore.t('page_orders_desc')}
	defaultStatusFilter="All"
	lockStatusFilter={false}
	defaultPageSize={10}
	syncGlobalSearch={true}
/>
