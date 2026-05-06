import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

/**
 * GET - Fetch history for a specific feature
 *
 * Query params:
 *   featureId: string - The feature ID to get history for
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is super user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (user?.role !== 'SUPER_USER') {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const featureId = searchParams.get('featureId')

    if (!featureId) {
      return NextResponse.json(
        { success: false, error: 'featureId is required' },
        { status: 400 }
      )
    }

    // Fetch history for this feature, ordered by most recent first
    const history = await prisma.featureHistory.findMany({
      where: { featureId },
      orderBy: { createdAt: 'desc' },
      take: 50 // Limit to last 50 entries
    })

    return NextResponse.json({
      success: true,
      data: history
    })
  } catch (error) {
    console.error('Error fetching feature history:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch history' },
      { status: 500 }
    )
  }
}
