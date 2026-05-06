import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildGeneralSwotPrompt, FoundationData } from '@/lib/ai/prompts/swot'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'

const CACHE_ENDPOINT = 'swot-general-generate'

/**
 * POST /api/swot/generate
 * Generate SWOT analysis from uploaded files using AI
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, model, skipCache } = body // skipCache to force fresh generation

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get all uploaded files for the project
    const files = await prisma.uploadedFile.findMany({
      where: { projectId },
      select: {
        id: true,
        fileName: true,
        extractedText: true,
      },
    })

    if (files.length === 0) {
      return errorResponse('No files uploaded for this project. Please upload documents first.')
    }

    // Extract all texts
    const extractedTexts = files
      .filter(f => f.extractedText)
      .map(f => f.extractedText as string)

    if (extractedTexts.length === 0) {
      return errorResponse('No text could be extracted from uploaded files')
    }

    // Get foundation data for context
    const foundationActive = await prisma.foundationActive.findUnique({
      where: { projectId },
    })

    let foundationData: FoundationData | undefined

    if (foundationActive) {
      const iterations = await prisma.foundationIteration.findMany({
        where: { projectId },
      })

      foundationData = {
        whoWeAre: iterations.find(i => i.version === foundationActive.whoWeAreVersion)?.whoWeAre || '',
        purpose: iterations.find(i => i.version === foundationActive.purposeVersion)?.purpose || '',
        winningAspiration: iterations.find(i => i.version === foundationActive.winningAspirationVersion)?.winningAspiration || '',
        northStar: iterations.find(i => i.version === foundationActive.northStarVersion)?.northStar || '',
        coreValues: iterations.find(i => i.version === foundationActive.coreValuesVersion)?.coreValues || '',
      }
    }

    // Get settings for AI instructions (global singleton)
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input for consistent hashing (general SWOT only)
    const cacheInput = {
      extractedTexts,
      foundationData,
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
      type: 'general', // Distinguish from department SWOT cache
    }

    // Check cache first (unless skipCache is true)
    let swotData
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
      if (cachedResponse) {
        swotData = cachedResponse
      }
    }

    // If no cache hit, call AI
    if (!swotData) {
      // Build prompt for general SWOT only (no departments)
      const prompt = buildGeneralSwotPrompt(
        extractedTexts,
        foundationData,
        settings || undefined
      )

      // Call Gemini AI with longer timeout for document processing
      const selectedModel = model || 'gemini-2.5-flash'

      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: selectedModel,
          temperature: 0.7,
          maxOutputTokens: 8192, // Larger for comprehensive SWOT from multiple documents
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
        swotData = parseAIJsonResponse(aiResponse)

        // Validate SWOT structure - ensure all arrays exist
        if (!swotData || typeof swotData !== 'object') {
          throw new Error('Parsed response is not an object')
        }

        // Ensure all SWOT arrays exist (even if empty)
        swotData.strengths = Array.isArray(swotData.strengths) ? swotData.strengths : []
        swotData.weaknesses = Array.isArray(swotData.weaknesses) ? swotData.weaknesses : []
        swotData.opportunities = Array.isArray(swotData.opportunities) ? swotData.opportunities : []
        swotData.threats = Array.isArray(swotData.threats) ? swotData.threats : []

        // Log successful parse stats
        console.log(`General SWOT parsed successfully: S:${swotData.strengths.length}, W:${swotData.weaknesses.length}, O:${swotData.opportunities.length}, T:${swotData.threats.length}`)

      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        console.error('JSON Parse Error:', errorMsg)
        console.error('AI Response length:', aiResponse?.length || 0)
        console.error('AI Response preview (first 500 chars):', aiResponse?.substring(0, 500))
        console.error('AI Response preview (last 500 chars):', aiResponse?.substring(aiResponse.length - 500))
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again or use "Fresh Regenerate".`)
      }

      // Cache the successful response (24 hours default)
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, swotData, projectId)
    }

    // Get next version number for general SWOT
    const latestSwot = await prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestSwot?.version ?? -1) + 1

    // Create new General SWOT iteration
    const newSwot = await prisma.generalSwotIteration.create({
      data: {
        projectId,
        version: nextVersion,
        strengths: swotData.strengths || [],
        weaknesses: swotData.weaknesses || [],
        opportunities: swotData.opportunities || [],
        threats: swotData.threats || [],
      },
    })

    return successResponse({
      swot: newSwot,
      message: `Generated General SWOT analysis (version ${nextVersion}) from ${files.length} document(s)`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
