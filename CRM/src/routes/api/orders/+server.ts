import type { RequestHandler } from './$types';
import { crmStore, type OrderInput } from '#lib/stores/crmStore.svelte';
import type { PaymentMethod, OrderStatus } from '#lib/types/crm';
import { z } from 'zod';

// CORS headers - allows your Vercel website to call this local CRM API
const CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type',
	'Access-Control-Max-Age': '86400'
} as const;

// Validation schema for incoming order data from website
const orderSchema = z.object({
	customerName: z.string().min(2, 'Customer name is required'),
	mobile: z.string().min(10, 'Valid mobile number is required'),
	alternateMobile: z.string().optional().default(''),
	address: z.string().min(5, 'Full address is required'),
	city: z.string().min(1, 'City is required'),
	state: z.string().min(1, 'State is required'),
	pincode: z.string().min(6, 'Valid pincode is required'),
	productId: z.string().min(1, 'Product is required'),
	unitPrice: z.number().positive('Price must be greater than 0'),
	quantity: z.number().int().positive('Quantity must be at least 1'),
	discount: z.number().min(0).default(0),
	deliveryCharges: z.number().min(0).default(0),
	paymentMethod: z.enum(['COD', 'UPI', 'Bank Transfer', 'Card']).default('COD'),
	status: z.enum([
		'New Order',
		'Confirmed',
		'Processing',
		'Dispatched',
		'Delivered',
		'Cancelled',
		'Returned'
	]).default('New Order'),
	notes: z.string().optional().default('')
});

type WebsiteOrderInput = z.infer<typeof orderSchema>;

function mapWebsiteInputToOrderInput(input: WebsiteOrderInput): OrderInput {
	return {
		customerName: input.customerName.trim(),
		mobile: input.mobile.replace(/\D/g, ''),
		alternateMobile: input.alternateMobile?.replace(/\D/g, '') || undefined,
		address: input.address.trim(),
		city: input.city.trim(),
		state: input.state.trim(),
		pincode: input.pincode.trim(),
		productId: input.productId,
		unitPrice: input.unitPrice,
		quantity: input.quantity,
		discount: input.discount,
		deliveryCharges: input.deliveryCharges,
		paymentMethod: input.paymentMethod as PaymentMethod,
		status: input.status as OrderStatus,
		notes: input.notes?.trim() || ''
	};
}

export const OPTIONS: RequestHandler = () => {
	return new Response(null, {
		status: 204,
		headers: CORS_HEADERS
	});
};

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();

		// Validate incoming data
		const parsed = orderSchema.safeParse(body);
		if (!parsed.success) {
			return new Response(
				JSON.stringify({
					success: false,
					error: 'Validation failed',
					details: parsed.error.flatten().fieldErrors
				}),
				{
					status: 400,
					headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
				}
			);
		}

		const orderInput = mapWebsiteInputToOrderInput(parsed.data);

		// Create order in CRM (this saves to localStorage, updates customer, stock, notifications)
		const newOrder = crmStore.createOrder(orderInput);

		return new Response(
			JSON.stringify({
				success: true,
				message: 'Order created successfully in CRM',
				order: {
					id: newOrder.id,
					orderNumber: newOrder.orderNumber,
					customerName: newOrder.customerName,
					mobile: newOrder.mobile,
					grandTotal: newOrder.grandTotal,
					status: newOrder.status,
					createdAt: newOrder.createdAt
				}
			}),
			{
				status: 201,
				headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
			}
		);
	} catch (err) {
		console.error('CRM API error:', err);
		return new Response(
			JSON.stringify({
				success: false,
				error: 'Internal server error',
				message: err instanceof Error ? err.message : 'Unknown error'
			}),
			{
				status: 500,
				headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
			}
		);
	}
};