import 'server-only';

import type { NextRequest } from 'next/server';

import { requireAdmin } from '@/lib/auth-admin';

/** True when the request carries a valid admin Bearer token or HTTP-only admin session cookie. */
export async function isVerifiedAdminRequest(request: NextRequest): Promise<boolean> {
  try {
    await requireAdmin(request);
    return true;
  } catch {
    return false;
  }
}
