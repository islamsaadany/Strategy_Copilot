import { NextRequest, NextResponse } from 'next/server'
import { generateWithGemini, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { auth } from '@/lib/auth/auth'

/**
 * POST /api/foundation/refine-component
 * Refine a single Foundation component based on user's chat request
 * Does NOT save to database - returns refined content for user to apply/discard
 */

interface ChatMessage {
  role: 'user' | 'ai'
  content: string
}

interface RequestBody {
  projectId: string
  component: string
  currentContent: string
  refinementRequest: string
  chatHistory?: ChatMessage[]
}

const COMPONENT_NAMES: Record<string, string> = {
  whoWeAre: 'Who We Are',
  purpose: 'Purpose',
  winningAspiration: 'Winning Aspiration',
  northStar: 'North Star',
  coreValues: 'Core Values',
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: RequestBody = await request.json()
    const { projectId, component, currentContent, refinementRequest, chatHistory = [] } = body

    if (!projectId || !component || !currentContent) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!refinementRequest?.trim()) {
      return NextResponse.json({ error: 'Refinement request is required' }, { status: 400 })
    }

    const componentName = COMPONENT_NAMES[component] || component

    // Build chat context from history (limited to last 4 messages)
    const recentHistory = chatHistory.slice(-4)
    const historyContext = recentHistory.length > 0
      ? `\n\nPrevious refinement conversation:\n${recentHistory.map(m => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content}`).join('\n')}`
      : ''

    // Build the prompt for component-specific refinement
    const prompt = buildComponentRefinementPrompt(
      componentName,
      component,
      currentContent,
      refinementRequest,
      historyContext
    )

    // Call Gemini AI
    let aiResponse: string
    try {
      aiResponse = await generateWithGemini(prompt, {
        model: 'gemini-2.5-flash' as const,
        temperature: 0.7,
        maxOutputTokens: 2048,
      })
    } catch (aiError) {
      if (aiError instanceof GeminiRateLimitError) {
        return NextResponse.json({
          error: aiError.message,
          rateLimitInfo: aiError.toJSON(),
        }, { status: 429 })
      }

      if (aiError instanceof GeminiServiceOverloadedError) {
        return NextResponse.json({
          error: aiError.message,
          serviceOverloadedInfo: aiError.toJSON(),
        }, { status: 503 })
      }

      const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
      return NextResponse.json({ error: errorMessage }, { status: 500 })
    }

    // Parse the response - extract the refined content
    const refinedContent = parseRefinementResponse(aiResponse, component)

    return NextResponse.json({
      refinedContent,
      originalRequest: refinementRequest,
    })
  } catch (error) {
    console.error('Component refinement error:', error)
    return NextResponse.json({ error: 'Refinement failed' }, { status: 500 })
  }
}

function buildComponentRefinementPrompt(
  componentName: string,
  componentId: string,
  currentContent: string,
  refinementRequest: string,
  historyContext: string
): string {
  // Component-specific formatting guidelines
  const formatGuidelines = getFormatGuidelines(componentId)

  return `You are a strategic planning assistant helping refine a "${componentName}" statement for a strategic foundation.

## Current Content
${currentContent}

## User's Refinement Request
${refinementRequest}
${historyContext}

## Guidelines
${formatGuidelines}

## Task
Apply the user's refinement request to improve the content. Maintain the essence of the original while making the requested improvements.

**IMPORTANT**: Return ONLY the refined content. Do not include any explanation, commentary, or markdown formatting. Just the refined text itself.`
}

function getFormatGuidelines(componentId: string): string {
  switch (componentId) {
    case 'northStar':
      return `North Star must be formatted as bullet points:
- Each metric on its own line, starting with "- " (dash and space)
- Each metric should be specific and measurable (numbers, percentages, targets)
- Do NOT write paragraphs - ONLY bullet points`

    case 'coreValues':
      return `Core Values must be formatted with numbered values and behavior bullets:
- Each value starts with "Value X: [Value Name]" on its own line
- Followed by 2-4 behavioral examples as bullet points
Example:
Value 1: Customer First
- Prioritize customer needs in every decision
- Respond to feedback within 24 hours`

    case 'whoWeAre':
      return `Who We Are should be a concise paragraph (1-3 sentences) that clearly identifies:
- What the organization is/does
- Who it serves
- What makes it distinctive`

    case 'purpose':
      return `Purpose should be a concise paragraph (1-3 sentences) that articulates:
- Why the organization exists beyond making money
- The impact it aims to have
- The change it seeks to create in the world`

    case 'winningAspiration':
      return `Winning Aspiration should be a concise paragraph (1-3 sentences) that describes:
- What winning looks like for the organization
- The ultimate goal or vision of success
- The position it seeks to achieve`

    default:
      return `Keep the content concise and focused. Aim for 1-3 clear sentences or bullet points.`
  }
}

function parseRefinementResponse(response: string, componentId: string): string {
  let content = response.trim()

  // Remove markdown code blocks if present
  content = content.replace(/```(?:[\w]*)?[\n\r]/g, '').replace(/```/g, '')

  // Remove any "Here's the refined version:" type prefixes
  const prefixPatterns = [
    /^(?:here(?:'s| is) (?:the |a )?(?:refined|updated|improved) (?:version|content)?[:\.]?\s*)/i,
    /^(?:refined (?:version|content)?[:\.]?\s*)/i,
    /^(?:updated (?:version|content)?[:\.]?\s*)/i,
  ]

  for (const pattern of prefixPatterns) {
    content = content.replace(pattern, '')
  }

  return content.trim()
}
