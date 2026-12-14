import { z } from 'zod';

const indianMobileRegex = /^[6-9]\d{9}$/;
const pincodeRegex = /^\d{6}$/;

export const orderFormSchema = z.object({
	customerName: z.string().trim().min(2, 'val_customer_name_min').max(80),
	mobile: z
		.string()
		.trim()
		.transform((v) => v.replace(/\D/g, '').slice(-10))
		.refine((v) => indianMobileRegex.test(v), 'val_mobile_invalid'),
	alternateMobile: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v.replace(/\D/g, '') : ''))
		.refine((v) => v === '' || indianMobileRegex.test(v.slice(-10)), 'val_alt_mobile_invalid'),
	address: z.string().trim().min(5, 'val_address_min').max(250),
	city: z.string().trim().min(2, 'val_city_min').max(60),
	state: z.string().trim().min(2, 'val_state_min').max(60),
	pincode: z
		.string()
		.trim()
		.refine((v) => pincodeRegex.test(v), 'val_pincode_invalid'),
	productId: z.string().trim().min(1, 'val_product_required'),
	unitPrice: z.coerce.number().min(1, 'val_price_min'),
	quantity: z.coerce.number().int().min(1, 'val_qty_min').max(999),
	discount: z.coerce.number().min(0, 'val_discount_min'),
	deliveryCharges: z.coerce.number().min(0, 'val_delivery_min'),
	paymentMethod: z.enum(['COD', 'UPI', 'Bank Transfer', 'Card']),
	status: z.enum([
		'New Order',
		'Confirmed',
		'Processing',
		'Dispatched',
		'Delivered',
		'Cancelled',
		'Returned'
	]),
	notes: z.string().trim().max(500).optional().default('')
});

export const customerFormSchema = z.object({
	name: z.string().trim().min(2, 'val_customer_name_min').max(80),
	mobile: z
		.string()
		.trim()
		.transform((v) => v.replace(/\D/g, '').slice(-10))
		.refine((v) => indianMobileRegex.test(v), 'val_mobile_invalid'),
	alternateMobile: z
		.string()
		.trim()
		.optional()
		.transform((v) => (v ? v.replace(/\D/g, '') : ''))
		.refine((v) => v === '' || indianMobileRegex.test(v.slice(-10)), 'val_alt_mobile_invalid'),
	address: z.string().trim().min(5, 'val_address_min').max(250),
	city: z.string().trim().min(2, 'val_city_min').max(60),
	state: z.string().trim().min(2, 'val_state_min').max(60),
	pincode: z
		.string()
		.trim()
		.refine((v) => pincodeRegex.test(v), 'val_pincode_invalid'),
	notes: z.string().trim().max(400).optional().default('')
});

export const productFormSchema = z.object({
	name: z.string().trim().min(2, 'val_product_name_min').max(100),
	nameGu: z.string().trim().min(2, 'val_product_name_min').max(100),
	sku: z.string().trim().min(2, 'val_sku_min').max(40),
	price: z.coerce.number().min(1, 'val_price_min'),
	stock: z.coerce.number().int().min(0, 'val_stock_min'),
	courseLabel: z.string().trim().min(1, 'val_course_required').max(60),
	description: z.string().trim().min(4, 'val_description_min').max(500),
	image: z.string().trim().optional().default(''),
	status: z.enum(['Active', 'Inactive'])
});

export const settingsFormSchema = z.object({
	companyName: z.string().trim().min(2, 'val_required'),
	companyTagline: z.string().trim().min(2, 'val_required'),
	companyPhone: z.string().trim().min(10, 'val_mobile_invalid'),
	companyEmail: z.string().trim().email('val_email_invalid'),
	companyGstin: z.string().trim().max(20),
	companyAddress: z.string().trim().min(4, 'val_address_min'),
	companyCity: z.string().trim().min(2, 'val_city_min'),
	companyState: z.string().trim().min(2, 'val_state_min'),
	companyPincode: z.string().trim().refine((v) => pincodeRegex.test(v), 'val_pincode_invalid'),
	adminName: z.string().trim().min(2, 'val_required'),
	adminRole: z.string().trim().min(2, 'val_required'),
	adminEmail: z.string().trim().email('val_email_invalid'),
	adminPhone: z.string().trim().min(10, 'val_mobile_invalid'),
	defaultDeliveryCharges: z.coerce.number().min(0),
	freeDeliveryAbove: z.coerce.number().min(0),
	orderPrefix: z.string().trim().min(1).max(10),
	lowStockThreshold: z.coerce.number().int().min(1).max(500),
	whatsappCountryCode: z.string().trim().min(1).max(5),
	whatsappTemplate: z.string().trim().min(5, 'val_required')
});
