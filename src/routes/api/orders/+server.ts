import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

// CORS headers - allows your Vercel website to call this local CRM API
const CORS_HEADERS = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
	'Access-Control-Allow-Headers': 'Authorization, Content-Type',
	'Access-Control-Max-Age': '86400'
} as const;

function getSupabaseAdmin() {
	const url = process.env.SUPABASE_URL;
	const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

	if (!url || !serviceRoleKey) {
		throw new Error(
			'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables'
		);
	}

	return createClient(url, serviceRoleKey, {
		auth: { persistSession: false, autoRefreshToken: false }
	});
}

async function authorizeRequest(request: Request) {
	const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
	if (!token) {
		return new Response(JSON.stringify({ success: false, error: 'Authentication required' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
		});
	}

	const supabase = getSupabaseAdmin();
	const { data, error } = await supabase.auth.getUser(token);
	if (error || !data.user) {
		return new Response(JSON.stringify({ success: false, error: 'Invalid session' }), {
			status: 401,
			headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
		});
	}

	if (data.user.app_metadata?.role !== 'Admin') {
		const { data: member, error: memberError } = await supabase
			.from('team_members')
			.select('active')
			.eq('auth_user_id', data.user.id)
			.maybeSingle();
		if (memberError) throw new Error(memberError.message);
		if (!member?.active) {
			return new Response(JSON.stringify({ success: false, error: 'Access denied' }), {
				status: 403,
				headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
			});
		}
	}

	return { supabase };
}

function uid(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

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

export const OPTIONS: RequestHandler = () => {
	return new Response(null, {
		status: 204,
		headers: CORS_HEADERS
	});
};

export const GET: RequestHandler = async ({ request }) => {
	try {
		const authorization = await authorizeRequest(request);
		if (authorization instanceof Response) return authorization;
		const { supabase } = authorization;
		const url = new URL(request.url);
		const leadsOnly = url.searchParams.get('mode') === 'leads';
		const since = url.searchParams.get('since');
		if (since && Number.isNaN(Date.parse(since))) {
			return new Response(JSON.stringify({ success: false, error: 'Invalid sync timestamp' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
			});
		}

		let ordersQuery = supabase.from('orders').select('*');
		if (leadsOnly && since) ordersQuery = ordersQuery.gte('created_at', since);
		const ordersResult = await ordersQuery.order('created_at', { ascending: false });
		if (ordersResult.error) throw new Error(ordersResult.error.message);
		if (leadsOnly) {
			const [customersResult, notificationsResult] = await Promise.all([
				supabase
					.from('customers')
					.select('*')
					.gte('created_at', since ?? '1970-01-01T00:00:00.000Z'),
				supabase
					.from('notifications')
					.select('*')
					.gte('created_at', since ?? '1970-01-01T00:00:00.000Z')
			]);
			if (customersResult.error) throw new Error(customersResult.error.message);
			if (notificationsResult.error) throw new Error(notificationsResult.error.message);
			return new Response(
				JSON.stringify({
					success: true,
					orders: ordersResult.data ?? [],
					customers: customersResult.data ?? [],
					notifications: notificationsResult.data ?? []
				}),
				{
					status: 200,
					headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
				}
			);
		}

		const [customersResult, productsResult, notificationsResult] = await Promise.all([
			supabase.from('customers').select('*').order('created_at', { ascending: false }),
			supabase.from('products').select('*').order('created_at', { ascending: false }),
			supabase
				.from('notifications')
				.select('*')
				.order('created_at', { ascending: false })
				.limit(30)
		]);

		for (const result of [
			customersResult,
			productsResult,
			notificationsResult
		]) {
			if (result.error) {
				throw new Error(result.error.message);
			}
		}

		return new Response(
			JSON.stringify({
				success: true,
				orders: ordersResult.data ?? [],
				customers: customersResult.data ?? [],
				products: productsResult.data ?? [],
				notifications: notificationsResult.data ?? []
			}),
			{
				status: 200,
				headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
			}
		);
	} catch (err) {
		console.error('CRM GET API error:', err);
		return new Response(
			JSON.stringify({
				success: false,
				error: err instanceof Error ? err.message : 'Failed to load CRM data'
			}),
			{
				status: 500,
				headers: { 'Content-Type': 'application/json', ...CORS_HEADERS }
			}
		);
	}
};

export const DELETE: RequestHandler = async ({ request }) => {
	try {
		const authorization = await authorizeRequest(request);
		if (authorization instanceof Response) return authorization;
		const { supabase } = authorization;

		const body = await request.json();
		const orderId = typeof body.id === 'string' ? body.id.trim() : '';
		if (!orderId) {
			return new Response(JSON.stringify({ success: false, error: 'Order ID is required' }), {
				status: 400,
				headers: { 'Content-Type': 'application/json' }
			});
		}

		const { data, error } = await supabase
			.from('orders')
			.delete()
			.eq('id', orderId)
			.select('id')
			.maybeSingle();
		if (error) throw new Error(error.message);
		if (!data) {
			return new Response(JSON.stringify({ success: false, error: 'Order not found' }), {
				status: 404,
				headers: { 'Content-Type': 'application/json' }
			});
		}

		return new Response(JSON.stringify({ success: true }), {
			status: 200,
			headers: { 'Content-Type': 'application/json' }
		});
	} catch (err) {
		console.error('CRM order delete API error:', err);
		return new Response(
			JSON.stringify({
				success: false,
				error: err instanceof Error ? err.message : 'Failed to delete order'
			}),
			{
				status: 500,
				headers: { 'Content-Type': 'application/json' }
			}
		);
	}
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

		const input: WebsiteOrderInput = parsed.data;
		const supabase = getSupabaseAdmin();
		const mobile = input.mobile.replace(/\D/g, '');
		const alternateMobile = input.alternateMobile?.replace(/\D/g, '') || null;
		const subtotal = Math.max(0, input.unitPrice * input.quantity);
		const discount = Math.min(subtotal, Math.max(0, input.discount));
		const deliveryCharges = Math.max(0, input.deliveryCharges);
		const grandTotal = Math.max(0, subtotal - discount + deliveryCharges);
		const now = new Date().toISOString();

		const { data: existingCustomer } = await supabase
			.from('customers')
			.select('id')
			.eq('mobile', mobile)
			.limit(1)
			.maybeSingle();

		const customerId = existingCustomer?.id ?? uid('cust');

		let customerError: { message: string } | null = null;

		if (existingCustomer) {
			const { error } = await supabase.from('customers').upsert({
				id: customerId,
				name: input.customerName.trim(),
				mobile,
				alternate_mobile: alternateMobile,
				address: input.address.trim(),
				city: input.city.trim(),
				state: input.state.trim(),
				pincode: input.pincode.trim()
			}, { onConflict: 'id' });
			customerError = error;
		} else {
			const { error } = await supabase.from('customers').upsert({
				id: customerId,
				name: input.customerName.trim(),
				mobile,
				alternate_mobile: alternateMobile,
				address: input.address.trim(),
				city: input.city.trim(),
				state: input.state.trim(),
				pincode: input.pincode.trim(),
				created_at: now
			}, { onConflict: 'id' });
			customerError = error;
		}


		if (customerError) {
			throw new Error(`Customer save failed: ${customerError.message}`);
		}

		const { data: ordersForNumber } = await supabase
			.from('orders')
			.select('order_number')
			.order('created_at', { ascending: false })
			.limit(100);

		let maxNumber = 9842;
		for (const order of ordersForNumber ?? []) {
			const match = order.order_number?.match(/(\d+)$/);
			if (match) {
				maxNumber = Math.max(maxNumber, Number.parseInt(match[1], 10));
			}
		}
		const orderNumber = `#ORD-${maxNumber + 1}`;
		const orderId = uid('ord');

		const { data: product } = await supabase
			.from('products')
			.select('id,name,name_gu,sku,stock')
			.eq('id', input.productId)
			.maybeSingle();

		const { error: orderError } = await supabase.from('orders').insert({
			id: orderId,
			order_number: orderNumber,
			customer_id: customerId,
			customer_name: input.customerName.trim(),
			mobile,
			alternate_mobile: alternateMobile,
			address: input.address.trim(),
			city: input.city.trim(),
			state: input.state.trim(),
			pincode: input.pincode.trim(),
			product_id: input.productId,
			product_name: product?.name ?? 'Custom Product',
			product_sku: product?.sku ?? 'CUSTOM',
			unit_price: input.unitPrice,
			quantity: input.quantity,
			subtotal,
			discount,
			delivery_charges: deliveryCharges,
			grand_total: grandTotal,
			payment_method: input.paymentMethod,
			status: input.status,
			notes: input.notes?.trim() || '',
			created_at: now,
			updated_at: now
		});

		if (orderError) {
			throw new Error(`Order save failed: ${orderError.message}`);
		}

		if (product) {
			await supabase
				.from('products')
				.update({ stock: Math.max(0, (product.stock ?? 0) - input.quantity) })
				.eq('id', input.productId);
		}

		await supabase.from('notifications').insert({
			id: uid('notif'),
			title: `New Order ${orderNumber}`,
			title_gu: `નવો ઓર્ડર ${orderNumber}`,
			message: `${input.customerName.trim()} placed an order of ${grandTotal}.`,
			message_gu: `${input.customerName.trim()} તરફથી નવો ઓર્ડર મળ્યો છે.`,
			type: 'order',
			read: false,
			order_id: orderId,
			created_at: now
		});

		return new Response(
			JSON.stringify({
				success: true,
				message: 'Order created successfully in CRM',
				order: {
					id: orderId,
					orderNumber,
					customerName: input.customerName.trim(),
					mobile,
					grandTotal,
					status: input.status,
					createdAt: now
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