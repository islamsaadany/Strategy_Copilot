import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGeminiStream, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildFoundationRefinementPrompt, FoundationContent } from '@/lib/ai/prompts/foundation'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'

/**
 * POST /api/foundation/refine-stream
 * Generate new iteration using AI refinement with streaming response
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    const userId = session.user.id

    const body = await request.json()
    const { projectId, content, model } = body

    if (!projectId) {
      return new Response(JSON.stringify({ error: 'Project ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (!content) {
      return new Response(JSON.stringify({ error: 'Content is required for refinement' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Use content directly from the request (current UI state)
    const currentContent: FoundationContent = {
      whoWeAre: content.whoWeAre || '',
      purpose: content.purpose || '',
      winningAspiration: content.winningAspiration || '',
      northStar: content.northStar || '',
      coreValues: content.coreValues || '',
    }

    // Get settings for AI instructions
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build prompt (reads instructions from AI Instructions database)
    const prompt = await buildFoundationRefinementPrompt(currentContent, settings || undefined)
    const selectedModel = model || 'gemini-2.5-flash'

    // Create a readable stream for SSE
    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        let fullText = ''

        try {
          // Stream chunks from Gemini
          for await (const chunk of generateWithGeminiStream(prompt, {
            model: selectedModel,
            temperature: 0.7,
            maxOutputTokens: 8192,
          })) {
            fullText += chunk
            // Send each chunk as SSE event
            const sseData = `data: ${JSON.stringify({ type: 'chunk', text: chunk })}\n\n`
            controller.enqueue(encoder.encode(sseData))
          }

          // When complete, parse the JSON and save to database
          try {
            const refinedContent = parseStreamedJson(fullText)

            // Helper to convert arrays to strings
            const ensureString = (value: unknown): string | null => {
              if (value === null || value === undefined) return null
              if (Array.isArray(value)) return value.join('\n\n')
              if (typeof value === 'string') return value
              return String(value)
            }

            // Get next version number
            const latestIteration = await prisma.foundationIteration.findFirst({
              where: { projectId },
              orderBy: { version: 'desc' },
            })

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

            // Log activity for AI refinement
            await logActivity({
              projectId,
              userId,
              action: 'generated',
              targetType: 'foundation',
              targetName: `AI Refinement v${nextVersion}`,
            })

            // Send completion event with the saved iteration
            const completeData = `data: ${JSON.stringify({
              type: 'complete',
              iteration: newIteration,
              message: `Created iteration ${nextVersion}`,
            })}\n\n`
            controller.enqueue(encoder.encode(completeData))

          } catch (parseError) {
            console.error('Failed to parse streamed response:', parseError)
            const errorData = `data: ${JSON.stringify({
              type: 'error',
              error: 'Failed to parse AI response. Please try again.',
              fullText: fullText.substring(0, 500), // Send partial for debugging
            })}\n\n`
            controller.enqueue(encoder.encode(errorData))
          }

        } catch (aiError) {
          let errorMessage = 'AI generation failed'
          let errorType = 'error'

          if (aiError instanceof GeminiRateLimitError) {
            errorMessage = aiError.message
            errorType = 'rate_limit'
          } else if (aiError instanceof GeminiServiceOverloadedError) {
            errorMessage = aiError.message
            errorType = 'overloaded'
          } else if (aiError instanceof Error) {
            errorMessage = aiError.message
          }

          const errorData = `data: ${JSON.stringify({
            type: errorType,
            error: errorMessage,
          })}\n\n`
          controller.enqueue(encoder.encode(errorData))
        }

        controller.close()
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Stream setup error:', error)
    return new Response(JSON.stringify({ error: 'Failed to setup stream' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

/**
 * Parse JSON from streamed text - simpler version for foundation content
 */
function parseStreamedJson(text: string): any {
  let cleaned = text.trim()

  // Remove markdown code blocks
  const jsonBlockMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/)
  if (jsonBlockMatch) {
    cleaned = jsonBlockMatch[1].trim()
  } else {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '')
  }

  // Find JSON boundaries
  const startIdx = cleaned.indexOf('{')
  const endIdx = cleaned.lastIndexOf('}')
  if (startIdx !== -1 && endIdx > startIdx) {
    cleaned = cleaned.substring(startIdx, endIdx + 1)
  }

  // Try direct parse
  try {
    return JSON.parse(cleaned)
  } catch (e) {
    // Clean up common issues
    cleaned = cleaned
      .replace(/,(\s*[}\]])/g, '$1') // trailing commas
      .replace(/[\x00-\x1F\x7F]/g, ' ') // control chars
    return JSON.parse(cleaned)
  }
}
