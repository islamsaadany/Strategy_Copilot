import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import {
  calculateIFE,
  calculateEFE,
  getMatrixCell,
  getZoneDisplayName,
  generateFinalBriefing,
  defaultCorporateStrategyConfig,
  type CorporateStrategyConfig,
} from '@/lib/strategy/corporateStrategyConfig'

interface ScoreItem {
  item: string
  score: number
  rationale: string
}

interface ConfirmRequest {
  projectId: string
  strengthScores: ScoreItem[]
  weaknessScores: ScoreItem[]
  opportunityScores: ScoreItem[]
  threatScores: ScoreItem[]
}

/**
 * POST /api/strategies/corporate/confirm
 * Save confirmed scores and calculate final IE Matrix result
 */
export async function POST(request: NextRequest) {
  try {
    const body: ConfirmRequest = await request.json()
    const { projectId, strengthScores, weaknessScores, opportunityScores, threatScores } = body

    console.log('[Corporate Strategy Confirm] Request for projectId:', projectId)
    console.log('[Corporate Strategy Confirm] Scores count:', {
      strengths: strengthScores?.length || 0,
      weaknesses: weaknessScores?.length || 0,
      opportunities: opportunityScores?.length || 0,
      threats: threatScores?.length || 0,
    })

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Calculate averages
    const strengthsAvg = calculateAverage(strengthScores)
    const weaknessesAvg = calculateAverage(weaknessScores)
    const opportunitiesAvg = calculateAverage(opportunityScores)
    const threatsAvg = calculateAverage(threatScores)

    // Calculate IFE and EFE
    const ifeScore = calculateIFE(strengthsAvg, weaknessesAvg)
    const efeScore = calculateEFE(opportunitiesAvg, threatsAvg)

    // Get settings for matrix config
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    const config: CorporateStrategyConfig =
      (settings?.phaseSettings as any)?.strategy_selection?.corporateStrategyConfig ||
      defaultCorporateStrategyConfig

    // Find the matrix cell
    const matrixCell = getMatrixCell(ifeScore, efeScore, config.matrixCells)

    if (!matrixCell) {
      return errorResponse('Could not determine IE Matrix position from scores')
    }

    // Generate final briefing
    const finalBriefing = generateFinalBriefing(config.finalBriefingTemplate, {
      zoneName: getZoneDisplayName(matrixCell.zone),
      variationName: matrixCell.variation,
      ifeScore,
      efeScore,
      strengthsAvg,
      weaknessesAvg,
      opportunitiesAvg,
      threatsAvg,
      strategicMindset: matrixCell.strategicMindset,
      actions: matrixCell.actions,
    })

    // Get next version number
    const latestStrategy = await prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestStrategy?.version ?? -1) + 1

    // Create confirmed strategy iteration
    console.log('[Corporate Strategy Confirm] Creating iteration with confirmedAt:', new Date().toISOString())

    const confirmedStrategy = await prisma.corporateStrategyIteration.create({
      data: {
        projectId,
        version: nextVersion,
        strengthScores: strengthScores as any,
        weaknessScores: weaknessScores as any,
        opportunityScores: opportunityScores as any,
        threatScores: threatScores as any,
        strengthsAvg,
        weaknessesAvg,
        opportunitiesAvg,
        threatsAvg,
        ifeScore,
        efeScore,
        selectedZone: matrixCell.zone,
        selectedVariation: matrixCell.variation,
        strategicMindset: matrixCell.strategicMindset,
        recommendedActions: matrixCell.actions,
        finalBriefing,
        confirmedAt: new Date(),
      },
    })

    console.log('[Corporate Strategy Confirm] Saved successfully:', {
      id: confirmedStrategy.id,
      version: confirmedStrategy.version,
      confirmedAt: confirmedStrategy.confirmedAt,
    })

    return successResponse({
      strategy: confirmedStrategy,
      result: {
        ifeScore,
        efeScore,
        strengthsAvg,
        weaknessesAvg,
        opportunitiesAvg,
        threatsAvg,
        selectedZone: matrixCell.zone,
        selectedVariation: matrixCell.variation,
        tagline: matrixCell.tagline,
        strategicMindset: matrixCell.strategicMindset,
        recommendedActions: matrixCell.actions,
        focusAreas: matrixCell.focusAreas,
        finalBriefing,
      },
      message: `Corporate Strategy confirmed (version ${nextVersion})`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

function calculateAverage(items: ScoreItem[]): number {
  if (!items || items.length === 0) return 2.5
  const sum = items.reduce((acc, item) => acc + item.score, 0)
  return Math.round((sum / items.length) * 100) / 100
}
