import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGeminiStream, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildExpertModeSynthesisPrompt } from '@/lib/ai/prompts/foundation'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'

/**
 * POST /api/foundation/expert/generate
 * Generate Foundation content from uploaded interview template data
 *
 * Request body:
 * {
 *   projectId: string
 *   templateData: {
 *     componentData: Array<{
 *       component: string
 *       answers: Array<{ interviewTitle: string, answer: string }>
 *     }>
 *   }
 * }
 */

interface InterviewAnswer {
  interviewTitle: string
  answer: string
}

interface ComponentData {
  component: string
  answers: InterviewAnswer[]
}

interface RequestBody {
  projectId: string
  templateData: {
    componentData: ComponentData[]
  }
  model?: string
}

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

    const body: RequestBody = await request.json()
    const { projectId, templateData, model } = body

    if (!projectId) {
      return new Response(JSON.stringify({ error: 'Project ID is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (!templateData?.componentData || templateData.componentData.length === 0) {
      return new Response(JSON.stringify({ error: 'Template data is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Filter out empty answers from component data
    const filteredComponentData = templateData.componentData.map(cd => ({
      ...cd,
      answers: cd.answers.filter(a => a.answer && a.answer.trim() !== '')
    }))

    // Count total answers
    const totalAnswers = filteredComponentData.reduce((sum, cd) => sum + cd.answers.length, 0)

    if (totalAnswers === 0) {
      return new Response(JSON.stringify({ error: 'No interview answers found in template data' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // Build synthesis prompt (reads instructions from AI Instructions database)
    const prompt = await buildExpertModeSynthesisPrompt(filteredComponentData)
    const selectedModel = (model || 'gemini-2.5-flash') as 'gemini-2.5-flash' | 'gemini-2.5-pro' | 'gemini-2.0-flash' | 'gemini-2.0-flash-lite'

    // Create a readable stream for SSE
    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        let fullText = ''

        try {
          // Send progress update
          const progressData = `data: ${JSON.stringify({
            type: 'progress',
            message: 'Synthesizing interview responses...',
            totalAnswers
          })}\n\n`
          controller.enqueue(encoder.encode(progressData))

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
            const generatedContent = parseStreamedJson(fullText)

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

            // Create new iteration with expert mode source
            const newIteration = await prisma.foundationIteration.create({
              data: {
                projectId,
                version: nextVersion,
                whoWeAre: ensureString(generatedContent.whoWeAre),
                purpose: ensureString(generatedContent.purpose),
                winningAspiration: ensureString(generatedContent.winningAspiration),
                northStar: ensureString(generatedContent.northStar),
                coreValues: ensureString(generatedContent.coreValues),
              },
            })

            // Log activity for Expert Mode generation
            await logActivity({
              projectId,
              userId,
              action: 'generated',
              targetType: 'foundation',
              targetName: `Expert Mode v${nextVersion} (${totalAnswers} interview answers)`,
            })

            // Send completion event with the saved iteration
            const completeData = `data: ${JSON.stringify({
              type: 'complete',
              iteration: newIteration,
              message: `Generated Foundation from ${totalAnswers} interview answers`,
              version: nextVersion,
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
    console.error('Expert generate stream setup error:', error)
    return new Response(JSON.stringify({ error: 'Failed to setup stream' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

/**
 * Parse JSON from streamed text
 */
function parseStreamedJson(text: string): Record<string, unknown> {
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
