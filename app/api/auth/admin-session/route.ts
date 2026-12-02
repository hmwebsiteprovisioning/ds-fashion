import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { verifyAdminAccess } from '@/lib/auth-admin';

/**
 * POST /api/auth/admin-session
 * Syncs a verified admin Supabase session into HTTP-only cookies (path: '/')
 * so all admin API calls automatically carry verified server-side credentials.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const accessToken = typeof body?.access_token === 'string' ? body.access_token : null;
    const refreshToken = typeof body?.refresh_token === 'string' ? body.refresh_token : null;

    if (!accessToken) {
      return NextResponse.json({ success: false, error: 'Missing access token' }, { status: 400 });
    }

    const { data: { user }, error } = await supabaseAdmin.auth.getUser(accessToken);
    if (error || !user) {
      return NextResponse.json({ success: false, error: 'Invalid token' }, { status: 401 });
    }

    const { isAdmin } = await verifyAdminAccess(user.id);
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: 'Admin access required' }, { status: 403 });
    }

    const response = NextResponse.json({ success: true });
    response.cookies.set('sb-access-token', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    if (refreshToken) {
      response.cookies.set('sb-refresh-token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return response;
  } catch (error) {
    console.error('Admin session sync error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/auth/admin-session
 * Clears HTTP-only admin session cookies on logout.
 */
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('sb-access-token', '', { httpOnly: true, path: '/', maxAge: 0 });
  response.cookies.set('sb-refresh-token', '', { httpOnly: true, path: '/', maxAge: 0 });
  return response;
}
