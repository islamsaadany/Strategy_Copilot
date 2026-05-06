import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { logActivity } from '@/lib/activity/logActivity'

function successResponse(data: any) {
  return NextResponse.json({ success: true, data })
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status })
}

// Allow up to 60s for AI generation
export const maxDuration = 60

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id

    const body = await request.json()
    const { projectId } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Fetch all strategy data in parallel (including Foundation for context)
    const [corporate, competitive, directional, capabilities, foundation] = await Promise.all([
      prisma.corporateStrategyIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.competitiveStrategyIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.directionalStrategyIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.coreCapabilitiesIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.generalSwotIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
    ])

    // Check completeness
    const hasAll = corporate && competitive && directional && capabilities
    if (!hasAll) {
      const missing = []
      if (!corporate) missing.push('Portfolio')
      if (!competitive) missing.push('Competitive')
      if (!directional) missing.push('Directional')
      if (!capabilities) missing.push('Capabilities')
      return errorResponse(`Missing strategy components: ${missing.join(', ')}. Complete all 4 before running coherence check.`)
    }

    // Derive zone name from selectedZone
    const zoneNames: Record<string, string> = {
      'grow_build': 'Grow & Build',
      'hold_maintain': 'Hold & Maintain',
      'harvest_divest': 'Harvest or Divest',
    }
    const selectedZone = (corporate as any).selectedZone || ''
    const zoneName = zoneNames[selectedZone] || selectedZone || 'N/A'

    // Build Foundation context
    let foundationContext = ''
    if (foundation) {
      const strengths = ((foundation as any).strengths || []).slice(0, 3)
      const weaknesses = ((foundation as any).weaknesses || []).slice(0, 3)
      foundationContext = `\n## Foundation (SWOT Summary)\nTop Strengths: ${strengths.map((s: any) => typeof s === 'string' ? s : s.title || s.description).join('; ') || 'N/A'}\nTop Weaknesses: ${weaknesses.map((w: any) => typeof w === 'string' ? w : w.title || w.description).join('; ') || 'N/A'}\n`
    }

    // Build coherence prompt
    const prompt = `You are a Strategy Coherence Analyst. Evaluate the alignment of these 4 strategy components:

## Portfolio Strategy
IFE Score: ${(corporate as any).ifeScore || 'N/A'}
EFE Score: ${(corporate as any).efeScore || 'N/A'}
IE Matrix Zone: ${selectedZone || 'N/A'}
IE Matrix Position: ${zoneName}
${foundationContext}
## Competitive Strategy
Primary Discipline: ${(competitive as any).disciplineTitle || 'N/A'}
Reasoning: ${(competitive as any).disciplineReasoning || 'N/A'}

## Directional Strategy
Directions: ${JSON.stringify((directional as any).directions || (directional as any).selectedDirections || [], null, 2)}

## Capabilities
Capabilities: ${JSON.stringify((capabilities as any).capabilities || [], null, 2)}

## Task
Analyze the coherence and alignment between these 4 strategy components. Check:
1. Portfolio → Competitive alignment (does the competitive discipline match the IE zone?)
2. Portfolio → Directional alignment (do the directions match the IE zone recommendations?)
3. Competitive → Directional alignment (do the directions support the competitive discipline?)
4. Directional → Capabilities alignment (do the capabilities enable the chosen directions?)
5. Overall strategic coherence (do all components tell a coherent story?)

**CRITICAL: Respond ONLY with valid JSON:**

{
  "overallScore": 85,
  "overallLabel": "Well Aligned",
  "items": [
    {
      "aspect": "Portfolio → Competitive Alignment",
      "status": "aligned",
      "finding": "The Operational Excellence discipline matches your Grow & Build zone...",
      "recommendation": null
    },
    {
      "aspect": "Directional → Capabilities Alignment",
      "status": "partial",
      "finding": "Most capabilities support chosen directions, but market expansion lacks...",
      "recommendation": "Consider adding a market intelligence capability..."
    }
  ],
  "summary": "Your strategy components are well aligned overall with minor gaps in..."
}

Status must be one of: "aligned", "partial", "misaligned"
overallScore: 0-100
overallLabel: "Well Aligned" (80+), "Mostly Aligned" (60-79), "Needs Work" (<60)
Include 5 items (one for each check above).
Do not include any text before or after the JSON.`

    let aiResponse: string
    try {
      aiResponse = await generateWithGemini(prompt, {
        model: 'gemini-2.5-flash',
        temperature: 0.5,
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

    const coherenceResult = parseAIJsonResponse(aiResponse)

    // Log activity
    if (userId) {
      await logActivity({
        projectId,
        userId,
        action: 'generated',
        targetType: 'strategy',
        targetName: `Strategy Coherence Check — Score: ${coherenceResult.overallScore}%`,
      })
    }

    return successResponse(coherenceResult)
  } catch (error) {
    console.error('Coherence check failed:', error)
    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred'
    return errorResponse(errorMessage, 500)
  }
}
