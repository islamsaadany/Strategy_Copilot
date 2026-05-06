import { NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * GET /api/admin/pending-count
 * Get count of users pending approval (for notification badge)
 */
export async function GET() {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPER_USER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const pendingCount = await prisma.user.count({
      where: {
        status: 'VERIFIED',
      },
    })

    return NextResponse.json({ pendingCount })
  } catch (error) {
    console.error('Failed to get pending count:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
