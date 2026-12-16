import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';

function getSupabaseAdmin() {
	const url = process.env.SUPABASE_URL;
	const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
	if (!url || !serviceRoleKey) throw new Error('Missing Supabase server credentials');
	return createClient(url, serviceRoleKey, {
		auth: { persistSession: false, autoRefreshToken: false }
	});
}

async function authorize(request: Request) {
	const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();
	if (!token) return null;
	const supabase = getSupabaseAdmin();
	const { data, error } = await supabase.auth.getUser(token);
	if (error || !data.user) return null;
	if (data.user.app_metadata?.role === 'Admin') return { allowed: true, supabase };
	const { data: member } = await supabase
		.from('team_members')
		.select('role,active')
		.eq('auth_user_id', data.user.id)
		.maybeSingle();
	if (!member?.active || member.role === 'Staff') return null;
	return { allowed: true, supabase };
}

export const GET: RequestHandler = async ({ request }) => {
	const auth = await authorize(request);
	if (!auth) return new Response(JSON.stringify({ success: false }), { status: 401 });
	const { data, error } = await auth.supabase
		.from('team_members')
		.select('id,name,username,role,active,created_at')
		.order('created_at', { ascending: false });
	if (error) return new Response(JSON.stringify({ success: false, error: error.message }), { status: 500 });
	return new Response(JSON.stringify({ success: true, team: data ?? [] }));
};

export const POST: RequestHandler = async ({ request }) => {
	const auth = await authorize(request);
	if (!auth) return new Response(JSON.stringify({ success: false }), { status: 401 });
	const body = await request.json();
	const name = String(body.name ?? '').trim();
	const username = String(body.username ?? '').trim().toLowerCase();
	const password = String(body.password ?? '');
	const role = String(body.role ?? 'Staff');
	if (!name || !username || !password || !['Admin', 'Manager', 'Staff'].includes(role)) {
		return new Response(JSON.stringify({ success: false }), { status: 400 });
	}
	const email = `${username}@femora.local`;
	const { data: created, error: authError } = await auth.supabase.auth.admin.createUser({
		email,
		password,
		email_confirm: true,
		app_metadata: { role },
		user_metadata: { name }
	});
	if (authError || !created.user) {
		return new Response(JSON.stringify({ success: false, error: authError?.message }), { status: 400 });
	}
	const { error } = await auth.supabase.from('team_members').insert({
		auth_user_id: created.user.id,
		name,
		username,
		role,
		active: true
	});
	if (error) {
		await auth.supabase.auth.admin.deleteUser(created.user.id);
		return new Response(JSON.stringify({ success: false, error: error.message }), { status: 400 });
	}
	return new Response(JSON.stringify({ success: true }), { status: 201 });
};

export const PATCH: RequestHandler = async ({ request }) => {
	const auth = await authorize(request);
	if (!auth) return new Response(JSON.stringify({ success: false }), { status: 401 });
	const body = await request.json();
	const id = String(body.id ?? '');
	if (!id) return new Response(JSON.stringify({ success: false }), { status: 400 });

	const { data: member, error: memberError } = await auth.supabase
		.from('team_members')
		.select('auth_user_id')
		.eq('id', id)
		.maybeSingle();
	if (memberError || !member) {
		return new Response(JSON.stringify({ success: false, error: memberError?.message }), { status: 404 });
	}

	const name = body.name === undefined ? undefined : String(body.name).trim();
	const username = body.username === undefined ? undefined : String(body.username).trim().toLowerCase();
	const role = body.role === undefined ? undefined : String(body.role);
	const active = body.active === undefined ? undefined : Boolean(body.active);
	const password = body.password === undefined ? undefined : String(body.password);

	if (name === '' || username === '' || !password && body.password !== undefined) {
		return new Response(JSON.stringify({ success: false }), { status: 400 });
	}
	if (role && !['Admin', 'Manager', 'Staff'].includes(role)) {
		return new Response(JSON.stringify({ success: false }), { status: 400 });
	}

	if (password) {
		const { error } = await auth.supabase.auth.admin.updateUserById(member.auth_user_id, {
			password
		});
		if (error) return new Response(JSON.stringify({ success: false, error: error.message }), { status: 400 });
	}
	if (username) {
		const { error } = await auth.supabase.auth.admin.updateUserById(member.auth_user_id, {
			email: `${username}@femora.local`
		});
		if (error) return new Response(JSON.stringify({ success: false, error: error.message }), { status: 400 });
	}

	const updates: Record<string, unknown> = {};
	if (name !== undefined) updates.name = name;
	if (username !== undefined) updates.username = username;
	if (role !== undefined) updates.role = role;
	if (active !== undefined) updates.active = active;
	if (Object.keys(updates).length > 0) {
		const { error } = await auth.supabase.from('team_members').update(updates).eq('id', id);
		if (error) return new Response(JSON.stringify({ success: false, error: error.message }), { status: 400 });
	}
	if (role) {
		const { error } = await auth.supabase.auth.admin.updateUserById(member.auth_user_id, {
			app_metadata: { role }
		});
		if (error) return new Response(JSON.stringify({ success: false, error: error.message }), { status: 400 });
	}
	return new Response(JSON.stringify({ success: true }));
};

export const DELETE: RequestHandler = async ({ request }) => {
	const auth = await authorize(request);
	if (!auth) return new Response(JSON.stringify({ success: false }), { status: 401 });
	const body = await request.json();
	const id = String(body.id ?? '');
	if (!id) return new Response(JSON.stringify({ success: false }), { status: 400 });
	const { data: member, error } = await auth.supabase
		.from('team_members')
		.select('auth_user_id')
		.eq('id', id)
		.maybeSingle();
	if (error || !member) {
		return new Response(JSON.stringify({ success: false, error: error?.message }), { status: 404 });
	}
	const { error: deleteError } = await auth.supabase.from('team_members').delete().eq('id', id);
	if (deleteError) {
		return new Response(JSON.stringify({ success: false, error: deleteError.message }), { status: 400 });
	}
	const { error: authError } = await auth.supabase.auth.admin.deleteUser(member.auth_user_id);
	if (authError) return new Response(JSON.stringify({ success: false, error: authError.message }), { status: 400 });
	return new Response(JSON.stringify({ success: true }));
};
