import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';

function getSupabasePublic() {
	const url = process.env.SUPABASE_URL;
	const anonKey =
		process.env.SUPABASE_ANON_KEY ??
		process.env.SUPABASE_PUBLISHABLE_KEY ??
		process.env.SUPABASE_KEY;

	if (!url || !anonKey) {
		return null;
	}

	return createClient(url, anonKey, {
		auth: { persistSession: false, autoRefreshToken: false }
	});
}

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const username = String(body.username ?? '').trim().toLowerCase();
		const password = String(body.password ?? '');
		if (!username || !password) {
			return new Response(JSON.stringify({ success: false, error: 'Invalid credentials' }), {
				status: 400
			});
		}

		const supabase = getSupabasePublic();
		if (!supabase) {
			return new Response(JSON.stringify({ success: false, error: 'Supabase auth is not configured' }), {
				status: 503
			});
		}
		const { data, error } = await supabase.auth.signInWithPassword({
			email: `${username}@femora.local`,
			password
		});
		if (error || !data.session || !data.user) {
			return new Response(JSON.stringify({ success: false, error: 'Invalid credentials' }), {
				status: 401
			});
		}

		const { data: member } = await supabase
			.from('team_members')
			.select('id,name,username,role,active')
			.eq('auth_user_id', data.user.id)
			.maybeSingle();

		if (member && member.active) {
			return new Response(
				JSON.stringify({
					success: true,
					accessToken: data.session.access_token,
					refreshToken: data.session.refresh_token,
					member: {
						name: member.name,
						role: member.role
					}
				}),
				{ headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' } }
			);
		}

		const appRole = String(data.user.app_metadata?.role ?? '');
		if (appRole === 'Admin') {
			return new Response(
				JSON.stringify({
					success: true,
					accessToken: data.session.access_token,
					refreshToken: data.session.refresh_token,
					member: {
						name: String(data.user.user_metadata?.name ?? 'Admin'),
						role: 'Admin'
					}
				}),
				{ headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' } }
			);
		}

		return new Response(JSON.stringify({ success: false, error: 'Account is inactive' }), {
			status: 403
		});
	} catch (error) {
		console.error('Team login failed:', error);
		return new Response(JSON.stringify({ success: false, error: 'Login unavailable' }), {
			status: 500
		});
	}
};
