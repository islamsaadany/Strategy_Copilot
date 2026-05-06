import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildFoundationRefinementPrompt, FoundationContent } from '@/lib/ai/prompts/foundation'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'

const CACHE_ENDPOINT = 'foundation-refine'

/**
 * POST /api/foundation/refine
 * Generate new iteration using AI refinement of current UI content
 * Accepts content directly from the frontend (no save required first)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, content, model, skipCache } = body // skipCache to force fresh generation

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!content) {
      return errorResponse('Content is required for refinement')
    }

    // Use content directly from the request (current UI state)
    const currentContent: FoundationContent = {
      whoWeAre: content.whoWeAre || '',
      purpose: content.purpose || '',
      winningAspiration: content.winningAspiration || '',
      northStar: content.northStar || '',
      coreValues: content.coreValues || '',
    }

    // Get settings for AI instructions (global singleton)
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input for consistent hashing
    const cacheInput = {
      content: currentContent,
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
    }

    // Check cache first (unless skipCache is true)
    let refinedContent
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
      if (cachedResponse) {
        refinedContent = cachedResponse
      }
    }

    // If no cache hit, call AI
    if (!refinedContent) {
      // Build prompt (reads instructions from AI Instructions database)
      const prompt = await buildFoundationRefinementPrompt(currentContent, settings || undefined)

      // Call Gemini AI
      const selectedModel = model || 'gemini-2.5-flash'

      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: selectedModel,
          temperature: 0.7,
          maxOutputTokens: 8192, // Increased for comprehensive foundation content
          jsonMode: true,
        })
      } catch (aiError) {
        // Handle rate limit errors specially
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

      // Parse AI response
      try {
        refinedContent = parseAIJsonResponse(aiResponse)
      } catch (parseError) {
        console.error('JSON Parse Error. Raw AI response:', aiResponse)
        return errorResponse('Failed to parse AI response. Please try again.')
      }

      // Cache the successful response (24 hours default)
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, refinedContent, projectId)
    }

    // Helper to convert arrays to strings (AI sometimes returns arrays instead of strings)
    const ensureString = (value: unknown): string | null => {
      if (value === null || value === undefined) return null
      if (Array.isArray(value)) return value.join('\n\n')
      if (typeof value === 'string') return value
      return String(value)
    }

    // Get next version number (AI refinements start at version 1, version 0 is reserved for user drafts)
    const latestIteration = await prisma.foundationIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Ensure AI versions start at 1 (version 0 is reserved for user's saved draft)
    const nextVersion = Math.max((latestIteration?.version ?? 0) + 1, 1)

    // Create new iteration
    const newIteration = await prisma.foundationIteration.create({
      data: {
        projectId,
        version: nextVersion,
        whoWeAre: ensureString(refinedContent.whoWeAre),
        purpose: ensureString(refinedContent.purpose),
        winningAspiration: ensureString(refinedContent.winningAspiration),
        northStar: ensureString(refinedContent.northStar),
        coreValues: ensureString(refinedContent.coreValues),
      },
    })

    return successResponse({
      iteration: newIteration,
      message: `Created iteration ${nextVersion}`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
