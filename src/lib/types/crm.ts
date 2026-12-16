export type OrderStatus =
	| 'New Order'
	| 'Confirmed'
	| 'Processing'
	| 'Dispatched'
	| 'Delivered'
	| 'Cancelled'
	| 'Returned';

export type PaymentMethod = 'COD' | 'UPI' | 'Bank Transfer' | 'Card';

export type ProductStatus = 'Active' | 'Inactive';

export type Language = 'gu' | 'en';

export type DateRangePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

export interface OrderTimelineEntry {
	id: string;
	status: OrderStatus;
	note: string;
	timestamp: string;
	actor: string;
}

export interface Order {
	id: string;
	orderNumber: string;
	createdAt: string;
	updatedAt: string;
	customerId: string;
	customerName: string;
	mobile: string;
	alternateMobile?: string;
	address: string;
	city: string;
	state: string;
	pincode: string;
	productId: string;
	productName: string;
	productSku: string;
	unitPrice: number;
	quantity: number;
	subtotal: number;
	discount: number;
	deliveryCharges: number;
	grandTotal: number;
	paymentMethod: PaymentMethod;
	status: OrderStatus;
	notes: string;
	timeline: OrderTimelineEntry[];
}

export interface Customer {
	id: string;
	name: string;
	mobile: string;
	alternateMobile?: string;
	address: string;
	city: string;
	state: string;
	pincode: string;
	notes?: string;
	createdAt: string;
}

export interface Product {
	id: string;
	name: string;
	nameGu: string;
	sku: string;
	price: number;
	stock: number;
	description: string;
	image: string;
	status: ProductStatus;
	courseLabel: string;
	createdAt: string;
}

export interface AppNotification {
	id: string;
	title: string;
	titleGu: string;
	message: string;
	messageGu: string;
	type: 'order' | 'stock' | 'dispatch' | 'info';
	read: boolean;
	createdAt: string;
	link?: string;
	orderId?: string;
}

export interface ToastMessage {
	id: string;
	title: string;
	description?: string;
	variant: 'success' | 'error' | 'warning' | 'info';
}

export interface TeamMember {
	id: string;
	name: string;
	username: string;
	password: string;
	role: 'Admin' | 'Manager' | 'Staff';
	active: boolean;
	createdAt: string;
}

export interface CrmSettings {
	general: {
		language: Language;
		dateFormat: 'dd/mm/yyyy' | 'relative';
		sidebarCollapsed: boolean;
	};
	auth: {
		username: string;
		password: string;
	};
	company: {
		name: string;
		tagline: string;
		phone: string;
		email: string;
		gstin: string;
		address: string;
		city: string;
		state: string;
		pincode: string;
	};
	admin: {
		name: string;
		role: string;
		email: string;
		phone: string;
	};
	notifications: {
		newOrderAlert: boolean;
		lowStockAlert: boolean;
		dispatchAlert: boolean;
	};
	order: {
		defaultDeliveryCharges: number;
		freeDeliveryAbove: number;
		orderPrefix: string;
		lowStockThreshold: number;
		defaultPaymentMethod: PaymentMethod;
	};
	currency: {
		code: 'INR';
		symbol: string;
		indianNumbering: boolean;
	};
	whatsapp: {
		countryCode: string;
		messageTemplate: string;
	};
}

export interface OrderFilterState {
	search: string;
	status: OrderStatus | 'All' | 'PendingGroup';
	datePreset: DateRangePreset;
	dateFrom: string;
	dateTo: string;
	sortBy: 'createdAt' | 'orderNumber' | 'customerName' | 'grandTotal' | 'status';
	sortDir: 'asc' | 'desc';
	page: number;
	pageSize: number;
}
