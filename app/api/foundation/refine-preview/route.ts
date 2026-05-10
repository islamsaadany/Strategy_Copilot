import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { errorResponse, handleApiError, successResponse } from '@/lib/utils/api'
import {
  GeminiRateLimitError,
  GeminiServiceOverloadedError,
  generateWithGemini,
  parseAIJsonResponse,
} from '@/lib/ai/gemini'
import { buildFoundationRefinementPrompt, type FoundationContent } from '@/lib/ai/prompts/foundation'
import { canAccessProject } from '@/lib/auth/auth'

/**
 * POST /api/foundation/refine-preview
 *
 * Returns AI-refined Foundation content WITHOUT creating an iteration row.
 *
 * Used by the unified chat shell during refinement turns: the user types
 * feedback, this endpoint returns proposed v(N+1) content as a chat
 * proposal, the user clicks "Apply v(N+1)" → /api/foundation/commit-version
 * is what actually writes the new iteration to the DB.
 *
 * This deliberately mirrors /api/foundation/refine but stops short of the
 * iteration write — keeping the existing endpoint untouched for any other
 * callers (legacy UI, other scripts).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return errorResponse('Invalid request body', 400)
    }

    const { projectId, content, model, refinementRequest } = body as {
      projectId?: string
      content?: Partial<FoundationContent>
      model?: string
      refinementRequest?: string
    }

    if (!projectId) {
      return errorResponse('Project ID is required', 400)
    }
    if (!content) {
      return errorResponse('Content is required for refinement', 400)
    }

    // Auth — throws if user can't access this project
    await canAccessProject(projectId)

    const currentContent: FoundationContent = {
      whoWeAre: content.whoWeAre || '',
      purpose: content.purpose || '',
      winningAspiration: content.winningAspiration || '',
      northStar: content.northStar || '',
      coreValues: content.coreValues || '',
    }

    const settings = await prisma.settings.findUnique({ where: { id: 'global' } })

    // Build base refinement prompt; if the user provided a free-text refinement
    // request via chat, append it as a directive so the model knows what to change.
    let prompt = await buildFoundationRefinementPrompt(currentContent, settings || undefined)
    if (refinementRequest && refinementRequest.trim().length > 0) {
      prompt += `\n\n---\nADDITIONAL USER FEEDBACK FOR THIS REVISION:\n${refinementRequest.trim()}\n`
    }

    let aiResponse: string
    try {
      aiResponse = await generateWithGemini(prompt, {
        model: (model as 'gemini-2.5-flash' | 'gemini-2.5-pro' | undefined) || 'gemini-2.5-flash',
        temperature: 0.7,
        maxOutputTokens: 8192,
        jsonMode: true,
      })
    } catch (aiError) {
      if (aiError instanceof GeminiRateLimitError) {
        return NextResponse.json(
          { success: false, error: aiError.message, rateLimitInfo: aiError.toJSON() },
          { status: 429 }
        )
      }
      if (aiError instanceof GeminiServiceOverloadedError) {
        return NextResponse.json(
          { success: false, error: aiError.message, serviceOverloadedInfo: aiError.toJSON() },
          { status: 503 }
        )
      }
      const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
      return errorResponse(errorMessage, 500)
    }

    let refinedContent: Record<string, unknown>
    try {
      refinedContent = parseAIJsonResponse(aiResponse)
    } catch {
      return errorResponse('Failed to parse AI response. Please try again.', 500)
    }

    // Coerce array fields to strings (the existing /refine route does the same;
    // some prompts return arrays where the schema expects strings).
    const ensureString = (value: unknown): string => {
      if (value === null || value === undefined) return ''
      if (Array.isArray(value)) return value.join('\n\n')
      if (typeof value === 'string') return value
      return String(value)
    }

    const proposed: FoundationContent = {
      whoWeAre: ensureString(refinedContent.whoWeAre),
      purpose: ensureString(refinedContent.purpose),
      winningAspiration: ensureString(refinedContent.winningAspiration),
      northStar: ensureString(refinedContent.northStar),
      coreValues: ensureString(refinedContent.coreValues),
    }

    return successResponse({ proposed })
  } catch (error) {
    return handleApiError(error)
  }
}
