import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildCorporateObjectivesPrompt } from '@/lib/ai/prompts/plans/objectives'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'

const CACHE_ENDPOINT = 'objectives-generate'

/**
 * POST /api/objectives/generate
 * Generate Corporate Objectives from all strategies using AI
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, skipCache } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get latest Corporate Strategy
    const latestCorporate = await prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestCorporate) {
      return errorResponse('No Corporate Strategy found. Please generate all Phase 3 strategies first.')
    }

    // Get latest Competitive Strategy
    const latestCompetitive = await prisma.competitiveStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestCompetitive) {
      return errorResponse('No Competitive Strategy found. Please generate all Phase 3 strategies first.')
    }

    // Get latest Directional Strategy
    const latestDirectional = await prisma.directionalStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestDirectional) {
      return errorResponse('No Directional Strategy found. Please generate all Phase 3 strategies first.')
    }

    // Get latest Core Capabilities
    const latestCapabilities = await prisma.coreCapabilitiesIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestCapabilities) {
      return errorResponse('No Core Capabilities found. Please generate all Phase 3 strategies first.')
    }

    // Get settings (global singleton)
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input for consistent hashing
    const cacheInput = {
      corporate: { id: latestCorporate.id, version: latestCorporate.version },
      competitive: { id: latestCompetitive.id, version: latestCompetitive.version },
      directional: { id: latestDirectional.id, version: latestDirectional.version },
      capabilities: { id: latestCapabilities.id, version: latestCapabilities.version },
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
    }

    // Check cache first (unless skipCache is true)
    let objectivesData
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
      if (cachedResponse) {
        objectivesData = cachedResponse
      }
    }

    // If no cache hit, call AI
    if (!objectivesData) {
      // Build prompt
      const prompt = buildCorporateObjectivesPrompt(
        latestCorporate,
        latestCompetitive,
        latestDirectional,
        latestCapabilities,
        settings || undefined
      )

      // Call Gemini AI with large token limit for comprehensive objectives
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
        objectivesData = parseAIJsonResponse(aiResponse)
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the successful response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, objectivesData, projectId)
    }

    // Get next version number
    const latestObjectives = await prisma.corporateObjectivesIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestObjectives?.version ?? -1) + 1

    // Create new iteration
    const newObjectives = await prisma.corporateObjectivesIteration.create({
      data: {
        projectId,
        version: nextVersion,
        objectives: objectivesData.objectives || null,
        reasoning: objectivesData.reasoning || null,
      },
    })

    return successResponse({
      objectives: newObjectives,
      message: `Generated Corporate Objectives (version ${nextVersion})`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
