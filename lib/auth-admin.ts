import 'server-only';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabaseAdmin } from '@/lib/supabase/admin';

export interface AdminUser {
  id: string;
  email: string;
  role: 'admin' | 'customer';
  fullName?: string;
}

// Server-side function to verify admin access via profiles table
export async function verifyAdminAccess(userId: string): Promise<{ isAdmin: boolean; user?: AdminUser }> {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('id, email, role')
      .eq('id', userId)
      .single();

    if (error || !profile) {
      return { isAdmin: false };
    }

    const isAdmin = profile.role === 'admin';

    return {
      isAdmin,
      user: {
        id: profile.id,
        email: profile.email || '',
        role: profile.role,
        fullName: profile.email?.split('@')[0],
      },
    };
  } catch (error) {
    console.error('Admin verification error:', error);
    return { isAdmin: false };
  }
}

function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

async function resolveUserFromTokenOrRefresh(
  accessToken: string | null,
  refreshToken: string | null
) {
  if (accessToken) {
    const { data, error } = await supabaseAdmin.auth.getUser(accessToken);
    if (!error && data.user) {
      return data.user;
    }
  }

  // Fallback: if access token cookie expired, try refreshing with sb-refresh-token cookie
  if (refreshToken && process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const anonClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    const { data, error } = await anonClient.auth.refreshSession({ refresh_token: refreshToken });
    if (!error && data.user) {
      return data.user;
    }
  }

  return null;
}

/**
 * Server-side function to require a verified admin user on an incoming API request.
 * Accepts either `Authorization: Bearer <jwt>` or the HTTP-only `sb-access-token` cookie
 * (with transparent refresh fallback via `sb-refresh-token`).
 */
export async function requireAdmin(request: Request): Promise<AdminUser> {
  const authHeader = request.headers.get('authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7).trim() : null;

  const cookies = parseCookieHeader(request.headers.get('cookie'));
  const cookieAccessToken = cookies['sb-access-token'] || null;
  const cookieRefreshToken = cookies['sb-refresh-token'] || null;

  const accessToken = bearerToken || cookieAccessToken;
  if (!accessToken && !cookieRefreshToken) {
    throw new Error('Authentication required');
  }

  const user = await resolveUserFromTokenOrRefresh(accessToken, cookieRefreshToken);
  if (!user) {
    throw new Error('Invalid or expired session');
  }

  const { isAdmin, user: adminUser } = await verifyAdminAccess(user.id);
  if (!isAdmin || !adminUser) {
    throw new Error('Admin access required');
  }

  return adminUser;
}

/**
 * Ergonomic guard for Next.js API route handlers.
 */
export async function verifyAdminRequest(
  request: Request
): Promise<{ ok: true; admin: AdminUser } | { ok: false; response: NextResponse }> {
  try {
    const admin = await requireAdmin(request);
    return { ok: true, admin };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unauthorized';
    const status = message === 'Admin access required' ? 403 : 401;
    return {
      ok: false,
      response: NextResponse.json({ success: false, error: message }, { status }),
    };
  }
}
