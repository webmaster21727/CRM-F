import type {
	AppNotification,
	CrmSettings,
	Customer,
	Order,
	Product
} from '#lib/types/crm';

function minsAgo(mins: number): string {
	return new Date(Date.now() - mins * 60_000).toISOString();
}

function hoursAgo(hours: number): string {
	return new Date(Date.now() - hours * 3_600_000).toISOString();
}

function daysAgo(days: number, hourOffset = 11): string {
	const d = new Date();
	d.setDate(d.getDate() - days);
	d.setHours(hourOffset, 20, 0, 0);
	return d.toISOString();
}

function monthsAgo(months: number, day = 14): string {
	const d = new Date();
	d.setMonth(d.getMonth() - months);
	d.setDate(day);
	d.setHours(14, 15, 0, 0);
	return d.toISOString();
}

function makeProductThumb(code: string, bg: string, fg: string): string {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="18" fill="${bg}"/><circle cx="60" cy="48" r="24" fill="${fg}" fill-opacity="0.16"/><text x="60" y="55" text-anchor="middle" font-family="Inter, sans-serif" font-size="18" font-weight="700" fill="${fg}">${code}</text><text x="60" y="92" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" fill="${fg}" fill-opacity="0.75">CURVI MORE</text></svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const defaultSettings: CrmSettings = {
	general: {
		language: 'gu',
		dateFormat: 'relative',
		sidebarCollapsed: false
	},
	auth: {
		username: 'admin',
		password: 'admin123'
	},
	company: {
		name: 'Femora',
		tagline: 'Premium Ayurvedic & Wellness Care',
		phone: '9876500112',
		email: 'support@femora.in',
		gstin: '24AABCC4829K1Z5',
		address: '402, Titanium Business Hub, S.G. Highway',
		city: 'Ahmedabad',
		state: 'Gujarat',
		pincode: '380054'
	},
	admin: {
		name: 'સમીર પટેલ',
		role: 'Admin Panel',
		email: 'admin@femora.in',
		phone: '9825011223'
	},
	notifications: {
		newOrderAlert: true,
		lowStockAlert: true,
		dispatchAlert: true
	},
	order: {
		defaultDeliveryCharges: 0,
		freeDeliveryAbove: 999,
		orderPrefix: 'ORD',
		lowStockThreshold: 12,
		defaultPaymentMethod: 'COD'
	},
	currency: {
		code: 'INR',
		symbol: '₹',
		indianNumbering: true
	},
	whatsapp: {
		countryCode: '91',
		messageTemplate:
			'નમસ્તે {customerName}, Femora CRM તરફથી શુભેચ્છા! તમારો ઓર્ડર {orderId} ({product}) હાલમાં "{status}" સ્ટેટસમાં છે. કુલ રકમ: {amount}.'
	}
};

export const seedProducts: Product[] = [
	{
		id: 'prod-1',
		name: 'Curvi More Kit (1 Month)',
		nameGu: 'Curvi More કિટ (1 મહિનો)',
		sku: 'CM-KIT-1M',
		price: 1250,
		stock: 84,
		courseLabel: '1 મહિનો (1 કિટ)',
		description: '1-month complete wellness kit with herbal capsules and daily guide.',
		image: makeProductThumb('1M', '#EEF2FF', '#17243A'),
		status: 'Active',
		createdAt: monthsAgo(5, 2)
	},
	{
		id: 'prod-2',
		name: 'Curvi More Kit (2 Months)',
		nameGu: 'Curvi More કિટ (2 મહિના)',
		sku: 'CM-KIT-2M',
		price: 2500,
		stock: 46,
		courseLabel: '2 મહિના (2 કિટ)',
		description: '2-month value pack designed for sustained wellness progress.',
		image: makeProductThumb('2M', '#FDF2F8', '#8B1E62'),
		status: 'Active',
		createdAt: monthsAgo(5, 2)
	},
	{
		id: 'prod-3',
		name: 'Curvi More Kit (3 Months)',
		nameGu: 'Curvi More કિટ (3 મહિના)',
		sku: 'CM-KIT-3M',
		price: 3750,
		stock: 9,
		courseLabel: '3 મહિના (3 કિટ)',
		description: 'Complete 90-day transformation pack with priority courier support.',
		image: makeProductThumb('3M', '#ECFDF5', '#168A55'),
		status: 'Active',
		createdAt: monthsAgo(4, 10)
	},
	{
		id: 'prod-4',
		name: 'Curvi More Gold Herbal Drop',
		nameGu: 'Curvi More ગોલ્ડ હર્બલ ડ્રોપ',
		sku: 'CM-GLD-50',
		price: 1650,
		stock: 28,
		courseLabel: '50 ml બોટલ',
		description: 'Concentrated ayurvedic extract formula for faster absorption.',
		image: makeProductThumb('GD', '#FFFBEB', '#B45309'),
		status: 'Active',
		createdAt: monthsAgo(3, 18)
	},
	{
		id: 'prod-5',
		name: 'Curvi More Massage Elixir',
		nameGu: 'Curvi More મસાજ એલિક્ઝિર',
		sku: 'CM-OIL-100',
		price: 890,
		stock: 6,
		courseLabel: '100 ml પેક',
		description: 'Nourishing herbal oil blend for external routine.',
		image: makeProductThumb('ELX', '#EFF6FF', '#3975D7'),
		status: 'Active',
		createdAt: monthsAgo(2, 12)
	},
	{
		id: 'prod-6',
		name: 'Curvi More Starter Trial Pack',
		nameGu: 'Curvi More સ્ટાર્ટર ટ્રાયલ પેક',
		sku: 'CM-TRL-15',
		price: 699,
		stock: 0,
		courseLabel: '15 દિવસ પેક',
		description: 'Introductory 15-day pack (temporarily paused).',
		image: makeProductThumb('TRL', '#F1F5F9', '#475569'),
		status: 'Inactive',
		createdAt: monthsAgo(4, 5)
	}
];

export const seedCustomers: Customer[] = [
	{
		id: 'cust-1',
		name: 'રમેશભાઈ પટેલ',
		mobile: '9876543210',
		alternateMobile: '9876543219',
		address: '12, શિવમ સોસાયટી, કાલાવડ રોડ',
		city: 'રાજકોટ',
		state: 'ગુજરાત',
		pincode: '360005',
		notes: 'નિયમિત ગ્રાહક, સવારે 10 થી 1 વચ્ચે કોલ કરવો.',
		createdAt: monthsAgo(3, 4)
	},
	{
		id: 'cust-2',
		name: 'નિકિતા શાહ',
		mobile: '9428112345',
		address: 'Block B-402, આદિત્ય રેસીડેન્સી, વેસુ',
		city: 'સુરત',
		state: 'ગુજરાત',
		pincode: '395007',
		notes: 'WhatsApp પર ટ્રેકિંગ લિંક મોકલવી.',
		createdAt: monthsAgo(2, 11)
	},
	{
		id: 'cust-3',
		name: 'સંજય સિંહ પરમાર',
		mobile: '8140098765',
		address: '45, શક્તિ નગર, ગોતા',
		city: 'અમદાવાદ',
		state: 'ગુજરાત',
		pincode: '382481',
		createdAt: daysAgo(18)
	},
	{
		id: 'cust-4',
		name: 'દિનેશ ઠક્કર',
		mobile: '7016054321',
		address: '18, ગંગા સોસાયટી, કલોલ',
		city: 'કલોલ',
		state: 'ગુજરાત',
		pincode: '382721',
		createdAt: monthsAgo(2, 20)
	},
	{
		id: 'cust-5',
		name: 'પાયલબેન જોશી',
		mobile: '9909923456',
		address: '7, અલકાપુરી મેઇન રોડ, રેસકોર્સ પાસે',
		city: 'વડોદરા',
		state: 'ગુજરાત',
		pincode: '390007',
		createdAt: monthsAgo(4, 15)
	},
	{
		id: 'cust-6',
		name: 'મહેશભાઈ દેસાઈ',
		mobile: '9825167890',
		address: '204, સૂર્યદીપ એપાર્ટમેન્ટ, વાઘાવાડી રોડ',
		city: 'ભાવનગર',
		state: 'ગુજરાત',
		pincode: '364001',
		createdAt: monthsAgo(3, 25)
	},
	{
		id: 'cust-7',
		name: 'કિરણબેન ચૌધરી',
		mobile: '9724088112',
		address: '33, સરદાર પટેલ નગર, રાધનપુર રોડ',
		city: 'મહેસાણા',
		state: 'ગુજરાત',
		pincode: '384002',
		createdAt: monthsAgo(1, 19)
	},
	{
		id: 'cust-8',
		name: 'ભરતભાઈ પ્રજાપતિ',
		mobile: '9687033445',
		address: '101, ક્રિષ્ના પાર્ક, પટેલ કોલોની',
		city: 'જામનગર',
		state: 'ગુજરાત',
		pincode: '361008',
		createdAt: monthsAgo(5, 8)
	},
	{
		id: 'cust-9',
		name: 'હેતલબેન મોદી',
		mobile: '9898455667',
		address: '9, વિદ્યાનગર રોડ, મોટા બજાર પાસે',
		city: 'આણંદ',
		state: 'ગુજરાત',
		pincode: '388120',
		createdAt: daysAgo(24)
	},
	{
		id: 'cust-10',
		name: 'અશ્વિનભાઈ વાઘેલા',
		mobile: '9558077123',
		address: '56, તળાવ ગેટ, એમ.જી. રોડ',
		city: 'જૂનાગઢ',
		state: 'ગુજરાત',
		pincode: '362001',
		createdAt: monthsAgo(1, 6)
	}
];

export const seedOrders: Order[] = [
	{
		id: 'ord-9842',
		orderNumber: '#ORD-9842',
		createdAt: minsAgo(10),
		updatedAt: minsAgo(10),
		customerId: 'cust-1',
		customerName: 'રમેશભાઈ પટેલ',
		mobile: '9876543210',
		alternateMobile: '9876543219',
		address: '12, શિવમ સોસાયટી, કાલાવડ રોડ',
		city: 'રાજકોટ',
		state: 'ગુજરાત',
		pincode: '360005',
		productId: 'prod-1',
		productName: 'Curvi More કિટ (1 મહિનો)',
		productSku: 'CM-KIT-1M',
		unitPrice: 1250,
		quantity: 1,
		subtotal: 1250,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 1250,
		paymentMethod: 'COD',
		status: 'New Order',
		notes: 'ફ્રી ડિલિવરી - સાંજે 5 વાગ્યા પછી ડિલિવરી કરવી.',
		timeline: [
			{
				id: 'tl-9842-1',
				status: 'New Order',
				note: 'ઓર્ડર ઓનલાઈન લીડ ફોર્મ દ્વારા નોંધાયો.',
				timestamp: minsAgo(10),
				actor: 'System'
			}
		]
	},
	{
		id: 'ord-9841',
		orderNumber: '#ORD-9841',
		createdAt: minsAgo(25),
		updatedAt: minsAgo(14),
		customerId: 'cust-2',
		customerName: 'નિકિતા શાહ',
		mobile: '9428112345',
		address: 'Block B-402, આદિત્ય રેસીડેન્સી, વેસુ',
		city: 'સુરત',
		state: 'ગુજરાત',
		pincode: '395007',
		productId: 'prod-2',
		productName: 'Curvi More કિટ (2 મહિના)',
		productSku: 'CM-KIT-2M',
		unitPrice: 2500,
		quantity: 1,
		subtotal: 2500,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 2500,
		paymentMethod: 'UPI',
		status: 'Processing',
		notes: 'UPI પેમેન્ટ પ્રાપ્ત થયું છે. પેકિંગ ચાલુ છે.',
		timeline: [
			{
				id: 'tl-9841-1',
				status: 'New Order',
				note: 'નવો ઓર્ડર પ્રાપ્ત થયો.',
				timestamp: minsAgo(25),
				actor: 'System'
			},
			{
				id: 'tl-9841-2',
				status: 'Confirmed',
				note: 'ફોન પર કન્ફર્મેશન પૂર્ણ.',
				timestamp: minsAgo(19),
				actor: 'સમીર પટેલ'
			},
			{
				id: 'tl-9841-3',
				status: 'Processing',
				note: 'વેરહાઉસમાં પેકિંગ માટે મોકલેલ.',
				timestamp: minsAgo(14),
				actor: 'સમીર પટેલ'
			}
		]
	},
	{
		id: 'ord-9840',
		orderNumber: '#ORD-9840',
		createdAt: hoursAgo(1),
		updatedAt: hoursAgo(1),
		customerId: 'cust-3',
		customerName: 'સંજય સિંહ પરમાર',
		mobile: '8140098765',
		address: '45, શક્તિ નગર, ગોતા',
		city: 'અમદાવાદ',
		state: 'ગુજરાત',
		pincode: '382481',
		productId: 'prod-1',
		productName: 'Curvi More કિટ (1 મહિનો)',
		productSku: 'CM-KIT-1M',
		unitPrice: 1250,
		quantity: 1,
		subtotal: 1250,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 1250,
		paymentMethod: 'COD',
		status: 'New Order',
		notes: 'કોલ કરીને સરનામું કન્ફર્મ કરવું.',
		timeline: [
			{
				id: 'tl-9840-1',
				status: 'New Order',
				note: 'નવો ઓર્ડર પ્રાપ્ત થયો.',
				timestamp: hoursAgo(1),
				actor: 'System'
			}
		]
	},
	{
		id: 'ord-9839',
		orderNumber: '#ORD-9839',
		createdAt: hoursAgo(2),
		updatedAt: minsAgo(40),
		customerId: 'cust-4',
		customerName: 'દિનેશ ઠક્કર',
		mobile: '7016054321',
		address: '18, ગંગા સોસાયટી, કલોલ',
		city: 'કલોલ',
		state: 'ગુજરાત',
		pincode: '382721',
		productId: 'prod-3',
		productName: 'Curvi More કિટ (3 મહિના)',
		productSku: 'CM-KIT-3M',
		unitPrice: 3750,
		quantity: 1,
		subtotal: 3750,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 3750,
		paymentMethod: 'COD',
		status: 'Dispatched',
		notes: 'BlueDart AWB: BD902184712',
		timeline: [
			{
				id: 'tl-9839-1',
				status: 'New Order',
				note: 'ઓર્ડર નોંધાયો.',
				timestamp: hoursAgo(2),
				actor: 'System'
			},
			{
				id: 'tl-9839-2',
				status: 'Confirmed',
				note: 'ગ્રાહક સાથે કન્ફર્મ થયું.',
				timestamp: hoursAgo(1.5),
				actor: 'સમીર પટેલ'
			},
			{
				id: 'tl-9839-3',
				status: 'Dispatched',
				note: 'કુરિયર દ્વારા ડિસ્પેચ કરવામાં આવ્યો.',
				timestamp: minsAgo(40),
				actor: 'સમીર પટેલ'
			}
		]
	},
	{
		id: 'ord-9838',
		orderNumber: '#ORD-9838',
		createdAt: hoursAgo(5),
		updatedAt: hoursAgo(3),
		customerId: 'cust-5',
		customerName: 'પાયલબેન જોશી',
		mobile: '9909923456',
		address: '7, અલકાપુરી મેઇન રોડ, રેસકોર્સ પાસે',
		city: 'વડોદરા',
		state: 'ગુજરાત',
		pincode: '390007',
		productId: 'prod-4',
		productName: 'Curvi More ગોલ્ડ હર્બલ ડ્રોપ',
		productSku: 'CM-GLD-50',
		unitPrice: 1650,
		quantity: 2,
		subtotal: 3300,
		discount: 150,
		deliveryCharges: 0,
		grandTotal: 3150,
		paymentMethod: 'UPI',
		status: 'Confirmed',
		notes: 'રિપીટ ઓર્ડર - ખાસ ડિસ્કાઉન્ટ ₹150.',
		timeline: [
			{
				id: 'tl-9838-1',
				status: 'New Order',
				note: 'ઓર્ડર પ્રાપ્ત થયો.',
				timestamp: hoursAgo(5),
				actor: 'System'
			},
			{
				id: 'tl-9838-2',
				status: 'Confirmed',
				note: 'ઓર્ડર કન્ફર્મ કર્યો.',
				timestamp: hoursAgo(3),
				actor: 'સમીર પટેલ'
			}
		]
	},
	{
		id: 'ord-9837',
		orderNumber: '#ORD-9837',
		createdAt: daysAgo(1, 16),
		updatedAt: daysAgo(1, 18),
		customerId: 'cust-6',
		customerName: 'મહેશભાઈ દેસાઈ',
		mobile: '9825167890',
		address: '204, સૂર્યદીપ એપાર્ટમેન્ટ, વાઘાવાડી રોડ',
		city: 'ભાવનગર',
		state: 'ગુજરાત',
		pincode: '364001',
		productId: 'prod-2',
		productName: 'Curvi More કિટ (2 મહિના)',
		productSku: 'CM-KIT-2M',
		unitPrice: 2500,
		quantity: 1,
		subtotal: 2500,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 2500,
		paymentMethod: 'COD',
		status: 'Dispatched',
		notes: 'Delhivery Express મારફતે મોકલેલ.',
		timeline: [
			{
				id: 'tl-9837-1',
				status: 'New Order',
				note: 'ઓર્ડર નોંધાયો.',
				timestamp: daysAgo(1, 16),
				actor: 'System'
			},
			{
				id: 'tl-9837-2',
				status: 'Dispatched',
				note: 'ડિસ્પેચ પૂર્ણ.',
				timestamp: daysAgo(1, 18),
				actor: 'સમીર પટેલ'
			}
		]
	},
	{
		id: 'ord-9836',
		orderNumber: '#ORD-9836',
		createdAt: daysAgo(2, 11),
		updatedAt: daysAgo(1, 12),
		customerId: 'cust-7',
		customerName: 'કિરણબેન ચૌધરી',
		mobile: '9724088112',
		address: '33, સરદાર પટેલ નગર, રાધનપુર રોડ',
		city: 'મહેસાણા',
		state: 'ગુજરાત',
		pincode: '384002',
		productId: 'prod-3',
		productName: 'Curvi More કિટ (3 મહિના)',
		productSku: 'CM-KIT-3M',
		unitPrice: 3750,
		quantity: 1,
		subtotal: 3750,
		discount: 250,
		deliveryCharges: 0,
		grandTotal: 3500,
		paymentMethod: 'Bank Transfer',
		status: 'Delivered',
		notes: 'સમયસર ડિલિવરી થઈ ગઈ.',
		timeline: [
			{
				id: 'tl-9836-1',
				status: 'New Order',
				note: 'ઓર્ડર નોંધાયો.',
				timestamp: daysAgo(2, 11),
				actor: 'System'
			},
			{
				id: 'tl-9836-2',
				status: 'Delivered',
				note: 'ગ્રાહકને પાર્સલ મળ્યું.',
				timestamp: daysAgo(1, 12),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9835',
		orderNumber: '#ORD-9835',
		createdAt: daysAgo(2, 15),
		updatedAt: daysAgo(2, 16),
		customerId: 'cust-8',
		customerName: 'ભરતભાઈ પ્રજાપતિ',
		mobile: '9687033445',
		address: '101, ક્રિષ્ના પાર્ક, પટેલ કોલોની',
		city: 'જામનગર',
		state: 'ગુજરાત',
		pincode: '361008',
		productId: 'prod-5',
		productName: 'Curvi More મસાજ એલિક્ઝિર',
		productSku: 'CM-OIL-100',
		unitPrice: 890,
		quantity: 2,
		subtotal: 1780,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 1780,
		paymentMethod: 'COD',
		status: 'Delivered',
		notes: 'પ્રોડક્ટ વિશે સારો પ્રતિસાદ મળ્યો.',
		timeline: [
			{
				id: 'tl-9835-1',
				status: 'New Order',
				note: 'ઓર્ડર નોંધાયો.',
				timestamp: daysAgo(2, 15),
				actor: 'System'
			},
			{
				id: 'tl-9835-2',
				status: 'Delivered',
				note: 'સફળતાપૂર્વક ડિલિવર.',
				timestamp: daysAgo(1, 10),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9834',
		orderNumber: '#ORD-9834',
		createdAt: daysAgo(3, 10),
		updatedAt: daysAgo(3, 14),
		customerId: 'cust-9',
		customerName: 'હેતલબેન મોદી',
		mobile: '9898455667',
		address: '9, વિદ્યાનગર રોડ, મોટા બજાર પાસે',
		city: 'આણંદ',
		state: 'ગુજરાત',
		pincode: '388120',
		productId: 'prod-1',
		productName: 'Curvi More કિટ (1 મહિનો)',
		productSku: 'CM-KIT-1M',
		unitPrice: 1250,
		quantity: 1,
		subtotal: 1250,
		discount: 0,
		deliveryCharges: 60,
		grandTotal: 1310,
		paymentMethod: 'COD',
		status: 'Cancelled',
		notes: 'ગ્રાહક બહારગામ હોવાથી ઓર્ડર કેન્સલ કરાવ્યો.',
		timeline: [
			{
				id: 'tl-9834-1',
				status: 'New Order',
				note: 'ઓર્ડર નોંધાયો.',
				timestamp: daysAgo(3, 10),
				actor: 'System'
			},
			{
				id: 'tl-9834-2',
				status: 'Cancelled',
				note: 'ગ્રાહકની વિનંતીથી કેન્સલ.',
				timestamp: daysAgo(3, 14),
				actor: 'સમીર પટેલ'
			}
		]
	},
	{
		id: 'ord-9833',
		orderNumber: '#ORD-9833',
		createdAt: daysAgo(4, 13),
		updatedAt: daysAgo(2, 11),
		customerId: 'cust-10',
		customerName: 'અશ્વિનભાઈ વાઘેલા',
		mobile: '9558077123',
		address: '56, તળાવ ગેટ, એમ.જી. રોડ',
		city: 'જૂનાગઢ',
		state: 'ગુજરાત',
		pincode: '362001',
		productId: 'prod-3',
		productName: 'Curvi More કિટ (3 મહિના)',
		productSku: 'CM-KIT-3M',
		unitPrice: 3750,
		quantity: 1,
		subtotal: 3750,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 3750,
		paymentMethod: 'Card',
		status: 'Delivered',
		notes: 'ઓનલાઈન કાર્ડ પેમેન્ટ.',
		timeline: [
			{
				id: 'tl-9833-1',
				status: 'New Order',
				note: 'ઓર્ડર નોંધાયો.',
				timestamp: daysAgo(4, 13),
				actor: 'System'
			},
			{
				id: 'tl-9833-2',
				status: 'Delivered',
				note: 'ડિલિવરી પૂર્ણ.',
				timestamp: daysAgo(2, 11),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9832',
		orderNumber: '#ORD-9832',
		createdAt: daysAgo(5, 11),
		updatedAt: daysAgo(4, 16),
		customerId: 'cust-1',
		customerName: 'રમેશભાઈ પટેલ',
		mobile: '9876543210',
		address: '12, શિવમ સોસાયટી, કાલાવડ રોડ',
		city: 'રાજકોટ',
		state: 'ગુજરાત',
		pincode: '360005',
		productId: 'prod-4',
		productName: 'Curvi More ગોલ્ડ હર્બલ ડ્રોપ',
		productSku: 'CM-GLD-50',
		unitPrice: 1650,
		quantity: 1,
		subtotal: 1650,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 1650,
		paymentMethod: 'UPI',
		status: 'Delivered',
		notes: 'પૂર્વ ઓર્ડર સફળતાપૂર્વક ડિલિવર.',
		timeline: [
			{
				id: 'tl-9832-1',
				status: 'Delivered',
				note: 'ડિલિવરી પૂર્ણ.',
				timestamp: daysAgo(4, 16),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9831',
		orderNumber: '#ORD-9831',
		createdAt: daysAgo(6, 15),
		updatedAt: daysAgo(5, 10),
		customerId: 'cust-2',
		customerName: 'નિકિતા શાહ',
		mobile: '9428112345',
		address: 'Block B-402, આદિત્ય રેસીડેન્સી, વેસુ',
		city: 'સુરત',
		state: 'ગુજરાત',
		pincode: '395007',
		productId: 'prod-1',
		productName: 'Curvi More કિટ (1 મહિનો)',
		productSku: 'CM-KIT-1M',
		unitPrice: 1250,
		quantity: 2,
		subtotal: 2500,
		discount: 100,
		deliveryCharges: 0,
		grandTotal: 2400,
		paymentMethod: 'UPI',
		status: 'Delivered',
		notes: 'ગિફ્ટ પેકિંગ સાથે.',
		timeline: [
			{
				id: 'tl-9831-1',
				status: 'Delivered',
				note: 'ડિલિવરી પૂર્ણ.',
				timestamp: daysAgo(5, 10),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9830',
		orderNumber: '#ORD-9830',
		createdAt: monthsAgo(1, 18),
		updatedAt: monthsAgo(1, 21),
		customerId: 'cust-5',
		customerName: 'પાયલબેન જોશી',
		mobile: '9909923456',
		address: '7, અલકાપુરી મેઇન રોડ, રેસકોર્સ પાસે',
		city: 'વડોદરા',
		state: 'ગુજરાત',
		pincode: '390007',
		productId: 'prod-3',
		productName: 'Curvi More કિટ (3 મહિના)',
		productSku: 'CM-KIT-3M',
		unitPrice: 3750,
		quantity: 2,
		subtotal: 7500,
		discount: 500,
		deliveryCharges: 0,
		grandTotal: 7000,
		paymentMethod: 'Bank Transfer',
		status: 'Delivered',
		notes: 'ફેમિલી પેક ઓર્ડર.',
		timeline: [
			{
				id: 'tl-9830-1',
				status: 'Delivered',
				note: 'ડિલિવર.',
				timestamp: monthsAgo(1, 21),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9829',
		orderNumber: '#ORD-9829',
		createdAt: monthsAgo(1, 10),
		updatedAt: monthsAgo(1, 12),
		customerId: 'cust-6',
		customerName: 'મહેશભાઈ દેસાઈ',
		mobile: '9825167890',
		address: '204, સૂર્યદીપ એપાર્ટમેન્ટ, વાઘાવાડી રોડ',
		city: 'ભાવનગર',
		state: 'ગુજરાત',
		pincode: '364001',
		productId: 'prod-1',
		productName: 'Curvi More કિટ (1 મહિનો)',
		productSku: 'CM-KIT-1M',
		unitPrice: 1250,
		quantity: 1,
		subtotal: 1250,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 1250,
		paymentMethod: 'COD',
		status: 'Returned',
		notes: 'સરનામું બંધ હોવાથી પાર્સલ પરત આવ્યું.',
		timeline: [
			{
				id: 'tl-9829-1',
				status: 'Returned',
				note: 'RTO - કુરિયર દ્વારા પરત.',
				timestamp: monthsAgo(1, 12),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9828',
		orderNumber: '#ORD-9828',
		createdAt: monthsAgo(2, 16),
		updatedAt: monthsAgo(2, 19),
		customerId: 'cust-8',
		customerName: 'ભરતભાઈ પ્રજાપતિ',
		mobile: '9687033445',
		address: '101, ક્રિષ્ના પાર્ક, પટેલ કોલોની',
		city: 'જામનગર',
		state: 'ગુજરાત',
		pincode: '361008',
		productId: 'prod-3',
		productName: 'Curvi More કિટ (3 મહિના)',
		productSku: 'CM-KIT-3M',
		unitPrice: 3750,
		quantity: 2,
		subtotal: 7500,
		discount: 300,
		deliveryCharges: 0,
		grandTotal: 7200,
		paymentMethod: 'UPI',
		status: 'Delivered',
		notes: 'VIP ગ્રાહક ઓર્ડર.',
		timeline: [
			{
				id: 'tl-9828-1',
				status: 'Delivered',
				note: 'ડિલિવર.',
				timestamp: monthsAgo(2, 19),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9827',
		orderNumber: '#ORD-9827',
		createdAt: monthsAgo(3, 14),
		updatedAt: monthsAgo(3, 17),
		customerId: 'cust-4',
		customerName: 'દિનેશ ઠક્કર',
		mobile: '7016054321',
		address: '18, ગંગા સોસાયટી, કલોલ',
		city: 'કલોલ',
		state: 'ગુજરાત',
		pincode: '382721',
		productId: 'prod-2',
		productName: 'Curvi More કિટ (2 મહિના)',
		productSku: 'CM-KIT-2M',
		unitPrice: 2500,
		quantity: 2,
		subtotal: 5000,
		discount: 200,
		deliveryCharges: 0,
		grandTotal: 4800,
		paymentMethod: 'COD',
		status: 'Delivered',
		notes: 'સમયસર ચુકવણી મળી.',
		timeline: [
			{
				id: 'tl-9827-1',
				status: 'Delivered',
				note: 'ડિલિવર.',
				timestamp: monthsAgo(3, 17),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9826',
		orderNumber: '#ORD-9826',
		createdAt: monthsAgo(4, 12),
		updatedAt: monthsAgo(4, 15),
		customerId: 'cust-7',
		customerName: 'કિરણબેન ચૌધરી',
		mobile: '9724088112',
		address: '33, સરદાર પટેલ નગર, રાધનપુર રોડ',
		city: 'મહેસાણા',
		state: 'ગુજરાત',
		pincode: '384002',
		productId: 'prod-4',
		productName: 'Curvi More ગોલ્ડ હર્બલ ડ્રોપ',
		productSku: 'CM-GLD-50',
		unitPrice: 1650,
		quantity: 3,
		subtotal: 4950,
		discount: 250,
		deliveryCharges: 0,
		grandTotal: 4700,
		paymentMethod: 'UPI',
		status: 'Delivered',
		notes: 'પ્રથમ બલ્ક ઓર્ડર.',
		timeline: [
			{
				id: 'tl-9826-1',
				status: 'Delivered',
				note: 'ડિલિવર.',
				timestamp: monthsAgo(4, 15),
				actor: 'Courier'
			}
		]
	},
	{
		id: 'ord-9825',
		orderNumber: '#ORD-9825',
		createdAt: monthsAgo(5, 19),
		updatedAt: monthsAgo(5, 22),
		customerId: 'cust-10',
		customerName: 'અશ્વિનભાઈ વાઘેલા',
		mobile: '9558077123',
		address: '56, તળાવ ગેટ, એમ.જી. રોડ',
		city: 'જૂનાગઢ',
		state: 'ગુજરાત',
		pincode: '362001',
		productId: 'prod-2',
		productName: 'Curvi More કિટ (2 મહિના)',
		productSku: 'CM-KIT-2M',
		unitPrice: 2500,
		quantity: 1,
		subtotal: 2500,
		discount: 0,
		deliveryCharges: 0,
		grandTotal: 2500,
		paymentMethod: 'COD',
		status: 'Delivered',
		notes: 'ડિલિવરી પૂર્ણ.',
		timeline: [
			{
				id: 'tl-9825-1',
				status: 'Delivered',
				note: 'ડિલિવર.',
				timestamp: monthsAgo(5, 22),
				actor: 'Courier'
			}
		]
	}
];

export const seedNotifications: AppNotification[] = [
	{
		id: 'notif-1',
		title: 'New Order #ORD-9842',
		titleGu: 'નવો ઓર્ડર #ORD-9842',
		message: 'રમેશભાઈ પટેલ placed an order for ₹1,250.',
		messageGu: 'રમેશભાઈ પટેલ તરફથી ₹1,250 નો નવો ઓર્ડર મળ્યો છે.',
		type: 'order',
		read: false,
		createdAt: minsAgo(10),
		orderId: 'ord-9842'
	},
	{
		id: 'notif-2',
		title: 'Low Stock Warning',
		titleGu: 'ઓછા સ્ટોકની ચેતવણી',
		message: 'Curvi More Massage Elixir has only 6 units left.',
		messageGu: 'Curvi More મસાજ એલિક્ઝિર માં માત્ર 6 નંગ સ્ટોક બાકી છે.',
		type: 'stock',
		read: false,
		createdAt: minsAgo(35),
		link: '/products'
	},
	{
		id: 'notif-3',
		title: 'Order Dispatched #ORD-9839',
		titleGu: 'ઓર્ડર ડિસ્પેચ #ORD-9839',
		message: 'દિનેશ ઠક્કર order dispatched via BlueDart.',
		messageGu: 'દિનેશ ઠક્કર નો ઓર્ડર BlueDart દ્વારા ડિસ્પેચ થયો.',
		type: 'dispatch',
		read: true,
		createdAt: minsAgo(40),
		orderId: 'ord-9839'
	}
];
