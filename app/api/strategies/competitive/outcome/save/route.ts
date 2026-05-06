import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { type DisciplineKey } from '@/lib/strategy/competitiveStrategyConfig'

interface ValuePropositionPillar {
  id: string
  name: string
  description: string
  measures: string[]
  reasoning: string
}

interface SaveOutcomeRequest {
  projectId: string
  recommendedDiscipline: DisciplineKey
  disciplineName: string
  disciplineSubtitle: string
  reasoning: string[]
  valueProposition: ValuePropositionPillar[]
}

/**
 * POST /api/strategies/competitive/outcome/save
 * Save the competitive strategy outcome (value proposition)
 */
export async function POST(request: NextRequest) {
  try {
    const body: SaveOutcomeRequest = await request.json()
    const {
      projectId,
      recommendedDiscipline,
      disciplineName,
      disciplineSubtitle,
      reasoning,
      valueProposition,
    } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!recommendedDiscipline) {
      return errorResponse('Recommended discipline is required')
    }

    // Get the latest confirmed competitive strategy
    const latestStrategy = await prisma.competitiveStrategyIteration.findFirst({
      where: {
        projectId,
        confirmedAt: { not: null },
      },
      orderBy: { version: 'desc' },
    })

    if (!latestStrategy) {
      return errorResponse('No confirmed competitive assessment found. Complete the assessment first.')
    }

    // Update the strategy with outcome data
    const updatedStrategy = await prisma.competitiveStrategyIteration.update({
      where: { id: latestStrategy.id },
      data: {
        disciplineTitle: `${disciplineName} - ${disciplineSubtitle}`,
        disciplineReasoning: JSON.stringify(reasoning),
        valueProposition: valueProposition as any,
      },
    })

    return successResponse({
      strategy: {
        id: updatedStrategy.id,
        version: updatedStrategy.version,
        disciplineTitle: updatedStrategy.disciplineTitle,
      },
      message: 'Competitive outcome saved successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
