import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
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
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { CORPORATE_STRATEGY_MESSAGES, createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'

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

function calculateAverage(items: ScoreItem[]): number {
  if (!items || items.length === 0) return 2.5
  const sum = items.reduce((acc, item) => acc + item.score, 0)
  return Math.round((sum / items.length) * 100) / 100
}

/**
 * POST /api/strategies/corporate/generate-stream
 * Generate AI-suggested scores with streaming progress
 */
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder()
  const session = await auth()
  const userId = session?.user?.id

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const body = await request.json()
        const { projectId, skipCache } = body

        if (!projectId) {
          controller.enqueue(encoder.encode(createErrorEvent('Project ID is required')))
          controller.close()
          return
        }

        // Step 1: Initialize
        controller.enqueue(encoder.encode(createProgressEvent('init', CORPORATE_STRATEGY_MESSAGES.INIT, 5)))

        // Step 2: Fetch SWOT
        controller.enqueue(encoder.encode(createProgressEvent('fetch_swot', CORPORATE_STRATEGY_MESSAGES.FETCH_SWOT, 15)))

        let latestSwot = await prisma.generalSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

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
          controller.enqueue(encoder.encode(createErrorEvent('No SWOT analysis found. Please generate SWOT first.')))
          controller.close()
          return
        }

        // Step 3: Validate
        controller.enqueue(encoder.encode(createProgressEvent('validate', CORPORATE_STRATEGY_MESSAGES.VALIDATE, 25)))

        const swot = {
          strengths: (latestSwot.strengths as any[]) || [],
          weaknesses: (latestSwot.weaknesses as any[]) || [],
          opportunities: (latestSwot.opportunities as any[]) || [],
          threats: (latestSwot.threats as any[]) || [],
        }

        // Debug: Log SWOT item counts
        console.log('[Corporate Strategy] SWOT item counts:', {
          strengths: swot.strengths.length,
          weaknesses: swot.weaknesses.length,
          opportunities: swot.opportunities.length,
          threats: swot.threats.length,
        })

        // Debug: If no threats, log warning
        if (swot.threats.length === 0) {
          console.log('[Corporate Strategy] WARNING: No threats in SWOT data from database!')
        }

        const totalItems =
          swot.strengths.length +
          swot.weaknesses.length +
          swot.opportunities.length +
          swot.threats.length

        if (totalItems === 0) {
          controller.enqueue(encoder.encode(createErrorEvent('SWOT analysis has no items to score.')))
          controller.close()
          return
        }

        // Get settings
        const settings = await prisma.settings.findUnique({
          where: { id: 'global' },
        })

        // Step 4: Check cache
        controller.enqueue(encoder.encode(createProgressEvent('check_cache', CORPORATE_STRATEGY_MESSAGES.CHECK_CACHE, 30)))

        const cacheInput = {
          swot: { id: latestSwot.id, version: latestSwot.version },
          generalInstructions: settings?.generalInstructions,
          phaseSettings: settings?.phaseSettings,
        }

        let scoringData: ScoringResponse | null = null
        if (!skipCache) {
          const cachedResponse = await getCachedResponse<ScoringResponse>(
            CACHE_ENDPOINT,
            cacheInput,
            projectId
          )
          if (cachedResponse) {
            scoringData = cachedResponse
            scoringData.strengths = scoringData.strengths || []
            scoringData.weaknesses = scoringData.weaknesses || []
            scoringData.opportunities = scoringData.opportunities || []
            scoringData.threats = scoringData.threats || []
            controller.enqueue(encoder.encode(createProgressEvent('cache_hit', CORPORATE_STRATEGY_MESSAGES.CACHE_HIT, 70)))
          }
        }

        // If no cache hit, call AI
        if (!scoringData) {
          // Step 5: Prepare prompt
          controller.enqueue(encoder.encode(createProgressEvent('prepare', CORPORATE_STRATEGY_MESSAGES.PREPARE, 35)))

          const prompt = buildCorporateScoringPrompt(swot, settings || undefined, false)

          // Step 6: Analyze each category
          controller.enqueue(encoder.encode(createProgressEvent('analyze_strengths', CORPORATE_STRATEGY_MESSAGES.ANALYZE_STRENGTHS(swot.strengths.length), 45)))

          // Step 7: Generate scores
          controller.enqueue(encoder.encode(createProgressEvent('generate', CORPORATE_STRATEGY_MESSAGES.GENERATE, 55)))

          let aiResponse: string
          try {
            aiResponse = await generateWithGemini(prompt, {
              model: 'gemini-2.5-flash',
              temperature: 0.5,
              maxOutputTokens: 4096,
            })
          } catch (aiError) {
            if (aiError instanceof GeminiRateLimitError) {
              controller.enqueue(encoder.encode(createErrorEvent(aiError.message, aiError.toJSON())))
              controller.close()
              return
            }

            if (aiError instanceof GeminiServiceOverloadedError) {
              controller.enqueue(encoder.encode(createErrorEvent(aiError.message, { serviceOverloaded: true })))
              controller.close()
              return
            }

            const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
            controller.enqueue(encoder.encode(createErrorEvent(errorMessage)))
            controller.close()
            return
          }

          // Step 8: Parse response
          controller.enqueue(encoder.encode(createProgressEvent('parse', CORPORATE_STRATEGY_MESSAGES.PARSE, 75)))

          try {
            scoringData = parseAIJsonResponse(aiResponse) as ScoringResponse
            scoringData.strengths = scoringData.strengths || []
            scoringData.weaknesses = scoringData.weaknesses || []
            scoringData.opportunities = scoringData.opportunities || []
            scoringData.threats = scoringData.threats || []
          } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
            controller.enqueue(encoder.encode(createErrorEvent(`Failed to parse AI response: ${errorMsg}. Please try again.`)))
            controller.close()
            return
          }

          // Cache the response
          await setCachedResponse(CACHE_ENDPOINT, cacheInput, scoringData, projectId)
        }

        // Step 9: Calculate scores
        controller.enqueue(encoder.encode(createProgressEvent('calculate', CORPORATE_STRATEGY_MESSAGES.CALCULATE, 90)))

        const strengthsAvg = calculateAverage(scoringData.strengths)
        const weaknessesAvg = calculateAverage(scoringData.weaknesses)
        const opportunitiesAvg = calculateAverage(scoringData.opportunities)
        const threatsAvg = calculateAverage(scoringData.threats)

        const ifeScore = calculateIFE(strengthsAvg, weaknessesAvg)
        const efeScore = calculateEFE(opportunitiesAvg, threatsAvg)

        const config: CorporateStrategyConfig =
          (settings?.phaseSettings as any)?.strategy_selection?.corporateStrategyConfig ||
          defaultCorporateStrategyConfig

        const matrixCell = getMatrixCell(ifeScore, efeScore, config.matrixCells)

        // Step 10: Complete
        controller.enqueue(encoder.encode(createProgressEvent('complete', CORPORATE_STRATEGY_MESSAGES.COMPLETE, 100)))

        // Log activity
        if (userId) {
          await logActivity({
            projectId,
            userId,
            action: 'generated',
            targetType: 'strategy',
            targetName: `Corporate Strategy Scoring`,
            details: { ifeScore, efeScore, zone: matrixCell?.zone },
          })
        }

        controller.enqueue(encoder.encode(createSuccessEvent({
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
        })))

        controller.close()
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred'
        controller.enqueue(encoder.encode(createErrorEvent(errorMessage)))
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
