import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * POST /api/user/two-factor
 * Toggle two-factor authentication for the current user
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { enabled } = body

    if (typeof enabled !== 'boolean') {
      return NextResponse.json({ error: 'Invalid request: enabled must be a boolean' }, { status: 400 })
    }

    // Try to update user's 2FA setting (may fail if columns don't exist)
    try {
      await prisma.user.update({
        where: { id: session.user.id },
        data: {
          twoFactorEnabled: enabled,
          // Also dismiss the 2FA tip when enabling
          ...(enabled ? {
            twoFactorTipDismissed: true,
            twoFactorTipDismissedAt: new Date(),
          } : {}),
        },
      })

      // If disabling 2FA, remove all trusted devices for this user
      if (!enabled) {
        try {
          await prisma.trustedDevice.deleteMany({
            where: { userId: session.user.id },
          })
        } catch {
          // TrustedDevice table may not exist yet
        }
      }

      return NextResponse.json({
        success: true,
        data: { twoFactorEnabled: enabled },
      })
    } catch (dbError) {
      // Columns don't exist yet - migration hasn't run
      console.error('2FA columns not found:', dbError)
      return NextResponse.json({
        error: '2FA feature not available yet. Database migration required.',
        migrationRequired: true,
      }, { status: 503 })
    }
  } catch (error) {
    console.error('Failed to update 2FA setting:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/user/two-factor
 * Get current 2FA status
 */
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Try to get 2FA fields (may not exist if migration hasn't run)
    try {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          twoFactorEnabled: true,
          twoFactorTipDismissed: true,
        },
      })

      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }

      return NextResponse.json({
        success: true,
        data: user,
      })
    } catch {
      // Columns don't exist yet - return defaults
      return NextResponse.json({
        success: true,
        data: {
          twoFactorEnabled: false,
          twoFactorTipDismissed: true, // Hide the tip if migration hasn't run
        },
      })
    }
  } catch (error) {
    console.error('Failed to get 2FA status:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
