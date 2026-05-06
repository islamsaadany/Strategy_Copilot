import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/strategies/directional/[projectId]
 * Get the current directional strategy state for a project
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

    // Fetch project and check prerequisites (Corporate and Competitive strategies must be completed)
    const [project, corporateStrategy, competitiveStrategy] = await Promise.all([
      prisma.project.findUnique({
        where: { id: projectId },
        select: { name: true },
      }),
      prisma.corporateStrategyIteration.findFirst({
        where: { projectId, confirmedAt: { not: null } },
        orderBy: { version: 'desc' },
      }),
      prisma.competitiveStrategyIteration.findFirst({
        where: { projectId, confirmedAt: { not: null } },
        orderBy: { version: 'desc' },
      }),
    ])

    const prerequisitesMet = !!(corporateStrategy && competitiveStrategy)

    // Get latest directional strategy
    const latestStrategy = await prisma.directionalStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    return successResponse({
      projectName: project?.name || null,
      prerequisitesMet,
      missingPrerequisites: {
        corporate: !corporateStrategy,
        competitive: !competitiveStrategy,
      },
      strategy: latestStrategy
        ? {
            id: latestStrategy.id,
            version: latestStrategy.version,
            currentPhase: latestStrategy.currentPhase || 'identification',
            completedPhases: latestStrategy.completedPhases || [],
            directions: latestStrategy.directions || [],
            cases: latestStrategy.cases || [],
            scores: latestStrategy.scores || [],
            mappings: latestStrategy.mappings || [],
            selectedForMapping: latestStrategy.selectedForMapping || [],
            yearDistribution: latestStrategy.yearDistribution || null,
            themes: latestStrategy.themes || null,
            confirmedAt: latestStrategy.confirmedAt,
          }
        : null,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/strategies/directional/[projectId]
 * Save a specific phase of the directional strategy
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
    const { phase, data, draft } = body

    if (!phase || !data) {
      return errorResponse('Phase and data are required')
    }

    // Get or create the latest iteration
    let latestIteration = await prisma.directionalStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const updateData: Record<string, any> = {
      currentPhase: phase,
    }

    // Get current completed phases (preserve them for draft saves)
    const currentCompletedPhases = (latestIteration?.completedPhases as string[]) || []

    // Update phase-specific data
    switch (phase) {
      case 'identification':
        updateData.directions = data.directions
        // Only mark as complete if not a draft save
        updateData.completedPhases = draft ? currentCompletedPhases : ['identification']
        break
      case 'case_building':
        updateData.cases = data.cases
        updateData.completedPhases = ['identification', 'case_building']
        break
      case 'scoring':
        updateData.scores = data.scores
        updateData.selectedForMapping = data.selectedForMapping || []
        updateData.completedPhases = ['identification', 'case_building', 'scoring']
        break
      case 'mapping':
        updateData.mappings = data.mappings
        updateData.completedPhases = ['identification', 'case_building', 'scoring', 'mapping']
        updateData.confirmedAt = new Date()
        break
      default:
        return errorResponse(`Invalid phase: ${phase}`)
    }

    let savedIteration

    if (latestIteration) {
      // Update existing iteration
      savedIteration = await prisma.directionalStrategyIteration.update({
        where: { id: latestIteration.id },
        data: updateData,
      })
    } else {
      // Create new iteration
      savedIteration = await prisma.directionalStrategyIteration.create({
        data: {
          projectId,
          version: 1,
          ...updateData,
        },
      })
    }

    return successResponse({
      strategy: {
        id: savedIteration.id,
        version: savedIteration.version,
        currentPhase: savedIteration.currentPhase,
        completedPhases: savedIteration.completedPhases,
      },
      message: `Phase "${phase}" saved successfully`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
