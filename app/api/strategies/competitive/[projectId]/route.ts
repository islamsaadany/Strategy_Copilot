import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/strategies/competitive/[projectId]
 * Get the latest confirmed competitive strategy (Value Discipline) for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get latest confirmed competitive strategy
    const latestStrategy = await prisma.competitiveStrategyIteration.findFirst({
      where: {
        projectId,
        confirmedAt: { not: null },
      },
      orderBy: { version: 'desc' },
    })

    if (!latestStrategy) {
      return successResponse({
        strategy: null,
        message: 'No confirmed competitive strategy found',
      })
    }

    // Parse outcome data if available
    let outcome = null
    if (latestStrategy.disciplineTitle && latestStrategy.valueProposition) {
      // Parse the discipline title (format: "Best Total Cost - Operational Excellence")
      const titleParts = latestStrategy.disciplineTitle.split(' - ')
      const disciplineName = titleParts[0] || ''
      const disciplineSubtitle = titleParts[1] || ''

      // Determine the discipline key from the name
      let recommendedDiscipline: 'btc' | 'bts' | 'bp' = 'btc'
      if (disciplineName.includes('Solution')) {
        recommendedDiscipline = 'bts'
      } else if (disciplineName.includes('Product')) {
        recommendedDiscipline = 'bp'
      }

      // Parse reasoning (stored as JSON string)
      let reasoning: string[] = []
      try {
        if (latestStrategy.disciplineReasoning) {
          reasoning = JSON.parse(latestStrategy.disciplineReasoning)
        }
      } catch {
        reasoning = latestStrategy.disciplineReasoning ? [latestStrategy.disciplineReasoning] : []
      }

      outcome = {
        recommendedDiscipline,
        disciplineName,
        disciplineSubtitle,
        reasoning,
        valueProposition: latestStrategy.valueProposition,
      }
    }

    // Transform to expected format
    // externalRankings/internalRankings JSON fields are reused for selections (0|1|2 values)
    return successResponse({
      strategy: {
        externalSelections: latestStrategy.externalRankings,
        internalSelections: latestStrategy.internalRankings,
        result: {
          externalTotals: latestStrategy.externalTotals,
          internalTotals: latestStrategy.internalTotals,
          externalDirection: latestStrategy.externalDirection,
          internalDirection: latestStrategy.internalDirection,
          externalGap: latestStrategy.externalGap,
          internalGap: latestStrategy.internalGap,
          isAligned: latestStrategy.isAligned,
          alignmentMessage: latestStrategy.alignmentMessage,
        },
        outcome,
        confirmedAt: latestStrategy.confirmedAt,
        version: latestStrategy.version,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/strategies/competitive/[projectId]
 * Save competitive strategy (Value Discipline) assessment
 * Accepts point-based selections (0|1|2 per discipline per factor)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    const body = await request.json()
    const { externalSelections, internalSelections, result } = body

    if (!externalSelections || !internalSelections || !result) {
      return errorResponse('Missing required fields: externalSelections, internalSelections, result')
    }

    // Get the next version number
    const latestIteration = await prisma.competitiveStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
      select: { version: true },
    })

    const nextVersion = (latestIteration?.version || 0) + 1

    // Create new iteration — selections stored in externalRankings/internalRankings JSON fields
    const newIteration = await prisma.competitiveStrategyIteration.create({
      data: {
        projectId,
        version: nextVersion,
        externalRankings: externalSelections,
        internalRankings: internalSelections,
        externalTotals: result.externalTotals,
        internalTotals: result.internalTotals,
        externalDirection: result.externalDirection,
        internalDirection: result.internalDirection,
        externalGap: result.externalGap,
        internalGap: result.internalGap,
        isAligned: result.isAligned,
        alignmentMessage: result.alignmentMessage,
        confirmedAt: new Date(),
      },
    })

    return successResponse({
      strategy: {
        id: newIteration.id,
        version: newIteration.version,
        confirmedAt: newIteration.confirmedAt,
      },
      message: 'Competitive strategy saved successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
