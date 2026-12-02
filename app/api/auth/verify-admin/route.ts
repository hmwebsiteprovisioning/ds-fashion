import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminAccess, verifyAdminRequest } from '@/lib/auth-admin'

export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAdminRequest(request)
    if (!auth.ok) return auth.response
    const { userId } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required' },
        { status: 400 }
      )
    }

    const { isAdmin, user } = await verifyAdminAccess(userId)

    return NextResponse.json({
      isAdmin,
      user
    })

  } catch (error) {
    console.error('Admin verification error:', error)
    return NextResponse.json(
      { error: 'Verification failed' },
      { status: 500 }
    )
  }
}









