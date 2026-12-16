<script lang="ts">
	import {
		Bell,
		Building2,
		ClipboardList,
		Globe,
		MessageCircle,
		Save,
		User,
		Users,
		Wallet
	} from 'lucide-svelte';
	import PageHeader from '#lib/components/shared/PageHeader.svelte';
	import type { TranslationKey } from '#lib/i18n/translations';
	import { crmStore } from '#lib/stores/crmStore.svelte';
	import type { Language, PaymentMethod } from '#lib/types/crm';
	import { settingsFormSchema } from '#lib/utils/validators';

	type SettingsTab =
		| 'general'
		| 'company'
		| 'admin'
		| 'team'
		| 'notifications'
		| 'orders'
		| 'currency'
		| 'whatsapp';

	let activeTab = $state<SettingsTab>('general');
	let errors = $state<Record<string, string>>({});

	// Form state synced from crmStore.settings
	let language = $state<Language>('gu');
	let dateFormat = $state<'dd/mm/yyyy' | 'relative'>('relative');

	let companyName = $state('');
	let companyTagline = $state('');
	let companyPhone = $state('');
	let companyEmail = $state('');
	let companyGstin = $state('');
	let companyAddress = $state('');
	let companyCity = $state('');
	let companyState = $state('');
	let companyPincode = $state('');

	let adminName = $state('');
	let adminRole = $state('');
	let adminEmail = $state('');
	let adminPhone = $state('');
	let authUsername = $state('');
	let authPassword = $state('');

	let teamName = $state('');
	let teamUsername = $state('');
	let teamPassword = $state('');
	let teamRole = $state<'Admin' | 'Manager' | 'Staff'>('Staff');
	let editingTeamId = $state<string | null>(null);

	let newOrderAlert = $state(true);
	let lowStockAlert = $state(true);
	let dispatchAlert = $state(true);

	let defaultDeliveryCharges = $state(0);
	let freeDeliveryAbove = $state(999);
	let orderPrefix = $state('ORD');
	let lowStockThreshold = $state(12);
	let defaultPaymentMethod = $state<PaymentMethod>('COD');

	let indianNumbering = $state(true);
	let currencySymbol = $state('₹');

	let whatsappCountryCode = $state('91');
	let whatsappTemplate = $state('');

	function syncFromStore() {
		const s = crmStore.settings;
		language = s.general.language;
		dateFormat = s.general.dateFormat;

		companyName = s.company.name;
		companyTagline = s.company.tagline;
		companyPhone = s.company.phone;
		companyEmail = s.company.email;
		companyGstin = s.company.gstin;
		companyAddress = s.company.address;
		companyCity = s.company.city;
		companyState = s.company.state;
		companyPincode = s.company.pincode;

		adminName = s.admin.name;
		adminRole = s.admin.role;
		adminEmail = s.admin.email;
		adminPhone = s.admin.phone;
		authUsername = s.auth.username;
		authPassword = s.auth.password;

		newOrderAlert = s.notifications.newOrderAlert;
		lowStockAlert = s.notifications.lowStockAlert;
		dispatchAlert = s.notifications.dispatchAlert;

		defaultDeliveryCharges = s.order.defaultDeliveryCharges;
		freeDeliveryAbove = s.order.freeDeliveryAbove;
		orderPrefix = s.order.orderPrefix;
		lowStockThreshold = s.order.lowStockThreshold;
		defaultPaymentMethod = s.order.defaultPaymentMethod;

		indianNumbering = s.currency.indianNumbering;
		currencySymbol = s.currency.symbol;

		whatsappCountryCode = s.whatsapp.countryCode;
		whatsappTemplate = s.whatsapp.messageTemplate;
	}

	$effect(() => {
		if (crmStore.hydrated || !crmStore.hydrated) {
			syncFromStore();
		}
	});

	const tabs: { id: SettingsTab; key: TranslationKey; icon: typeof Globe }[] = [
		{ id: 'general', key: 'settings_tab_general', icon: Globe },
		{ id: 'company', key: 'settings_tab_company', icon: Building2 },
		{ id: 'admin', key: 'settings_tab_admin', icon: User },
		{ id: 'team', key: 'settings_tab_team', icon: Users },
		{ id: 'notifications', key: 'settings_tab_notifications', icon: Bell },
		{ id: 'orders', key: 'settings_tab_orders', icon: ClipboardList },
		{ id: 'currency', key: 'settings_tab_currency', icon: Wallet },
		{ id: 'whatsapp', key: 'settings_tab_whatsapp', icon: MessageCircle }
	];

	const visibleTabs = $derived(
		tabs.filter(
			(tab) =>
				tab.id !== 'team' ||
				crmStore.currentUser?.role !== 'Staff'
		)
	);

	function handleSave(e: SubmitEvent) {
		e.preventDefault();
		const parsed = settingsFormSchema.safeParse({
			companyName,
			companyTagline,
			companyPhone,
			companyEmail,
			companyGstin,
			companyAddress,
			companyCity,
			companyState,
			companyPincode,
			adminName,
			adminRole,
			adminEmail,
			adminPhone,
			defaultDeliveryCharges,
			freeDeliveryAbove,
			orderPrefix,
			lowStockThreshold,
			whatsappCountryCode,
			whatsappTemplate
		});

		if (!parsed.success) {
			const fieldErrors: Record<string, string> = {};
			for (const issue of parsed.error.issues) {
				const k = String(issue.path[0] ?? 'form');
				if (!fieldErrors[k]) {
					fieldErrors[k] = crmStore.t(issue.message as TranslationKey);
				}
			}
			errors = fieldErrors;
			crmStore.addToast(crmStore.t('val_required'), 'error');
			return;
		}

		errors = {};
		crmStore.updateSettings({
			general: {
				language,
				dateFormat,
				sidebarCollapsed: crmStore.settings.general.sidebarCollapsed
			},
			auth: {
				username: authUsername.trim() || 'admin',
				password: authPassword || 'admin123'
			},
			company: {
				name: parsed.data.companyName,
				tagline: parsed.data.companyTagline,
				phone: parsed.data.companyPhone,
				email: parsed.data.companyEmail,
				gstin: parsed.data.companyGstin,
				address: parsed.data.companyAddress,
				city: parsed.data.companyCity,
				state: parsed.data.companyState,
				pincode: parsed.data.companyPincode
			},
			admin: {
				name: parsed.data.adminName,
				role: parsed.data.adminRole,
				email: parsed.data.adminEmail,
				phone: parsed.data.adminPhone
			},
			notifications: {
				newOrderAlert,
				lowStockAlert,
				dispatchAlert
			},
			order: {
				defaultDeliveryCharges: parsed.data.defaultDeliveryCharges,
				freeDeliveryAbove: parsed.data.freeDeliveryAbove,
				orderPrefix: parsed.data.orderPrefix.toUpperCase(),
				lowStockThreshold: parsed.data.lowStockThreshold,
				defaultPaymentMethod
			},
			currency: {
				code: 'INR',
				symbol: currencySymbol.trim() || '₹',
				indianNumbering
			},
			whatsapp: {
				countryCode: parsed.data.whatsappCountryCode.replace(/\D/g, '') || '91',
				messageTemplate: parsed.data.whatsappTemplate
			}
		});
	}
</script>

<PageHeader
	title={crmStore.t('page_settings_title')}
	description={crmStore.t('page_settings_desc')}
	breadcrumbs={[
		{ label: crmStore.t('brand_name'), href: '/dashboard' },
		{ label: crmStore.t('nav_settings') }
	]}
	showNewOrderButton={false}
/>

<div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
	<!-- Settings Tabs Nav -->
	<div class="lg:col-span-3">
		<div class="rounded-2xl border border-[#E5E9F0] bg-white p-2 shadow-xs">
			{#each visibleTabs as tab (tab.id)}
				{@const Icon = tab.icon}
				<button
					type="button"
					onclick={() => (activeTab = tab.id)}
					class="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors {activeTab ===
					tab.id
						? 'bg-[#17243A] text-white'
						: 'text-[#697586] hover:bg-[#F5F7FB] hover:text-[#172033]'}"
				>
					<Icon class="h-4 w-4 shrink-0" strokeWidth={1.8} />
					<span>{crmStore.t(tab.key)}</span>
				</button>
			{/each}
		</div>
	</div>

	<!-- Settings Form Panel -->
	<form
		onsubmit={handleSave}
		class="rounded-2xl border border-[#E5E9F0] bg-white p-6 shadow-xs lg:col-span-9"
	>
		{#if activeTab === 'general'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_general')}</h2>
			<div class="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
				<div>
					<label for="set-lang" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_language')}
					</label>
					<select
						id="set-lang"
						bind:value={language}
						onchange={() => crmStore.setLanguage(language)}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
					>
						<option value="gu">{crmStore.t('language_gu')} (Default)</option>
						<option value="en">{crmStore.t('language_en')}</option>
					</select>
				</div>

				<div>
					<label for="set-datefmt" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_date_format')}
					</label>
					<select
						id="set-datefmt"
						bind:value={dateFormat}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#172033] focus:border-[#8B1E62] focus:outline-none"
					>
						<option value="relative">{crmStore.t('settings_date_relative')}</option>
						<option value="dd/mm/yyyy">{crmStore.t('settings_date_standard')}</option>
					</select>
				</div>
			</div>

		{:else if activeTab === 'company'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_company')}</h2>
			<div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="comp-name" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_company_name')}
					</label>
					<input
						id="comp-name"
						type="text"
						bind:value={companyName}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
					{#if errors.companyName}<p class="mt-1 text-xs text-[#D64545]">{errors.companyName}</p>{/if}
				</div>
				<div>
					<label for="comp-tag" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_company_tagline')}
					</label>
					<input
						id="comp-tag"
						type="text"
						bind:value={companyTagline}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="comp-phone" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_company_phone')}
					</label>
					<input
						id="comp-phone"
						type="text"
						bind:value={companyPhone}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="comp-email" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_company_email')}
					</label>
					<input
						id="comp-email"
						type="email"
						bind:value={companyEmail}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="comp-gst" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_company_gstin')}
					</label>
					<input
						id="comp-gst"
						type="text"
						bind:value={companyGstin}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="comp-pin" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('form_pincode')}
					</label>
					<input
						id="comp-pin"
						type="text"
						bind:value={companyPincode}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div class="sm:col-span-2">
					<label for="comp-addr" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('form_address')}
					</label>
					<input
						id="comp-addr"
						type="text"
						bind:value={companyAddress}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="comp-city" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('form_city')}
					</label>
					<input
						id="comp-city"
						type="text"
						bind:value={companyCity}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="comp-state" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('form_state')}
					</label>
					<input
						id="comp-state"
						type="text"
						bind:value={companyState}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
			</div>
		{:else if activeTab === 'admin'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_admin')}</h2>
			<div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="adm-name" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_admin_name')}
					</label>
					<input
						id="adm-name"
						type="text"
						bind:value={adminName}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="adm-role" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_admin_role')}
					</label>
					<input
						id="adm-role"
						type="text"
						bind:value={adminRole}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="adm-email" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_company_email')}
					</label>
					<input
						id="adm-email"
						type="email"
						bind:value={adminEmail}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="adm-phone" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_company_phone')}
					</label>
					<input
						id="adm-phone"
						type="text"
						bind:value={adminPhone}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
			</div>
			<div class="mt-5 grid grid-cols-1 gap-4 border-t border-[#E5E9F0] pt-5 sm:grid-cols-2">
				<div>
					<label for="auth-user" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('auth_username')}
					</label>
					<input
						id="auth-user"
						type="text"
						autocomplete="username"
						bind:value={authUsername}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="auth-pass" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('auth_password')}
					</label>
					<input
						id="auth-pass"
						type="password"
						autocomplete="new-password"
						bind:value={authPassword}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
			</div>
		{:else if activeTab === 'team'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_team')}</h2>
			<div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
				<input
					aria-label={crmStore.t('team_name')}
					placeholder={crmStore.t('team_name')}
					bind:value={teamName}
					class="rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
				/>
				<input
					aria-label={crmStore.t('team_username')}
					placeholder={crmStore.t('team_username')}
					bind:value={teamUsername}
					class="rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
				/>
				<input
					aria-label={crmStore.t('team_password')}
					placeholder={crmStore.t('team_password')}
					type="password"
					bind:value={teamPassword}
					class="rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
				/>
				<select
					aria-label={crmStore.t('team_role')}
					bind:value={teamRole}
					class="rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
				>
					<option value="Staff">Staff</option>
					<option value="Manager">Manager</option>
					<option value="Admin">Admin</option>
				</select>
			</div>
			<button
				type="button"
				onclick={async () => {
					const input = {
						name: teamName,
						username: teamUsername,
						password: teamPassword,
						role: teamRole
					};
					try {
						const saved = editingTeamId
							? await crmStore.updateTeamMember(editingTeamId, input)
							: await crmStore.addTeamMember(input);
						if (saved) {
							teamName = '';
							teamUsername = '';
							teamPassword = '';
							teamRole = 'Staff';
							editingTeamId = null;
						} else {
							crmStore.addToast(crmStore.t('team_invalid'), 'error');
						}
					} catch (error) {
						console.error('Could not save team member:', error);
						crmStore.addToast(
							'Team member was not saved',
							'error',
							error instanceof Error ? error.message : 'Please try again'
						);
					}
				}}
				class="mt-3 rounded-xl bg-[#8B1E62] px-4 py-2.5 text-xs font-semibold text-white"
			>
				{editingTeamId ? crmStore.t('team_update') : crmStore.t('team_add')}
			</button>
			{#if editingTeamId}
				<button
					type="button"
					onclick={() => {
						editingTeamId = null;
						teamName = '';
						teamUsername = '';
						teamPassword = '';
						teamRole = 'Staff';
					}}
					class="ml-2 mt-3 rounded-xl border border-[#E5E9F0] px-4 py-2.5 text-xs font-semibold text-[#697586]"
				>
					{crmStore.t('btn_cancel')}
				</button>
			{/if}

			<div class="mt-5 divide-y divide-[#E5E9F0] overflow-hidden rounded-xl border border-[#E5E9F0]">
				{#if crmStore.team.length === 0}
					<p class="px-4 py-8 text-center text-sm text-[#697586]">{crmStore.t('team_empty')}</p>
				{:else}
					{#each crmStore.team as member (member.id)}
						<div class="flex items-center justify-between gap-3 px-4 py-3">
							<div>
								<p class="text-sm font-semibold text-[#172033]">{member.name}</p>
								<p class="text-xs text-[#697586]">{member.username} • {member.role}</p>
							</div>
							<div class="flex items-center gap-2">
								<button
									type="button"
									onclick={() => {
										editingTeamId = member.id;
										teamName = member.name;
										teamUsername = member.username;
										teamPassword = member.password;
										teamRole = member.role;
										window.scrollTo({ top: 0, behavior: 'smooth' });
									}}
									class="rounded-lg border border-[#E5E9F0] px-2.5 py-1.5 text-xs text-[#3975D7]"
								>
									{crmStore.t('team_edit')}
								</button>
								<button
									type="button"
									onclick={async () => {
										try {
											await crmStore.toggleTeamMember(member.id);
										} catch (error) {
											console.error('Could not update team member:', error);
											crmStore.addToast(
												'Team member was not updated',
												'error',
												error instanceof Error ? error.message : 'Please try again'
											);
										}
									}}
									class="rounded-lg border border-[#E5E9F0] px-2.5 py-1.5 text-xs {member.active ? 'text-[#168A55]' : 'text-[#697586]'}"
								>
									{member.active ? 'Active' : 'Inactive'}
								</button>
								<button
									type="button"
									onclick={async () => {
										try {
											await crmStore.deleteTeamMember(member.id);
										} catch (error) {
											console.error('Could not delete team member:', error);
											crmStore.addToast(
												'Team member was not deleted',
												'error',
												error instanceof Error ? error.message : 'Please try again'
											);
										}
									}}
									class="rounded-lg border border-[#D64545]/20 px-2.5 py-1.5 text-xs text-[#D64545]"
								>
									Delete
								</button>
							</div>
						</div>
					{/each}
				{/if}
			</div>
		{:else if activeTab === 'notifications'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_notifications')}</h2>
			<div class="mt-5 space-y-3">
				<label class="flex items-center justify-between rounded-xl border border-[#E5E9F0] p-4">
					<span class="text-sm font-medium text-[#172033]">
						{crmStore.t('settings_notif_new_order')}
					</span>
					<input type="checkbox" bind:checked={newOrderAlert} class="h-4 w-4 accent-[#8B1E62]" />
				</label>
				<label class="flex items-center justify-between rounded-xl border border-[#E5E9F0] p-4">
					<span class="text-sm font-medium text-[#172033]">
						{crmStore.t('settings_notif_low_stock')}
					</span>
					<input type="checkbox" bind:checked={lowStockAlert} class="h-4 w-4 accent-[#8B1E62]" />
				</label>
				<label class="flex items-center justify-between rounded-xl border border-[#E5E9F0] p-4">
					<span class="text-sm font-medium text-[#172033]">
						{crmStore.t('settings_notif_dispatch')}
					</span>
					<input type="checkbox" bind:checked={dispatchAlert} class="h-4 w-4 accent-[#8B1E62]" />
				</label>
			</div>
		{:else if activeTab === 'orders'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_orders')}</h2>
			<div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="ord-pref" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_order_prefix')}
					</label>
					<input
						id="ord-pref"
						type="text"
						bind:value={orderPrefix}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm uppercase focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="ord-def-del" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_default_delivery')}
					</label>
					<input
						id="ord-def-del"
						type="number"
						min="0"
						bind:value={defaultDeliveryCharges}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="ord-free-del" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_free_delivery_above')}
					</label>
					<input
						id="ord-free-del"
						type="number"
						min="0"
						bind:value={freeDeliveryAbove}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="ord-low-stock" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_low_stock_threshold')}
					</label>
					<input
						id="ord-low-stock"
						type="number"
						min="1"
						bind:value={lowStockThreshold}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="ord-def-pay" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_default_payment')}
					</label>
					<select
						id="ord-def-pay"
						bind:value={defaultPaymentMethod}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					>
						<option value="COD">COD</option>
						<option value="UPI">UPI</option>
						<option value="Bank Transfer">Bank Transfer</option>
						<option value="Card">Card</option>
					</select>
				</div>
			</div>
		{:else if activeTab === 'currency'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_currency')}</h2>
			<div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
				<div>
					<label for="cur-code" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_currency_code')}
					</label>
					<input
						id="cur-code"
						type="text"
						value="INR"
						disabled
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] bg-[#F5F7FB] px-3.5 py-2.5 text-sm text-[#697586]"
					/>
				</div>
				<div>
					<label for="cur-sym" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_currency_symbol')}
					</label>
					<input
						id="cur-sym"
						type="text"
						bind:value={currencySymbol}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
			</div>
			<label class="mt-4 flex items-center justify-between rounded-xl border border-[#E5E9F0] p-4">
				<span class="text-sm font-medium text-[#172033]">
					{crmStore.t('settings_indian_numbering')}
				</span>
				<input type="checkbox" bind:checked={indianNumbering} class="h-4 w-4 accent-[#8B1E62]" />
			</label>
		{:else if activeTab === 'whatsapp'}
			<h2 class="text-base font-bold text-[#172033]">{crmStore.t('settings_tab_whatsapp')}</h2>
			<div class="mt-5 space-y-4">
				<div class="max-w-xs">
					<label for="wa-cc" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_wa_country_code')}
					</label>
					<input
						id="wa-cc"
						type="text"
						bind:value={whatsappCountryCode}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					/>
				</div>
				<div>
					<label for="wa-tpl" class="block text-xs font-semibold text-[#172033]">
						{crmStore.t('settings_wa_template')}
					</label>
					<textarea
						id="wa-tpl"
						rows="4"
						bind:value={whatsappTemplate}
						class="mt-1.5 w-full rounded-xl border border-[#E5E9F0] px-3.5 py-2.5 text-sm focus:border-[#8B1E62] focus:outline-none"
					></textarea>
					<p class="mt-1.5 text-xs text-[#697586]">{crmStore.t('settings_wa_hint')}</p>
				</div>
			</div>
		{/if}

		<div class="mt-6 flex justify-end border-t border-[#E5E9F0] pt-4">
			<button
				type="submit"
				class="inline-flex items-center gap-2 rounded-xl bg-[#8B1E62] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#751752] active:scale-[0.98]"
			>
				<Save class="h-4 w-4" strokeWidth={1.9} />
				<span>{crmStore.t('btn_save')}</span>
			</button>
		</div>
	</form>
</div>

