import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildCompetitiveStrategyPrompt } from '@/lib/ai/prompts/strategies/competitive'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'

const CACHE_ENDPOINT = 'competitive-strategy-generate'

/**
 * POST /api/strategies/competitive/generate
 * Generate Competitive Strategy (Value Disciplines) from SWOT and Corporate Strategy using AI
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, skipCache } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get latest SWOT
    const latestSwot = await prisma.swotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestSwot) {
      return errorResponse('No SWOT analysis found. Please generate SWOT first.')
    }

    // Get latest Corporate Strategy
    const latestCorporate = await prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestCorporate) {
      return errorResponse('No Corporate Strategy found. Please generate Corporate Strategy first.')
    }

    // Get settings (global singleton)
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input for consistent hashing
    const cacheInput = {
      swot: { id: latestSwot.id, version: latestSwot.version },
      corporate: { id: latestCorporate.id, version: latestCorporate.version },
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
    }

    // Check cache first (unless skipCache is true)
    let strategyData
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
      if (cachedResponse) {
        strategyData = cachedResponse
      }
    }

    // If no cache hit, call AI
    if (!strategyData) {
      // Build prompt
      const prompt = buildCompetitiveStrategyPrompt(
        {
          strengths: latestSwot.strengths,
          weaknesses: latestSwot.weaknesses,
          opportunities: latestSwot.opportunities,
          threats: latestSwot.threats,
        },
        latestCorporate,
        settings || undefined
      )

      // Call Gemini AI
      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: 'gemini-2.5-flash',
          temperature: 0.7,
          maxOutputTokens: 2048,
          jsonMode: true,
        })
      } catch (aiError) {
        if (aiError instanceof GeminiRateLimitError) {
          return NextResponse.json({
            success: false,
            error: aiError.message,
            rateLimitInfo: aiError.toJSON(),
          }, { status: 429 })
        }
        if (aiError instanceof GeminiServiceOverloadedError) {
          return NextResponse.json({
            success: false,
            error: aiError.message,
            serviceOverloadedInfo: aiError.toJSON(),
          }, { status: 503 })
        }
        throw aiError
      }

      // Parse AI response
      try {
        strategyData = parseAIJsonResponse(aiResponse)
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the successful response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, strategyData, projectId)
    }

    // Get next version number
    const latestStrategy = await prisma.competitiveStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestStrategy?.version ?? -1) + 1

    // Create new iteration
    const newStrategy = await prisma.competitiveStrategyIteration.create({
      data: {
        projectId,
        version: nextVersion,
        disciplineTitle: strategyData.disciplineTitle || null,
        disciplineReasoning: strategyData.disciplineReasoning || null,
        valueProposition: strategyData.valueProposition || null,
      },
    })

    return successResponse({
      strategy: newStrategy,
      message: `Generated Competitive Strategy (version ${nextVersion})`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
