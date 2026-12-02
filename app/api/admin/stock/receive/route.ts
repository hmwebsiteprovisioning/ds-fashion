export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth-admin';
import { adjustVariantQuantityByDelta } from '@/lib/admin-order-stock';

/**
 * Register incoming stock (заприхождаване) for an existing variant.
 */
export async function POST(request: NextRequest) {
  const __adminAuth = await verifyAdminRequest(request);
  if (!__adminAuth.ok) return __adminAuth.response;
  try {
    const body = await request.json();
    const { productVariantId, quantity, note } = body as {
      productVariantId?: string;
      quantity?: number;
      note?: string;
    };

    if (!productVariantId || !quantity || quantity <= 0) {
      return NextResponse.json(
        { success: false, error: 'Невалидни данни: вариант и положително количество са задължителни.' },
        { status: 400 }
      );
    }

    const res = await adjustVariantQuantityByDelta({
      productvariantid: productVariantId,
      delta: quantity,
      movement_type: 'stock_in',
      note: note?.trim() || null,
      allowNegative: true,
    });

    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: res.error || 'Грешка при заприхождаване' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, newQuantity: res.newQuantity });
  } catch (e) {
    console.error('stock receive:', e);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
