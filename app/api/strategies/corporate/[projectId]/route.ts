import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import {
  defaultCorporateStrategyConfig,
  type CorporateStrategyConfig,
} from '@/lib/strategy/corporateStrategyConfig'

/**
 * GET /api/strategies/corporate/[projectId]
 * Get the latest confirmed corporate strategy for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    console.log('[Corporate Strategy GET] Request for projectId:', projectId)

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get latest confirmed corporate strategy
    const latestStrategy = await prisma.corporateStrategyIteration.findFirst({
      where: {
        projectId,
        confirmedAt: { not: null },
      },
      orderBy: { version: 'desc' },
    })

    console.log('[Corporate Strategy GET] Found strategy:', latestStrategy ? `v${latestStrategy.version} confirmed at ${latestStrategy.confirmedAt}` : 'null')

    if (!latestStrategy) {
      // Also check if there are ANY records for this project (confirmed or not)
      const anyStrategy = await prisma.corporateStrategyIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      })
      console.log('[Corporate Strategy GET] Any strategy (including unconfirmed):', anyStrategy ? `v${anyStrategy.version}, confirmedAt: ${anyStrategy.confirmedAt}` : 'none')

      return successResponse({
        strategy: null,
        message: 'No confirmed corporate strategy found',
      })
    }

    // Get config to look up tagline and focusAreas
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    const config: CorporateStrategyConfig =
      (settings?.phaseSettings as any)?.strategy_selection?.corporateStrategyConfig ||
      defaultCorporateStrategyConfig

    // Find matching matrix cell for tagline and focusAreas
    const matrixCell = config.matrixCells.find(
      cell => cell.zone === latestStrategy.selectedZone && cell.variation === latestStrategy.selectedVariation
    )

    return successResponse({
      strategy: {
        ...latestStrategy,
        tagline: matrixCell?.tagline || '',
        focusAreas: matrixCell?.focusAreas || [],
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
