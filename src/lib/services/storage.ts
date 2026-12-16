import { browser } from '$app/env';
import type {
	AppNotification,
	CrmSettings,
	Customer,
	Order,
	Product,
	TeamMember
} from '#lib/types/crm';
import {
	defaultSettings,
	seedCustomers,
	seedNotifications,
	seedOrders,
	seedProducts
} from '#lib/services/seedData';

const STORAGE_KEYS = {
	orders: 'curvi_crm_orders_v1',
	customers: 'curvi_crm_customers_v1',
	products: 'curvi_crm_products_v1',
	notifications: 'curvi_crm_notifications_v1',
	settings: 'curvi_crm_settings_v1',
	locked: 'curvi_crm_locked_v1',
	team: 'femora_crm_team_v1'
} as const;

function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

function readJson<T>(key: string, fallback: T): T {
	if (!browser) return clone(fallback);
	try {
		const raw = window.localStorage.getItem(key);
		if (!raw) {
			window.localStorage.setItem(key, JSON.stringify(fallback));
			return clone(fallback);
		}
		return JSON.parse(raw) as T;
	} catch {
		return clone(fallback);
	}
}

function writeJson<T>(key: string, data: T): void {
	if (!browser) return;
	try {
		window.localStorage.setItem(key, JSON.stringify(data));
	} catch (err) {
		console.error('LocalStorage write failed:', err);
	}
}

export const storageService = {
	loadAll(): {
		orders: Order[];
		customers: Customer[];
		products: Product[];
		notifications: AppNotification[];
		settings: CrmSettings;
		locked: boolean;
		team: TeamMember[];
	} {
		const settingsRaw = readJson<Partial<CrmSettings>>(STORAGE_KEYS.settings, defaultSettings);
		const settings: CrmSettings = {
			general: { ...defaultSettings.general, ...settingsRaw.general },
			auth: { ...defaultSettings.auth, ...settingsRaw.auth },
			company: { ...defaultSettings.company, ...settingsRaw.company },
			admin: { ...defaultSettings.admin, ...settingsRaw.admin },
			notifications: { ...defaultSettings.notifications, ...settingsRaw.notifications },
			order: { ...defaultSettings.order, ...settingsRaw.order },
			currency: { ...defaultSettings.currency, ...settingsRaw.currency },
			whatsapp: { ...defaultSettings.whatsapp, ...settingsRaw.whatsapp }
		};

		return {
			orders: readJson<Order[]>(STORAGE_KEYS.orders, seedOrders),
			customers: readJson<Customer[]>(STORAGE_KEYS.customers, seedCustomers),
			products: readJson<Product[]>(STORAGE_KEYS.products, seedProducts),
			notifications: readJson<AppNotification[]>(STORAGE_KEYS.notifications, seedNotifications),
			settings,
			locked: readJson<boolean>(STORAGE_KEYS.locked, true),
			team: readJson<TeamMember[]>(STORAGE_KEYS.team, [])
		};
	},

	saveOrders(orders: Order[]): void {
		writeJson(STORAGE_KEYS.orders, orders);
	},

	saveCustomers(customers: Customer[]): void {
		writeJson(STORAGE_KEYS.customers, customers);
	},

	saveProducts(products: Product[]): void {
		writeJson(STORAGE_KEYS.products, products);
	},

	saveNotifications(notifications: AppNotification[]): void {
		writeJson(STORAGE_KEYS.notifications, notifications);
	},

	saveSettings(settings: CrmSettings): void {
		writeJson(STORAGE_KEYS.settings, settings);
	},

	saveLocked(locked: boolean): void {
		writeJson(STORAGE_KEYS.locked, locked);
	},

	saveTeam(team: TeamMember[]): void {
		writeJson(STORAGE_KEYS.team, team);
	},

	resetDemoData(): {
		orders: Order[];
		customers: Customer[];
		products: Product[];
		notifications: AppNotification[];
		settings: CrmSettings;
	} {
		const orders = clone(seedOrders);
		const customers = clone(seedCustomers);
		const products = clone(seedProducts);
		const notifications = clone(seedNotifications);
		const settings = clone(defaultSettings);

		writeJson(STORAGE_KEYS.orders, orders);
		writeJson(STORAGE_KEYS.customers, customers);
		writeJson(STORAGE_KEYS.products, products);
		writeJson(STORAGE_KEYS.notifications, notifications);
		writeJson(STORAGE_KEYS.settings, settings);
		writeJson(STORAGE_KEYS.locked, true);
		writeJson(STORAGE_KEYS.team, []);

		return { orders, customers, products, notifications, settings };
	}
};
