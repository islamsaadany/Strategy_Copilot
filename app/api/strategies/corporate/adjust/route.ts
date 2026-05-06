import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { logActivity } from '@/lib/activity/logActivity'

/**
 * POST /api/strategies/corporate/adjust
 * Update the latest corporate strategy iteration with user-adjusted IFE/EFE scores.
 * Called when the user adjusts sliders in the guided copilot and confirms.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const body = await request.json()
    const { projectId, ifeScore, efeScore, selectedZone } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (typeof ifeScore !== 'number' || typeof efeScore !== 'number') {
      return errorResponse('ifeScore and efeScore are required as numbers')
    }

    // Find the latest corporate strategy iteration
    const latestIteration = await prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestIteration) {
      return errorResponse('No corporate strategy iteration found to adjust')
    }

    // Derive zone from scores if not provided
    let zone = selectedZone
    if (!zone) {
      const ifeLevel = ifeScore >= 3.0 ? 'strong' : ifeScore >= 2.0 ? 'average' : 'weak'
      const efeLevel = efeScore >= 3.0 ? 'high' : efeScore >= 2.0 ? 'medium' : 'low'
      const zoneMap: Record<string, string> = {
        'strong-high': 'grow_build',
        'average-high': 'grow_build',
        'weak-high': 'hold_maintain',
        'strong-medium': 'grow_build',
        'average-medium': 'hold_maintain',
        'weak-medium': 'harvest_divest',
        'strong-low': 'hold_maintain',
        'average-low': 'harvest_divest',
        'weak-low': 'harvest_divest',
      }
      zone = zoneMap[`${ifeLevel}-${efeLevel}`] || 'hold_maintain'
    }

    // Update the iteration
    const updated = await prisma.corporateStrategyIteration.update({
      where: { id: latestIteration.id },
      data: {
        ifeScore,
        efeScore,
        selectedZone: zone,
      },
    })

    // Log activity
    await logActivity({
      projectId,
      userId: session.user.id,
      action: 'updated',
      targetType: 'strategy',
      targetId: updated.id,
      targetName: 'Corporate Strategy (Adjusted)',
      details: {
        ifeScore,
        efeScore,
        selectedZone: zone,
        mode: 'guided-adjust',
      },
    })

    return successResponse({
      id: updated.id,
      ifeScore,
      efeScore,
      selectedZone: zone,
      message: 'Corporate strategy adjusted successfully.',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
