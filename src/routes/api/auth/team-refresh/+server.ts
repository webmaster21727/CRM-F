import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';

function getSupabasePublic() {
	const url = process.env.SUPABASE_URL;
	const anonKey =
		process.env.SUPABASE_ANON_KEY ??
		process.env.SUPABASE_PUBLISHABLE_KEY ??
		process.env.SUPABASE_KEY;

	if (!url || !anonKey) return null;

	return createClient(url, anonKey, {
		auth: { persistSession: false, autoRefreshToken: false }
	});
}

export const POST: RequestHandler = async ({ request }) => {
	try {
		const body = await request.json();
		const refreshToken = String(body.refreshToken ?? '').trim();
		if (!refreshToken) {
			return new Response(JSON.stringify({ success: false, error: 'Refresh token required' }), {
				status: 400
			});
		}

		const supabase = getSupabasePublic();
		if (!supabase) {
			return new Response(JSON.stringify({ success: false, error: 'Supabase auth is not configured' }), {
				status: 503
			});
		}

		const { data, error } = await supabase.auth.refreshSession({
			refresh_token: refreshToken
		});
		if (error || !data.session || !data.user) {
			return new Response(JSON.stringify({ success: false, error: 'Session expired; sign in again' }), {
				status: 401
			});
		}

		const { data: member, error: memberError } = await supabase
			.from('team_members')
			.select('name,role,active')
			.eq('auth_user_id', data.user.id)
			.maybeSingle();
		if (memberError) throw new Error(memberError.message);

		let identity: { name: string; role: string } | null = null;
		if (member?.active) {
			identity = { name: member.name, role: member.role };
		} else if (data.user.app_metadata?.role === 'Admin') {
			identity = {
				name: String(data.user.user_metadata?.name ?? 'Admin'),
				role: 'Admin'
			};
		}
		if (!identity) {
			return new Response(JSON.stringify({ success: false, error: 'Account is inactive' }), {
				status: 403
			});
		}

		return new Response(
			JSON.stringify({
				success: true,
				accessToken: data.session.access_token,
				refreshToken: data.session.refresh_token,
				member: identity
			}),
			{
				status: 200,
				headers: { 'Cache-Control': 'no-store', 'Content-Type': 'application/json' }
			}
		);
	} catch (error) {
		console.error('Team session refresh failed:', error);
		return new Response(
			JSON.stringify({
				success: false,
				error: error instanceof Error ? error.message : 'Session refresh failed'
			}),
			{ status: 500, headers: { 'Content-Type': 'application/json' } }
		);
	}
};
