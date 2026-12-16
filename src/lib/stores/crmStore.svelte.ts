import { browser } from '$app/env';
import { getStatusLabel, getTranslator, type TranslationKey } from '#lib/i18n/translations';
import {
	defaultSettings,
	seedCustomers,
	seedNotifications,
	seedOrders,
	seedProducts
} from '#lib/services/seedData';
import { storageService } from '#lib/services/storage';
import type {
	AppNotification,
	CrmSettings,
	Customer,
	Language,
	Order,
	OrderStatus,
	PaymentMethod,
	Product,
	ProductStatus,
	TeamMember,
	ToastMessage
} from '#lib/types/crm';
import { formatINR, sanitizePhone } from '#lib/utils/formatters';

export interface OrderInput {
	customerName: string;
	mobile: string;
	alternateMobile?: string;
	address: string;
	city: string;
	state: string;
	pincode: string;
	productId: string;
	unitPrice: number;
	quantity: number;
	discount: number;
	deliveryCharges: number;
	paymentMethod: PaymentMethod;
	status: OrderStatus;
	notes?: string;
}

export interface CustomerInput {
	name: string;
	mobile: string;
	alternateMobile?: string;
	address: string;
	city: string;
	state: string;
	pincode: string;
	notes?: string;
}

export interface ProductInput {
	name: string;
	nameGu: string;
	sku: string;
	price: number;
	stock: number;
	courseLabel: string;
	description: string;
	image?: string;
	status: 'Active' | 'Inactive';
}

function uid(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

interface StoredAuthSession {
	refreshToken: string;
	name: string;
	role: string;
}

class CrmStore {
	hydrated = $state(false);
	authRestoring = $state(true);
	orders = $state<Order[]>(structuredClone(seedOrders));
	customers = $state<Customer[]>(structuredClone(seedCustomers));
	products = $state<Product[]>(structuredClone(seedProducts));
	notifications = $state<AppNotification[]>(structuredClone(seedNotifications));
	settings = $state<CrmSettings>(structuredClone(defaultSettings));
	isLocked = $state(true);
	team = $state<TeamMember[]>([]);
	currentUser = $state<{ name: string; role: string } | null>(null);
	teamAccessToken = $state<string | null>(null);
	teamRefreshToken = $state<string | null>(null);
	private refreshPromise: Promise<boolean> | null = null;
	private leadSyncTimer: number | null = null;

	// Shared UI drawers / modals / search
	selectedOrderId = $state<string | null>(null);
	orderModalOpen = $state(false);
	editingOrderId = $state<string | null>(null);
	printableOrderId = $state<string | null>(null);
	mobileSidebarOpen = $state(false);
	globalSearch = $state('');
	toasts = $state<ToastMessage[]>([]);

	// Derived translations & counts
	lang = $derived<Language>(this.settings.general.language);
	sidebarCollapsed = $derived<boolean>(this.settings.general.sidebarCollapsed);

	t = (key: TranslationKey, vars?: Record<string, string | number>): string => {
		return getTranslator(this.lang)(key, vars);
	};

	selectedOrder = $derived<Order | null>(
		this.orders.find((o) => o.id === this.selectedOrderId) ?? null
	);

	editingOrder = $derived<Order | null>(
		this.orders.find((o) => o.id === this.editingOrderId) ?? null
	);

	printableOrder = $derived<Order | null>(
		this.orders.find((o) => o.id === this.printableOrderId) ?? null
	);

	unreadNotificationsCount = $derived<number>(
		this.notifications.filter((n) => !n.read).length
	);

	statusCounts = $derived.by(() => {
		const counts: Record<OrderStatus, number> = {
			'New Order': 0,
			Confirmed: 0,
			Processing: 0,
			Dispatched: 0,
			Delivered: 0,
			Cancelled: 0,
			Returned: 0
		};
		for (const o of this.orders) {
			counts[o.status] = (counts[o.status] ?? 0) + 1;
		}
		return counts;
	});

	pendingGroupCount = $derived<number>(
		this.statusCounts['New Order'] + this.statusCounts.Confirmed + this.statusCounts.Processing
	);

	totalRevenue = $derived<number>(
		this.orders
			.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned')
			.reduce((sum, o) => sum + o.grandTotal, 0)
	);

	lowStockProducts = $derived<Product[]>(
		this.products.filter(
			(p) => p.status === 'Active' && p.stock <= this.settings.order.lowStockThreshold
		)
	);

	init(): void {
		if (!browser || this.hydrated) return;
		const loaded = storageService.loadAll();
		this.orders = loaded.orders;
		this.customers = loaded.customers;
		this.products = loaded.products;
		this.notifications = loaded.notifications;
		this.settings = loaded.settings;
		this.isLocked = true;
		this.team = loaded.team;
		this.hydrated = true;
		this.authRestoring = true;
		document.documentElement.lang = this.settings.general.language;
		void this.restoreSession();
	}

	private saveAuthSession(): void {
		if (!browser || !this.teamRefreshToken || !this.currentUser) return;
		const session: StoredAuthSession = {
			refreshToken: this.teamRefreshToken,
			name: this.currentUser.name,
			role: this.currentUser.role
		};
		sessionStorage.setItem('femora-auth-session', JSON.stringify(session));
	}

	private clearAuthSession(): void {
		this.teamAccessToken = null;
		this.teamRefreshToken = null;
		if (browser) sessionStorage.removeItem('femora-auth-session');
	}

	private async restoreSession(): Promise<void> {
		if (!browser) {
			this.authRestoring = false;
			return;
		}
		const stored = sessionStorage.getItem('femora-auth-session');
		if (!stored) {
			this.authRestoring = false;
			return;
		}

		try {
			const session = JSON.parse(stored) as Partial<StoredAuthSession>;
			if (typeof session.refreshToken !== 'string' || !session.refreshToken) {
				sessionStorage.removeItem('femora-auth-session');
				return;
			}
			this.teamRefreshToken = session.refreshToken;
			if (!(await this.refreshAuthSession())) return;
			await this.loadFromSupabase();
			await this.loadTeamFromSupabase();
			this.startLeadSync();
		} catch (error) {
			console.error('Could not restore CRM session:', error);
		} finally {
			this.authRestoring = false;
		}
	}

	private async refreshAuthSession(): Promise<boolean> {
		if (this.refreshPromise) return this.refreshPromise;
		const refresh = this.performSessionRefresh();
		this.refreshPromise = refresh;
		try {
			return await refresh;
		} finally {
			if (this.refreshPromise === refresh) this.refreshPromise = null;
		}
	}

	private async performSessionRefresh(): Promise<boolean> {
		if (!this.teamRefreshToken) return false;
		try {
			const response = await fetch('/api/auth/team-refresh', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ refreshToken: this.teamRefreshToken })
			});
			const result = await response.json();
			if (!response.ok || !result.success) {
				if (response.status === 401 || response.status === 403) this.lockSession();
				throw new Error(result.error ?? 'Session refresh failed');
			}
			this.teamAccessToken = result.accessToken;
			this.teamRefreshToken = result.refreshToken;
			this.unlockSession(result.member.name, result.member.role);
			this.saveAuthSession();
			return true;
		} catch (error) {
			console.error('Supabase session refresh failed:', error);
			return false;
		}
	}

	private async authenticatedFetch(path: string, init: RequestInit = {}): Promise<Response> {
		if (!this.teamAccessToken) throw new Error('You must sign in to access CRM data');
		const send = () => {
			const headers = new Headers(init.headers);
			headers.set('Authorization', `Bearer ${this.teamAccessToken}`);
			return fetch(path, { ...init, headers });
		};
		let response = await send();
		if (response.status === 401 && (await this.refreshAuthSession())) {
			response = await send();
		}
		return response;
	}

	private startLeadSync(): void {
		if (this.leadSyncTimer !== null) window.clearInterval(this.leadSyncTimer);
		this.leadSyncTimer = window.setInterval(() => {
			if (this.isLocked || !this.teamAccessToken) return;
			void this.loadFromSupabase(true);
		}, 15_000);
	}

	private async loadFromSupabase(mergeOnlyNew = false): Promise<void> {
		try {
			const latestOrderDate = this.orders.reduce(
				(latest, order) => (order.createdAt > latest ? order.createdAt : latest),
				''
			);
			const syncQuery = new URLSearchParams({ mode: 'leads' });
			if (latestOrderDate) syncQuery.set('since', latestOrderDate);
			const endpoint = mergeOnlyNew ? `/api/orders?${syncQuery}` : '/api/orders';
			const response = await this.authenticatedFetch(endpoint);
			const data = await response.json();
			if (!response.ok || !data.success) {
				throw new Error(data.error ?? 'Unable to load CRM data');
			}

			if (Array.isArray(data.orders)) {
				const serverOrders = data.orders.map((row: Record<string, unknown>): Order => ({
					id: String(row.id),
					orderNumber: String(row.order_number),
					createdAt: String(row.created_at),
					updatedAt: String(row.updated_at ?? row.created_at),
					customerId: String(row.customer_id),
					customerName: String(row.customer_name),
					mobile: String(row.mobile),
					alternateMobile: row.alternate_mobile ? String(row.alternate_mobile) : undefined,
					address: String(row.address),
					city: String(row.city),
					state: String(row.state),
					pincode: String(row.pincode),
					productId: String(row.product_id),
					productName: String(row.product_name ?? 'Custom Product'),
					productSku: String(row.product_sku ?? 'CUSTOM'),
					unitPrice: Number(row.unit_price),
					quantity: Number(row.quantity),
					subtotal: Number(row.subtotal),
					discount: Number(row.discount ?? 0),
					deliveryCharges: Number(row.delivery_charges ?? 0),
					grandTotal: Number(row.grand_total),
					paymentMethod: row.payment_method as PaymentMethod,
					status: row.status as OrderStatus,
					notes: String(row.notes ?? ''),
					timeline: [
						{
							id: `tl-${String(row.id)}`,
							status: row.status as OrderStatus,
							note: `Order ${String(row.order_number)} created.`,
							timestamp: String(row.created_at),
							actor: this.settings.admin.name
						}
					]
				}));
				if (mergeOnlyNew) {
					const knownIds = new Set(this.orders.map((order: Order) => order.id));
					const newOrders = serverOrders.filter((order: Order) => !knownIds.has(order.id));
					if (newOrders.length > 0) {
						this.orders = [...newOrders, ...this.orders].sort((a, b) =>
							b.createdAt.localeCompare(a.createdAt)
						);
						this.addToast(
							this.lang === 'gu' ? 'નવા લીડ્સ આવ્યા' : 'New leads received',
							'info',
							String(newOrders.length)
						);
					}
				} else {
					this.orders = serverOrders;
				}
				storageService.saveOrders($state.snapshot(this.orders));
			}

			if (Array.isArray(data.customers)) {
				const serverCustomers = data.customers.map((row: Record<string, unknown>): Customer => ({
					id: String(row.id),
					name: String(row.name),
					mobile: String(row.mobile),
					alternateMobile: row.alternate_mobile ? String(row.alternate_mobile) : undefined,
					address: String(row.address ?? ''),
					city: String(row.city ?? ''),
					state: String(row.state ?? ''),
					pincode: String(row.pincode ?? ''),
					notes: row.notes ? String(row.notes) : undefined,
					createdAt: String(row.created_at)
				}));
				if (mergeOnlyNew) {
					const knownIds = new Set(this.customers.map((customer: Customer) => customer.id));
					const newCustomers = serverCustomers.filter(
						(customer: Customer) => !knownIds.has(customer.id)
					);
					this.customers = [...newCustomers, ...this.customers];
				} else {
					this.customers = serverCustomers;
				}
				storageService.saveCustomers($state.snapshot(this.customers));
			}

			if (!mergeOnlyNew && Array.isArray(data.products)) {
				this.products = data.products.map((row: Record<string, unknown>): Product => ({
					id: String(row.id),
					name: String(row.name),
					nameGu: String(row.name_gu ?? row.name),
					sku: String(row.sku),
					price: Number(row.price),
					stock: Number(row.stock),
					description: String(row.description ?? ''),
					image: String(row.image ?? ''),
					status: row.status as ProductStatus,
					courseLabel: String(row.course_label ?? ''),
					createdAt: String(row.created_at)
				}));
				storageService.saveProducts($state.snapshot(this.products));
			}

			if (Array.isArray(data.notifications)) {
				const serverNotifications = data.notifications.map(
					(row: Record<string, unknown>): AppNotification => ({
						id: String(row.id),
						title: String(row.title ?? ''),
						titleGu: String(row.title_gu ?? ''),
						message: String(row.message ?? ''),
						messageGu: String(row.message_gu ?? ''),
						type: row.type as AppNotification['type'],
						read: Boolean(row.read),
						createdAt: String(row.created_at),
						link: row.link ? String(row.link) : undefined,
						orderId: row.order_id ? String(row.order_id) : undefined
					})
				);
				if (mergeOnlyNew) {
					const knownIds = new Set(
						this.notifications.map((notification: AppNotification) => notification.id)
					);
					const newNotifications = serverNotifications.filter(
						(notification: AppNotification) => !knownIds.has(notification.id)
					);
					this.notifications = [...newNotifications, ...this.notifications].slice(0, 30);
				} else {
					this.notifications = serverNotifications;
				}
				storageService.saveNotifications($state.snapshot(this.notifications));
			}
		} catch (err) {
			console.error('Failed to load CRM data from Supabase:', err);
			this.addToast(
				'CRM data could not be loaded',
				'error',
				err instanceof Error ? err.message : 'Please try again'
			);
		}
	}

	private persistOrders(): void {
		storageService.saveOrders($state.snapshot(this.orders));
	}

	private persistCustomers(): void {
		storageService.saveCustomers($state.snapshot(this.customers));
	}

	private persistProducts(): void {
		storageService.saveProducts($state.snapshot(this.products));
	}

	private persistNotifications(): void {
		storageService.saveNotifications($state.snapshot(this.notifications));
	}

	private persistSettings(): void {
		storageService.saveSettings($state.snapshot(this.settings));
	}

	addToast(
		title: string,
		variant: ToastMessage['variant'] = 'success',
		description?: string
	): void {
		const id = uid('toast');
		this.toasts = [...this.toasts, { id, title, description, variant }];
		if (browser) {
			setTimeout(() => {
				this.dismissToast(id);
			}, 3600);
		}
	}

	dismissToast(id: string): void {
		this.toasts = this.toasts.filter((t) => t.id !== id);
	}

	setLanguage(language: Language): void {
		this.settings = {
			...this.settings,
			general: { ...this.settings.general, language }
		};
		this.persistSettings();
		if (browser) {
			document.documentElement.lang = language;
		}
	}

	toggleSidebarCollapsed(): void {
		this.settings = {
			...this.settings,
			general: {
				...this.settings.general,
				sidebarCollapsed: !this.settings.general.sidebarCollapsed
			}
		};
		this.persistSettings();
	}

	openOrderDrawer(orderId: string): void {
		this.selectedOrderId = orderId;
	}

	closeOrderDrawer(): void {
		this.selectedOrderId = null;
	}

	openNewOrderModal(): void {
		this.editingOrderId = null;
		this.orderModalOpen = true;
	}

	openEditOrderModal(orderId: string): void {
		this.editingOrderId = orderId;
		this.orderModalOpen = true;
	}

	closeOrderModal(): void {
		this.orderModalOpen = false;
		this.editingOrderId = null;
	}

	openPrintInvoice(orderId: string): void {
		this.printableOrderId = orderId;
	}

	closePrintInvoice(): void {
		this.printableOrderId = null;
	}

	lockSession(): void {
		this.isLocked = true;
		this.currentUser = null;
		this.clearAuthSession();
		if (this.leadSyncTimer !== null) {
			window.clearInterval(this.leadSyncTimer);
			this.leadSyncTimer = null;
		}
		storageService.saveLocked(true);
	}

	async login(username: string, password: string): Promise<boolean> {
		const cleanUsername = username.trim().toLowerCase();
		try {
			const response = await fetch('/api/auth/team-login', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ username: cleanUsername, password })
			});
			const result = await response.json();
			if (result.success) {
				this.teamAccessToken = result.accessToken;
				this.teamRefreshToken =
					typeof result.refreshToken === 'string' ? result.refreshToken : null;
				this.unlockSession(result.member.name, result.member.role);
				this.saveAuthSession();
				await this.loadFromSupabase();
				await this.loadTeamFromSupabase();
				this.startLeadSync();
				return true;
			}
			if (response.status !== 503) return false;
		} catch (error) {
			console.error('Supabase team login failed:', error);
			return false;
		}
		const owner = this.settings.auth;
		if (
			cleanUsername === owner.username.trim().toLowerCase() &&
			password === owner.password
		) {
			this.unlockSession(this.settings.admin.name || 'Admin', this.settings.admin.role || 'Admin');
			return true;
		}
		// Reload team accounts for every login attempt so credentials remain in sync
		// with localStorage even if the app state was opened in another tab.
		const storedTeam = storageService.loadAll().team;
		this.team = storedTeam;
		const member = storedTeam.find(
			(m) =>
				m.active &&
				m.username.trim().toLowerCase() === cleanUsername &&
				m.password === password
		);
		if (member) {
			this.unlockSession(member.name, member.role);
			return true;
		}
		return false;
	}

	async loadTeamFromSupabase(): Promise<void> {
		if (!this.teamAccessToken) return;
		try {
			const response = await this.authenticatedFetch('/api/team');
			const result = await response.json();
			if (!response.ok || !result.success || !Array.isArray(result.team)) {
				throw new Error(result.error ?? 'Unable to load team members');
			}
			this.team = result.team.map((member: Record<string, unknown>): TeamMember => ({
				id: String(member.id),
				name: String(member.name),
				username: String(member.username),
				password: '',
				role: member.role as TeamMember['role'],
				active: Boolean(member.active),
				createdAt: String(member.created_at)
			}));
			storageService.saveTeam(this.team);
		} catch (error) {
			console.error('Could not load Supabase team members:', error);
			this.addToast('Team members could not be loaded', 'error');
		}
	}

	unlockSession(name = 'Admin', role = 'Admin'): void {
		this.isLocked = false;
		this.currentUser = { name, role };
		storageService.saveLocked(false);
	}

	markNotificationRead(id: string): void {
		this.notifications = this.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
		this.persistNotifications();
	}

	markAllNotificationsRead(): void {
		this.notifications = this.notifications.map((n) => ({ ...n, read: true }));
		this.persistNotifications();
	}

	private pushNotification(notif: Omit<AppNotification, 'id' | 'read' | 'createdAt'>): void {
		const entry: AppNotification = {
			...notif,
			id: uid('notif'),
			read: false,
			createdAt: new Date().toISOString()
		};
		this.notifications = [entry, ...this.notifications].slice(0, 30);
		this.persistNotifications();
	}

	private generateNextOrderNumber(): string {
		const prefix = this.settings.order.orderPrefix.trim().toUpperCase() || 'ORD';
		let maxNum = 9842;
		for (const o of this.orders) {
			const match = o.orderNumber.match(/(\d+)$/);
			if (match) {
				const num = Number.parseInt(match[1], 10);
				if (num > maxNum) maxNum = num;
			}
		}
		return `#${prefix}-${maxNum + 1}`;
	}

	private upsertCustomerFromOrder(input: OrderInput): Customer {
		const cleanMobile = sanitizePhone(input.mobile);
		const existing = this.customers.find((c) => sanitizePhone(c.mobile) === cleanMobile);
		if (existing) {
			const updated: Customer = {
				...existing,
				name: input.customerName,
				alternateMobile: input.alternateMobile || existing.alternateMobile,
				address: input.address,
				city: input.city,
				state: input.state,
				pincode: input.pincode
			};
			this.customers = this.customers.map((c) => (c.id === existing.id ? updated : c));
			this.persistCustomers();
			return updated;
		}
		const created: Customer = {
			id: uid('cust'),
			name: input.customerName,
			mobile: cleanMobile,
			alternateMobile: input.alternateMobile || undefined,
			address: input.address,
			city: input.city,
			state: input.state,
			pincode: input.pincode,
			createdAt: new Date().toISOString()
		};
		this.customers = [created, ...this.customers];
		this.persistCustomers();
		return created;
	}

	private adjustProductStock(productId: string, delta: number): void {
		const idx = this.products.findIndex((p) => p.id === productId);
		if (idx === -1) return;
		const prod = this.products[idx];
		const nextStock = Math.max(0, prod.stock + delta);
		const updated = { ...prod, stock: nextStock };
		this.products = this.products.map((p) => (p.id === productId ? updated : p));
		this.persistProducts();

		if (
			delta < 0 &&
			this.settings.notifications.lowStockAlert &&
			nextStock <= this.settings.order.lowStockThreshold
		) {
			this.pushNotification({
				title: `Low Stock: ${updated.name}`,
				titleGu: `ઓછો સ્ટોક: ${updated.nameGu}`,
				message: `${updated.name} has ${nextStock} units remaining.`,
				messageGu: `${updated.nameGu} માં માત્ર ${nextStock} નંગ સ્ટોક બાકી છે.`,
				type: 'stock',
				link: '/products'
			});
		}
	}

	createOrder(input: OrderInput): Order {
		const product = this.products.find((p) => p.id === input.productId);
		const customer = this.upsertCustomerFromOrder(input);
		const now = new Date().toISOString();
		const subtotal = Math.max(0, input.unitPrice * input.quantity);
		const discount = Math.min(subtotal, Math.max(0, input.discount));
		const deliveryCharges = Math.max(0, input.deliveryCharges);
		const grandTotal = Math.max(0, subtotal - discount + deliveryCharges);
		const orderNumber = this.generateNextOrderNumber();

		const newOrder: Order = {
			id: uid('ord'),
			orderNumber,
			createdAt: now,
			updatedAt: now,
			customerId: customer.id,
			customerName: input.customerName,
			mobile: sanitizePhone(input.mobile),
			alternateMobile: input.alternateMobile || undefined,
			address: input.address,
			city: input.city,
			state: input.state,
			pincode: input.pincode,
			productId: input.productId,
			productName: product ? (this.lang === 'gu' ? product.nameGu : product.name) : 'Custom Product',
			productSku: product?.sku ?? 'CUSTOM',
			unitPrice: input.unitPrice,
			quantity: input.quantity,
			subtotal,
			discount,
			deliveryCharges,
			grandTotal,
			paymentMethod: input.paymentMethod,
			status: input.status,
			notes: input.notes ?? '',
			timeline: [
				{
					id: uid('tl'),
					status: input.status,
					note:
						this.lang === 'gu'
							? `ઓર્ડર ${orderNumber} બનાવવામાં આવ્યો.`
							: `Order ${orderNumber} created.`,
					timestamp: now,
					actor: this.settings.admin.name
				}
			]
		};

		this.orders = [newOrder, ...this.orders];
		this.persistOrders();

		if (product) {
			this.adjustProductStock(product.id, -input.quantity);
		}

		if (this.settings.notifications.newOrderAlert) {
			this.pushNotification({
				title: `New Order ${orderNumber}`,
				titleGu: `નવો ઓર્ડર ${orderNumber}`,
				message: `${newOrder.customerName} placed an order of ${formatINR(grandTotal)}.`,
				messageGu: `${newOrder.customerName} તરફથી ${formatINR(grandTotal)} નો નવો ઓર્ડર મળ્યો છે.`,
				type: 'order',
				orderId: newOrder.id
			});
		}

		this.addToast(this.t('toast_order_created'), 'success', orderNumber);
		return newOrder;
	}

	updateOrder(orderId: string, input: OrderInput): Order | null {
		const existing = this.orders.find((o) => o.id === orderId);
		if (!existing) return null;

		const product = this.products.find((p) => p.id === input.productId);
		const customer = this.upsertCustomerFromOrder(input);
		const now = new Date().toISOString();
		const subtotal = Math.max(0, input.unitPrice * input.quantity);
		const discount = Math.min(subtotal, Math.max(0, input.discount));
		const deliveryCharges = Math.max(0, input.deliveryCharges);
		const grandTotal = Math.max(0, subtotal - discount + deliveryCharges);

		// Restore old stock and deduct new stock cleanly
		if (existing.productId === input.productId) {
			const diff = existing.quantity - input.quantity;
			if (diff !== 0) this.adjustProductStock(input.productId, diff);
		} else {
			this.adjustProductStock(existing.productId, existing.quantity);
			this.adjustProductStock(input.productId, -input.quantity);
		}

		const statusChanged = existing.status !== input.status;
		const timeline = statusChanged
			? [
					...existing.timeline,
					{
						id: uid('tl'),
						status: input.status,
						note:
							this.lang === 'gu'
								? `સ્ટેટસ "${getStatusLabel(input.status, 'gu')}" પર બદલ્યું.`
								: `Status changed to ${input.status}.`,
						timestamp: now,
						actor: this.settings.admin.name
					}
				]
			: existing.timeline;

		const updated: Order = {
			...existing,
			updatedAt: now,
			customerId: customer.id,
			customerName: input.customerName,
			mobile: sanitizePhone(input.mobile),
			alternateMobile: input.alternateMobile || undefined,
			address: input.address,
			city: input.city,
			state: input.state,
			pincode: input.pincode,
			productId: input.productId,
			productName: product ? (this.lang === 'gu' ? product.nameGu : product.name) : existing.productName,
			productSku: product?.sku ?? existing.productSku,
			unitPrice: input.unitPrice,
			quantity: input.quantity,
			subtotal,
			discount,
			deliveryCharges,
			grandTotal,
			paymentMethod: input.paymentMethod,
			status: input.status,
			notes: input.notes ?? '',
			timeline
		};

		this.orders = this.orders.map((o) => (o.id === orderId ? updated : o));
		this.persistOrders();
		this.addToast(this.t('toast_order_updated'), 'success', updated.orderNumber);
		return updated;
	}

	updateOrderStatus(orderId: string, newStatus: OrderStatus, customNote?: string): void {
		const existing = this.orders.find((o) => o.id === orderId);
		if (!existing || existing.status === newStatus) return;

		const now = new Date().toISOString();
		const note =
			customNote ||
			(this.lang === 'gu'
				? `સ્ટેટસ "${getStatusLabel(newStatus, 'gu')}" માં અપડેટ થયું.`
				: `Status updated to ${newStatus}.`);

		const updated: Order = {
			...existing,
			status: newStatus,
			updatedAt: now,
			timeline: [
				...existing.timeline,
				{
					id: uid('tl'),
					status: newStatus,
					note,
					timestamp: now,
					actor: this.settings.admin.name
				}
			]
		};

		this.orders = this.orders.map((o) => (o.id === orderId ? updated : o));
		this.persistOrders();

		if (newStatus === 'Dispatched' && this.settings.notifications.dispatchAlert) {
			this.pushNotification({
				title: `Order Dispatched ${updated.orderNumber}`,
				titleGu: `ઓર્ડર ડિસ્પેચ ${updated.orderNumber}`,
				message: `${updated.customerName} order has been dispatched.`,
				messageGu: `${updated.customerName} નો ઓર્ડર ડિસ્પેચ કરવામાં આવ્યો છે.`,
				type: 'dispatch',
				orderId: updated.id
			});
		}

		this.addToast(
			this.t('toast_status_updated'),
			'success',
			`${updated.orderNumber} • ${getStatusLabel(newStatus, this.lang)}`
		);
	}

	async deleteOrder(orderId: string): Promise<void> {
		const target = this.orders.find((o) => o.id === orderId);
		if (!target) return;
		if (this.teamAccessToken) {
			try {
				const response = await this.authenticatedFetch('/api/orders', {
					method: 'DELETE',
					headers: {
						'Content-Type': 'application/json'
					},
					body: JSON.stringify({ id: orderId })
				});
				const result = await response.json();
				if (!response.ok || !result.success) {
					throw new Error(result.error ?? 'Order could not be deleted');
				}
			} catch (error) {
				console.error('Order delete failed:', error);
				this.addToast(
					'Order was not deleted',
					'error',
					error instanceof Error ? error.message : 'Please try again'
				);
				return;
			}
		}
		this.orders = this.orders.filter((o) => o.id !== orderId);
		this.persistOrders();
		if (this.selectedOrderId === orderId) this.selectedOrderId = null;
		this.addToast(this.t('toast_order_deleted'), 'info', target.orderNumber);
	}

	// Customer CRUD
	saveCustomer(input: CustomerInput, customerId?: string): Customer {
		const cleanMobile = sanitizePhone(input.mobile);
		if (customerId) {
			const existing = this.customers.find((c) => c.id === customerId);
			if (existing) {
				const updated: Customer = {
					...existing,
					name: input.name,
					mobile: cleanMobile,
					alternateMobile: input.alternateMobile || undefined,
					address: input.address,
					city: input.city,
					state: input.state,
					pincode: input.pincode,
					notes: input.notes
				};
				this.customers = this.customers.map((c) => (c.id === customerId ? updated : c));
				// Keep existing orders linked to this customer synced
				this.orders = this.orders.map((o) =>
					o.customerId === customerId
						? { ...o, customerName: updated.name, mobile: updated.mobile }
						: o
				);
				this.persistCustomers();
				this.persistOrders();
				this.addToast(this.t('toast_customer_saved'), 'success', updated.name);
				return updated;
			}
		}

		const created: Customer = {
			id: uid('cust'),
			name: input.name,
			mobile: cleanMobile,
			alternateMobile: input.alternateMobile || undefined,
			address: input.address,
			city: input.city,
			state: input.state,
			pincode: input.pincode,
			notes: input.notes,
			createdAt: new Date().toISOString()
		};
		this.customers = [created, ...this.customers];
		this.persistCustomers();
		this.addToast(this.t('toast_customer_saved'), 'success', created.name);
		return created;
	}

	deleteCustomer(customerId: string): void {
		const target = this.customers.find((c) => c.id === customerId);
		if (!target) return;
		this.customers = this.customers.filter((c) => c.id !== customerId);
		this.persistCustomers();
		this.addToast(this.t('toast_customer_deleted'), 'info', target.name);
	}

	// Product CRUD
	saveProduct(input: ProductInput, productId?: string): Product {
		const fallbackSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
			`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="18" fill="#EEF2FF"/><text x="60" y="64" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" font-weight="700" fill="#17243A">${input.sku.slice(0, 6).toUpperCase()}</text></svg>`
		)}`;

		if (productId) {
			const existing = this.products.find((p) => p.id === productId);
			if (existing) {
				const updated: Product = {
					...existing,
					name: input.name,
					nameGu: input.nameGu,
					sku: input.sku.toUpperCase(),
					price: input.price,
					stock: input.stock,
					courseLabel: input.courseLabel,
					description: input.description,
					image: input.image?.trim() || existing.image || fallbackSvg,
					status: input.status
				};
				this.products = this.products.map((p) => (p.id === productId ? updated : p));
				this.persistProducts();
				this.addToast(this.t('toast_product_saved'), 'success', updated.name);
				return updated;
			}
		}

		const created: Product = {
			id: uid('prod'),
			name: input.name,
			nameGu: input.nameGu,
			sku: input.sku.toUpperCase(),
			price: input.price,
			stock: input.stock,
			courseLabel: input.courseLabel,
			description: input.description,
			image: input.image?.trim() || fallbackSvg,
			status: input.status,
			createdAt: new Date().toISOString()
		};
		this.products = [created, ...this.products];
		this.persistProducts();
		this.addToast(this.t('toast_product_saved'), 'success', created.name);
		return created;
	}

	adjustStock(productId: string, delta: number): void {
		this.adjustProductStock(productId, delta);
	}

	deleteProduct(productId: string): void {
		const target = this.products.find((p) => p.id === productId);
		if (!target) return;
		this.products = this.products.filter((p) => p.id !== productId);
		this.persistProducts();
		this.addToast(this.t('toast_product_deleted'), 'info', target.name);
	}

	private async requestTeamApi(
		method: 'POST' | 'PATCH' | 'DELETE',
		body: Record<string, unknown>
	): Promise<void> {
		if (!this.teamAccessToken) return;
		const response = await this.authenticatedFetch('/api/team', {
			method,
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(body)
		});
		const result = await response.json();
		if (!response.ok || !result.success) {
			throw new Error(result.error ?? 'Team change could not be saved');
		}
		await this.loadTeamFromSupabase();
	}

	async addTeamMember(input: Omit<TeamMember, 'id' | 'createdAt' | 'active'>): Promise<boolean> {
		if (this.currentUser?.role === 'Staff') return false;
		const name = input.name.trim();
		const username = input.username.trim();
		if (!name || !username || !input.password) return false;
		const duplicate = this.team.some(
			(m) => m.username.trim().toLowerCase() === username.toLowerCase()
		);
		if (duplicate || username.toLowerCase() === this.settings.auth.username.trim().toLowerCase()) {
			return false;
		}
		if (this.teamAccessToken) {
			await this.requestTeamApi('POST', { ...input, name, username });
			this.addToast(this.t('team_added'), 'success');
			return true;
		}
		const member: TeamMember = {
			id: uid('team'),
			name,
			username,
			password: input.password,
			role: input.role,
			active: true,
			createdAt: new Date().toISOString()
		};
		this.team = [member, ...this.team];
		storageService.saveTeam(this.team);
		this.addToast(this.t('team_added'), 'success');
		return true;
	}

	async updateTeamMember(
		memberId: string,
		input: Omit<TeamMember, 'id' | 'createdAt' | 'active'>
	): Promise<boolean> {
		if (this.currentUser?.role === 'Staff') return false;
		const name = input.name.trim();
		const username = input.username.trim();
		if (!name || !username || (!this.teamAccessToken && !input.password)) return false;
		const duplicate = this.team.some(
			(member) =>
				member.id !== memberId &&
				member.username.trim().toLowerCase() === username.toLowerCase()
		);
		if (
			duplicate ||
			username.toLowerCase() === this.settings.auth.username.trim().toLowerCase()
		) {
			return false;
		}
		if (this.teamAccessToken) {
			const { password, ...details } = input;
			await this.requestTeamApi('PATCH', {
				id: memberId,
				...details,
				name,
				username,
				...(password ? { password } : {})
			});
			this.addToast(this.t('team_updated'), 'success');
			return true;
		}
		const existing = this.team.find((member) => member.id === memberId);
		if (!existing) return false;
		this.team = this.team.map((member) =>
			member.id === memberId
				? {
						...member,
						name,
						username,
						password: input.password || existing.password,
						role: input.role
					}
				: member
		);
		storageService.saveTeam(this.team);
		this.addToast(this.t('team_updated'), 'success');
		return true;
	}

	async toggleTeamMember(memberId: string): Promise<void> {
		if (this.currentUser?.role === 'Staff') return;
		const target = this.team.find((member) => member.id === memberId);
		if (!target) return;
		const active = !target.active;
		if (this.teamAccessToken) {
			await this.requestTeamApi('PATCH', { id: memberId, active });
		} else {
			this.team = this.team.map((member) =>
				member.id === memberId ? { ...member, active } : member
			);
			storageService.saveTeam(this.team);
		}
	}

	async deleteTeamMember(memberId: string): Promise<void> {
		if (this.currentUser?.role === 'Staff') return;
		if (this.teamAccessToken) await this.requestTeamApi('DELETE', { id: memberId });
		this.team = this.team.filter((member) => member.id !== memberId);
		storageService.saveTeam(this.team);
		this.addToast(this.t('team_deleted'), 'info');
	}

	updateSettings(next: CrmSettings): void {
		this.settings = next;
		this.persistSettings();
		if (browser) {
			document.documentElement.lang = next.general.language;
		}
		this.addToast(this.t('toast_settings_saved'), 'success');
	}

	resetDemoData(): void {
		const data = storageService.resetDemoData();
		this.orders = data.orders;
		this.customers = data.customers;
		this.products = data.products;
		this.notifications = data.notifications;
		this.settings = data.settings;
		this.team = [];
		this.isLocked = true;
		this.currentUser = null;
		this.selectedOrderId = null;
		this.editingOrderId = null;
		this.orderModalOpen = false;
		if (browser) {
			document.documentElement.lang = data.settings.general.language;
		}
		this.addToast(this.t('toast_demo_reset'), 'info');
	}
}

export const crmStore = new CrmStore();
