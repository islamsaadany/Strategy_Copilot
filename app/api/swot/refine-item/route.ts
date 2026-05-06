import { NextRequest, NextResponse } from 'next/server'
import { generateWithGemini, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { auth } from '@/lib/auth/auth'

/**
 * POST /api/swot/refine-item
 * Refine a single SWOT item (title + description) based on user request
 * Does NOT save to database - returns refined content for user to apply/discard
 */

interface ChatMessage {
  role: 'user' | 'ai'
  content: string
}

interface RequestBody {
  projectId: string
  category: 'strengths' | 'weaknesses' | 'opportunities' | 'threats'
  itemTitle: string
  itemDescription: string
  refinementRequest: string
  chatHistory?: ChatMessage[]
}

const CATEGORY_LABELS: Record<string, string> = {
  strengths: 'Strength',
  weaknesses: 'Weakness',
  opportunities: 'Opportunity',
  threats: 'Threat',
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: RequestBody = await request.json()
    const { category, itemTitle, itemDescription, refinementRequest, chatHistory = [] } = body

    if (!category || !itemTitle) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (!refinementRequest?.trim()) {
      return NextResponse.json({ error: 'Refinement request is required' }, { status: 400 })
    }

    const categoryLabel = CATEGORY_LABELS[category] || category

    // Build chat context from history (limited to last 4 messages)
    const recentHistory = chatHistory.slice(-4)
    const historyContext = recentHistory.length > 0
      ? `\n\nPrevious refinement conversation:\n${recentHistory.map(m => `${m.role === 'user' ? 'User' : 'AI'}: ${m.content}`).join('\n')}`
      : ''

    const prompt = buildSwotRefinementPrompt(
      categoryLabel,
      itemTitle,
      itemDescription,
      refinementRequest,
      historyContext
    )

    let aiResponse: string
    try {
      aiResponse = await generateWithGemini(prompt, {
        model: 'gemini-2.5-flash' as const,
        temperature: 0.7,
        maxOutputTokens: 1024,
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

    // Parse the response
    const refined = parseSwotRefinementResponse(aiResponse)

    return NextResponse.json({
      refinedTitle: refined.title,
      refinedDescription: refined.description,
      originalRequest: refinementRequest,
    })
  } catch (error) {
    console.error('SWOT item refinement error:', error)
    return NextResponse.json({ error: 'Refinement failed' }, { status: 500 })
  }
}

function buildSwotRefinementPrompt(
  categoryLabel: string,
  title: string,
  description: string,
  refinementRequest: string,
  historyContext: string
): string {
  return `You are a strategic planning assistant helping refine a SWOT ${categoryLabel} item.

## Current Item
Title: ${title}
Description: ${description}

## User's Refinement Request
${refinementRequest}
${historyContext}

## Guidelines
- Keep the title concise (3-8 words)
- Keep the description to 1-3 sentences that are specific and actionable
- Maintain the strategic context and category relevance (${categoryLabel})
- Apply the user's refinement request while preserving the core insight

## Task
Apply the user's refinement request to improve this SWOT item.

**IMPORTANT**: Return your response in exactly this format:
TITLE: [refined title here]
DESCRIPTION: [refined description here]

Do not include any other text, explanation, or markdown formatting.`
}

function parseSwotRefinementResponse(response: string): { title: string; description: string } {
  let content = response.trim()

  // Remove markdown code blocks if present
  content = content.replace(/```(?:[\w]*)?[\n\r]/g, '').replace(/```/g, '')

  // Try to parse TITLE: and DESCRIPTION: format
  const titleMatch = content.match(/TITLE:\s*(.+?)(?:\n|DESCRIPTION:)/is)
  const descMatch = content.match(/DESCRIPTION:\s*(.+)/is)

  if (titleMatch && descMatch) {
    return {
      title: titleMatch[1].trim(),
      description: descMatch[1].trim(),
    }
  }

  // Fallback: split by newline, first line is title, rest is description
  const lines = content.split('\n').filter(l => l.trim())
  return {
    title: lines[0]?.trim() || content.trim(),
    description: lines.slice(1).join(' ').trim() || '',
  }
}
