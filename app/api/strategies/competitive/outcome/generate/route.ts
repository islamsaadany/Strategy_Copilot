import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import {
  buildCompetitiveOutcomePrompt,
  type CompetitiveOutcomeData,
  type ValuePropositionPillar,
} from '@/lib/ai/prompts/strategies/competitiveOutcome'
import { disciplineInfo, type DisciplineKey } from '@/lib/strategy/competitiveStrategyConfig'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'

const CACHE_ENDPOINT = 'competitive-outcome'

interface GenerateRequest {
  projectId: string
  recommendedDiscipline: DisciplineKey
  externalTotals: { btc: number; bts: number; bp: number }
  internalTotals: { btc: number; bts: number; bp: number }
  externalDirection: string[]
  internalDirection: string[]
  skipCache?: boolean
}

// Allow up to 60s for AI generation
export const maxDuration = 60

/**
 * POST /api/strategies/competitive/outcome/generate
 * Generate AI-powered value proposition based on competitive assessment and SWOT
 */
export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequest = await request.json()
    const {
      projectId,
      recommendedDiscipline,
      externalTotals,
      internalTotals,
      externalDirection,
      internalDirection,
      skipCache,
    } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!recommendedDiscipline || !['btc', 'bts', 'bp'].includes(recommendedDiscipline)) {
      return errorResponse('Valid recommended discipline is required (btc, bts, bp)')
    }

    // Get latest SWOT for context
    const latestSwot = await prisma.swotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const swotData = latestSwot ? {
      strengths: (latestSwot.strengths as any[]) || [],
      weaknesses: (latestSwot.weaknesses as any[]) || [],
      opportunities: (latestSwot.opportunities as any[]) || [],
      threats: (latestSwot.threats as any[]) || [],
    } : undefined

    // Get settings
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input
    const cacheInput = {
      recommendedDiscipline,
      externalTotals,
      internalTotals,
      swotVersion: latestSwot?.version,
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
    }

    // Check cache first
    let outcomeData: { reasoning: string[]; valueProposition: ValuePropositionPillar[]; explanation?: string } | null = null
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<typeof outcomeData>(
        CACHE_ENDPOINT,
        cacheInput,
        projectId
      )
      if (cachedResponse) {
        outcomeData = cachedResponse
        console.log(`[Competitive Outcome] Using cached response`)
      }
    }

    // If no cache hit, call AI
    if (!outcomeData) {
      const competitiveResults = {
        externalTotals,
        internalTotals,
        externalDirection,
        internalDirection,
      }

      const prompt = buildCompetitiveOutcomePrompt(
        recommendedDiscipline,
        competitiveResults,
        swotData,
        settings ? {
          generalInstructions: settings.generalInstructions || undefined,
          phaseSettings: settings.phaseSettings as any,
        } : undefined
      )

      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: 'gemini-2.5-flash',
          temperature: 0.7,
          maxOutputTokens: 4096,
          jsonMode: true,
        })
      } catch (aiError) {
        if (aiError instanceof GeminiRateLimitError) {
          console.error('Rate limit error:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            rateLimitInfo: aiError.toJSON(),
          }, { status: 429 })
        }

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
        const parsed = parseAIJsonResponse(aiResponse) as { reasoning?: string[]; valueProposition?: ValuePropositionPillar[]; explanation?: string } | null

        if (!parsed) {
          return errorResponse('AI returned empty response. Please try again.')
        }

        // Validate and normalize structure
        outcomeData = {
          reasoning: Array.isArray(parsed.reasoning) ? parsed.reasoning : [],
          valueProposition: Array.isArray(parsed.valueProposition) ? parsed.valueProposition : [],
          explanation: parsed.explanation || '',
        }

        // Ensure IDs exist on pillars
        outcomeData.valueProposition = outcomeData.valueProposition.map((pillar, index) => ({
          ...pillar,
          id: pillar.id || `pillar-${index + 1}`,
          measures: Array.isArray(pillar.measures) ? pillar.measures : [],
        }))

        console.log(`[Competitive Outcome] Generated ${outcomeData.reasoning.length} reasoning points and ${outcomeData.valueProposition.length} pillars`)
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        console.error('JSON Parse Error:', errorMsg)
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, outcomeData, projectId)
    }

    // Build full outcome object
    const discipline = disciplineInfo[recommendedDiscipline]
    const fullOutcome: CompetitiveOutcomeData = {
      recommendedDiscipline,
      disciplineName: discipline.fullName,
      disciplineSubtitle: discipline.subtitle,
      reasoning: outcomeData.reasoning,
      valueProposition: outcomeData.valueProposition,
    }

    // Persist outcome to DB so it survives tab switches
    try {
      const latestStrategy = await prisma.competitiveStrategyIteration.findFirst({
        where: { projectId, confirmedAt: { not: null } },
        orderBy: { version: 'desc' },
      })
      if (latestStrategy) {
        await prisma.competitiveStrategyIteration.update({
          where: { id: latestStrategy.id },
          data: {
            disciplineTitle: `${fullOutcome.disciplineName} - ${fullOutcome.disciplineSubtitle}`,
            disciplineReasoning: JSON.stringify(fullOutcome.reasoning),
            valueProposition: fullOutcome.valueProposition as any,
          },
        })
      }
    } catch (saveErr) {
      console.error('[Competitive Outcome] Failed to persist outcome to DB:', saveErr)
    }

    return successResponse({
      outcome: fullOutcome,
      explanation: outcomeData.explanation || '',
      message: 'Competitive outcome generated successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
