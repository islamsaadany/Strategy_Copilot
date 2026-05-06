import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildCorporateScoringPrompt } from '@/lib/ai/prompts/strategies/corporate'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import {
  calculateIFE,
  calculateEFE,
  getMatrixCell,
  getZoneDisplayName,
  defaultCorporateStrategyConfig,
  type CorporateStrategyConfig,
} from '@/lib/strategy/corporateStrategyConfig'

const CACHE_ENDPOINT = 'corporate-strategy-score'

interface ScoreItem {
  item: string
  score: number
  rationale: string
}

interface ScoringResponse {
  strengths: ScoreItem[]
  weaknesses: ScoreItem[]
  opportunities: ScoreItem[]
  threats: ScoreItem[]
}

/**
 * POST /api/strategies/corporate/generate
 * Generate AI-suggested scores for SWOT items
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, skipCache } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get latest SWOT - try new GeneralSwotIteration first, fallback to legacy
    let latestSwot = await prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Fallback to legacy SwotIteration if no general SWOT found
    if (!latestSwot) {
      const legacySwot = await prisma.swotIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      })
      if (legacySwot) {
        latestSwot = legacySwot
      }
    }

    if (!latestSwot) {
      return errorResponse('No SWOT analysis found. Please generate SWOT first.')
    }

    // Validate SWOT has items
    const swot = {
      strengths: (latestSwot.strengths as any[]) || [],
      weaknesses: (latestSwot.weaknesses as any[]) || [],
      opportunities: (latestSwot.opportunities as any[]) || [],
      threats: (latestSwot.threats as any[]) || [],
    }

    // Debug logging: Show SWOT item counts
    console.log(`[Corporate Strategy] SWOT data from DB:`)
    console.log(`  - Strengths: ${swot.strengths.length} items`)
    console.log(`  - Weaknesses: ${swot.weaknesses.length} items`)
    console.log(`  - Opportunities: ${swot.opportunities.length} items`)
    console.log(`  - Threats: ${swot.threats.length} items`)

    const totalItems =
      swot.strengths.length +
      swot.weaknesses.length +
      swot.opportunities.length +
      swot.threats.length

    if (totalItems === 0) {
      return errorResponse('SWOT analysis has no items to score.')
    }

    // Warn if O&T are missing
    if (swot.opportunities.length === 0 || swot.threats.length === 0) {
      console.warn(`[Corporate Strategy] WARNING: SWOT is missing O or T!`)
      console.warn(`  O: ${swot.opportunities.length}, T: ${swot.threats.length}`)
    }

    // Get settings
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input
    const cacheInput = {
      swot: { id: latestSwot.id, version: latestSwot.version },
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
    }

    // Check cache first
    let scoringData: ScoringResponse | null = null
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<ScoringResponse>(
        CACHE_ENDPOINT,
        cacheInput,
        projectId
      )
      if (cachedResponse) {
        scoringData = cachedResponse
        console.log(`[Corporate Strategy] Using CACHED response:`)
        console.log(`  - Strengths scores: ${scoringData.strengths?.length || 0} items`)
        console.log(`  - Weaknesses scores: ${scoringData.weaknesses?.length || 0} items`)
        console.log(`  - Opportunities scores: ${scoringData.opportunities?.length || 0} items`)
        console.log(`  - Threats scores: ${scoringData.threats?.length || 0} items`)

        // Ensure all arrays exist even in cached response
        scoringData.strengths = scoringData.strengths || []
        scoringData.weaknesses = scoringData.weaknesses || []
        scoringData.opportunities = scoringData.opportunities || []
        scoringData.threats = scoringData.threats || []
      }
    }

    // If no cache hit, call AI
    if (!scoringData) {
      const prompt = buildCorporateScoringPrompt(swot, settings || undefined, false)

      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: 'gemini-2.5-flash', // Use same model as Foundation and SWOT
          temperature: 0.5,
          maxOutputTokens: 4096,
          jsonMode: true,
        })
      } catch (aiError) {
        // Handle rate limit errors
        if (aiError instanceof GeminiRateLimitError) {
          console.error('Rate limit error:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            rateLimitInfo: aiError.toJSON(),
          }, { status: 429 })
        }

        // Handle service overloaded errors (503)
        if (aiError instanceof GeminiServiceOverloadedError) {
          console.error('Service overloaded:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            serviceOverloadedInfo: aiError.toJSON(),
          }, { status: 503 })
        }

        const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
        console.error('Gemini AI Error:', errorMessage)
        return errorResponse(errorMessage)
      }

      try {
        scoringData = parseAIJsonResponse(aiResponse) as ScoringResponse

        // Debug logging: Show parsed scoring counts
        console.log(`[Corporate Strategy] Parsed AI scoring response:`)
        console.log(`  - Strengths scores: ${scoringData.strengths?.length || 0} items`)
        console.log(`  - Weaknesses scores: ${scoringData.weaknesses?.length || 0} items`)
        console.log(`  - Opportunities scores: ${scoringData.opportunities?.length || 0} items`)
        console.log(`  - Threats scores: ${scoringData.threats?.length || 0} items`)

        // Ensure all arrays exist
        scoringData.strengths = scoringData.strengths || []
        scoringData.weaknesses = scoringData.weaknesses || []
        scoringData.opportunities = scoringData.opportunities || []
        scoringData.threats = scoringData.threats || []

        // Warn if O&T scores are missing but SWOT had them
        if ((scoringData.opportunities.length === 0 && swot.opportunities.length > 0) ||
            (scoringData.threats.length === 0 && swot.threats.length > 0)) {
          console.warn(`[Corporate Strategy] AI did not return scores for all SWOT categories!`)
          console.warn(`  SWOT O: ${swot.opportunities.length}, Scored O: ${scoringData.opportunities.length}`)
          console.warn(`  SWOT T: ${swot.threats.length}, Scored T: ${scoringData.threats.length}`)
        }
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        console.error('JSON Parse Error:', errorMsg)
        console.error('AI Response length:', aiResponse?.length || 0)
        console.error('AI Response preview:', aiResponse?.substring(0, 1000))
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, scoringData, projectId)
    }

    // Calculate preliminary scores (user can edit before confirming)
    const strengthsAvg = calculateAverage(scoringData.strengths)
    const weaknessesAvg = calculateAverage(scoringData.weaknesses)
    const opportunitiesAvg = calculateAverage(scoringData.opportunities)
    const threatsAvg = calculateAverage(scoringData.threats)

    const ifeScore = calculateIFE(strengthsAvg, weaknessesAvg)
    const efeScore = calculateEFE(opportunitiesAvg, threatsAvg)

    // Get config for matrix cell lookup
    const config: CorporateStrategyConfig =
      (settings?.phaseSettings as any)?.strategy_selection?.corporateStrategyConfig ||
      defaultCorporateStrategyConfig

    const matrixCell = getMatrixCell(ifeScore, efeScore, config.matrixCells)

    return successResponse({
      scoring: scoringData,
      swotItems: swot,
      preliminaryResults: {
        strengthsAvg,
        weaknessesAvg,
        opportunitiesAvg,
        threatsAvg,
        ifeScore,
        efeScore,
        zone: matrixCell?.zone || null,
        zoneName: matrixCell ? getZoneDisplayName(matrixCell.zone) : null,
        variation: matrixCell?.variation || null,
      },
      message: 'AI scoring generated. Review and adjust scores before confirming.',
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
