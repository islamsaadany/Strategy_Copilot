import { NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * POST /api/user/dismiss-2fa-tip
 * Permanently dismiss the 2FA security tip
 */
export async function POST() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    try {
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorTipDismissed: true,
          twoFactorTipDismissedAt: new Date(),
        },
      })
    } catch {
      // Column doesn't exist yet - that's fine, tip won't show anyway
    }

    return NextResponse.json({
      success: true,
      message: '2FA tip dismissed',
    })
  } catch (error) {
    console.error('Failed to dismiss 2FA tip:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
