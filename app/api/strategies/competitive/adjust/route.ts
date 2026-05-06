import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { logActivity } from '@/lib/activity/logActivity'

interface Discipline {
  name: string
  allocation: number
  isPrimary: boolean
  description: string
  rationale: string
}

/**
 * POST /api/strategies/competitive/adjust
 * Update the latest competitive strategy iteration with user-adjusted allocations.
 * Called when the user adjusts discipline sliders in the guided copilot and confirms.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const body = await request.json()
    const { projectId, disciplines, disciplineTitle } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!Array.isArray(disciplines) || disciplines.length === 0) {
      return errorResponse('disciplines array is required')
    }

    // Validate allocations sum to 100
    const total = disciplines.reduce((sum: number, d: Discipline) => sum + d.allocation, 0)
    if (total !== 100) {
      return errorResponse(`Allocations must sum to 100, got ${total}`)
    }

    // Find the latest competitive strategy iteration
    const latestIteration = await prisma.competitiveStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestIteration) {
      return errorResponse('No competitive strategy iteration found to adjust')
    }

    // Update the iteration
    const updated = await prisma.competitiveStrategyIteration.update({
      where: { id: latestIteration.id },
      data: {
        disciplineTitle: disciplineTitle || latestIteration.disciplineTitle,
        valueProposition: disciplines as any,
      },
    })

    // Log activity
    await logActivity({
      projectId,
      userId: session.user.id,
      action: 'updated',
      targetType: 'strategy',
      targetId: updated.id,
      targetName: 'Competitive Strategy (Adjusted)',
      details: {
        disciplineTitle: disciplineTitle || latestIteration.disciplineTitle,
        allocations: disciplines.map((d: Discipline) => `${d.name}: ${d.allocation}%`),
        mode: 'guided-adjust',
      },
    })

    return successResponse({
      id: updated.id,
      disciplineTitle: disciplineTitle || latestIteration.disciplineTitle,
      message: 'Competitive strategy adjusted successfully.',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
