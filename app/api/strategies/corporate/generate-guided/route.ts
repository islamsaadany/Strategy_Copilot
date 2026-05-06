import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { logActivity } from '@/lib/activity/logActivity'

const CACHE_ENDPOINT = 'corporate-strategy-guided'

interface ScoreItem {
  item: string
  score: number
  rationale: string
}

interface GuidedCorporateResponse {
  ifeScore: number
  ifeLabel: string
  efeScore: number
  efeLabel: string
  keyInternalDrivers: {
    strengths: string[]
    weaknesses: string[]
  }
  keyExternalDrivers: {
    opportunities: string[]
    threats: string[]
  }
  ieMatrixPosition: string
  ieMatrixZone: string
  strategicImplication: string
  explanation?: string
  detailedScoring: {
    strengths: ScoreItem[]
    weaknesses: ScoreItem[]
    opportunities: ScoreItem[]
    threats: ScoreItem[]
  }
}

// Allow up to 60s for AI generation
export const maxDuration = 60

/**
 * POST /api/strategies/corporate/generate-guided
 * Generate a simplified corporate strategy view for the guided copilot.
 * Analyzes SWOT, calculates IFE/EFE scores, determines IE Matrix position,
 * and returns a concise strategic summary.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const body = await request.json()
    const { projectId, skipCache } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get latest SWOT - try GeneralSwotIteration first, fallback to legacy SwotIteration
    let latestSwot = await prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestSwot) {
      const legacySwot = await prisma.swotIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      })
      if (legacySwot) {
        latestSwot = legacySwot
      }
    }

    if (!latestSwot) {
      return errorResponse('No SWOT analysis found. Please generate SWOT first.')
    }

    const swot = {
      strengths: (latestSwot.strengths as any[]) || [],
      weaknesses: (latestSwot.weaknesses as any[]) || [],
      opportunities: (latestSwot.opportunities as any[]) || [],
      threats: (latestSwot.threats as any[]) || [],
    }

    const totalItems =
      swot.strengths.length +
      swot.weaknesses.length +
      swot.opportunities.length +
      swot.threats.length

    if (totalItems === 0) {
      return errorResponse('SWOT analysis has no items to analyze.')
    }

    // Get settings
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input
    const cacheInput = {
      swot: { id: latestSwot.id, version: latestSwot.version },
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
    }

    // Check cache first
    let guidedData: GuidedCorporateResponse | null = null
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<GuidedCorporateResponse>(
        CACHE_ENDPOINT,
        cacheInput,
        projectId
      )
      if (cachedResponse) {
        guidedData = cachedResponse
        console.log('[CorporateGuided] Using cached response')
      }
    }

    // If no cache hit, call AI
    if (!guidedData) {
      const formatSwotItems = (items: any[]) =>
        items.map((item: any) => {
          if (typeof item === 'string') return item
          return item.title || item.description || JSON.stringify(item)
        })

      const prompt = `You are a strategic planning expert. Analyze this SWOT data and produce a simplified corporate strategy assessment.

## SWOT Data

**Strengths:**
${formatSwotItems(swot.strengths).map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')}

**Weaknesses:**
${formatSwotItems(swot.weaknesses).map((w: string, i: number) => `${i + 1}. ${w}`).join('\n')}

**Opportunities:**
${formatSwotItems(swot.opportunities).map((o: string, i: number) => `${i + 1}. ${o}`).join('\n')}

**Threats:**
${formatSwotItems(swot.threats).map((t: string, i: number) => `${i + 1}. ${t}`).join('\n')}

## Scoring Instructions

Score each SWOT item from 1 to 4:
- Strengths: 4=Critical Strength, 3=Strong Strength, 2=Relevant Strength, 1=Moderate Strength
- Weaknesses: 4=Critical Weakness, 3=Significant Weakness, 2=Moderate Weakness, 1=Minor Weakness
- Opportunities: 4=Game-Changing Opportunity, 3=Strong Opportunity, 2=Moderate Opportunity, 1=Minor Opportunity
- Threats: 4=Existential Threat, 3=Serious Threat, 2=Moderate Threat, 1=Minor Threat

## Calculation Formulas

IFE Score = 1 + 3 * ((StrengthsAvg - WeaknessesAvg + 3) / 6)
EFE Score = 1 + 3 * ((OpportunitiesAvg - ThreatsAvg + 3) / 6)

Where StrengthsAvg, WeaknessesAvg, OpportunitiesAvg, ThreatsAvg are the averages of the respective scores.

IFE/EFE Labels:
- 3.0-4.0: "Strong"
- 2.5-2.99: "Above Average"
- 2.0-2.49: "Average"
- 1.0-1.99: "Weak"

## IE Matrix Zones

Based on IFE (x-axis) and EFE (y-axis):
- IFE Strong + EFE Strong = "Grow & Build" (green)
- IFE Strong + EFE Average = "Grow & Build" (green)
- IFE Average + EFE Strong = "Grow & Build" (green)
- IFE Average + EFE Average = "Hold & Maintain" (yellow)
- IFE Weak + EFE Average = "Hold & Maintain" (yellow)
- IFE Average + EFE Weak = "Hold & Maintain" (yellow)
- IFE Weak + EFE Strong = "Hold & Maintain" (yellow)
- IFE Strong + EFE Weak = "Hold & Maintain" (yellow)
- IFE Weak + EFE Weak = "Harvest or Divest" (red)

## Output

Return JSON with this EXACT structure:
{
  "ifeScore": <number 1.0-4.0>,
  "ifeLabel": "<Strong|Above Average|Average|Weak>",
  "efeScore": <number 1.0-4.0>,
  "efeLabel": "<Strong|Above Average|Average|Weak>",
  "keyInternalDrivers": {
    "strengths": ["<top 3 strengths from SWOT>"],
    "weaknesses": ["<top 2 weaknesses from SWOT>"]
  },
  "keyExternalDrivers": {
    "opportunities": ["<top 3 opportunities from SWOT>"],
    "threats": ["<top 2 threats from SWOT>"]
  },
  "ieMatrixPosition": "<Grow & Build|Hold & Maintain|Harvest or Divest>",
  "ieMatrixZone": "<green|yellow|red>",
  "strategicImplication": "<1-2 sentences about what this means for the organization>",
  "explanation": "<A conversational 3-5 sentence paragraph explaining the analysis in plain language. Address WHY the scores are what they are, what it means for the organization, and what the user should pay attention to. Write as if you're a strategy advisor briefing a CEO.>",
  "detailedScoring": {
    "strengths": [{"item": "<exact text>", "score": <1-4>, "rationale": "<why this score>"}],
    "weaknesses": [{"item": "<exact text>", "score": <1-4>, "rationale": "<why this score>"}],
    "opportunities": [{"item": "<exact text>", "score": <1-4>, "rationale": "<why this score>"}],
    "threats": [{"item": "<exact text>", "score": <1-4>, "rationale": "<why this score>"}]
  }
}

IMPORTANT:
- Score EVERY item in each category
- keyInternalDrivers.strengths should list the TOP 3 highest-scored strengths
- keyInternalDrivers.weaknesses should list the TOP 2 highest-scored weaknesses
- keyExternalDrivers.opportunities should list the TOP 3 highest-scored opportunities
- keyExternalDrivers.threats should list the TOP 2 highest-scored threats
- Ensure ifeScore and efeScore match the formula calculation
- Return ONLY valid JSON, no markdown or extra text`

      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: 'gemini-2.5-flash',
          temperature: 0.5,
          maxOutputTokens: 16384, // Large: must score every SWOT item with rationale
          jsonMode: true,
        })
      } catch (aiError) {
        if (aiError instanceof GeminiRateLimitError) {
          console.error('[CorporateGuided] Rate limit error:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            rateLimitInfo: aiError.toJSON(),
          }, { status: 429 })
        }
        if (aiError instanceof GeminiServiceOverloadedError) {
          console.error('[CorporateGuided] Service overloaded:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            serviceOverloadedInfo: aiError.toJSON(),
          }, { status: 503 })
        }
        const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
        console.error('[CorporateGuided] Gemini AI Error:', errorMessage)
        return errorResponse(errorMessage, 500)
      }

      try {
        guidedData = parseAIJsonResponse(aiResponse) as GuidedCorporateResponse

        // Ensure all required fields exist
        guidedData.detailedScoring = guidedData.detailedScoring || { strengths: [], weaknesses: [], opportunities: [], threats: [] }
        guidedData.detailedScoring.strengths = guidedData.detailedScoring.strengths || []
        guidedData.detailedScoring.weaknesses = guidedData.detailedScoring.weaknesses || []
        guidedData.detailedScoring.opportunities = guidedData.detailedScoring.opportunities || []
        guidedData.detailedScoring.threats = guidedData.detailedScoring.threats || []
        guidedData.keyInternalDrivers = guidedData.keyInternalDrivers || { strengths: [], weaknesses: [] }
        guidedData.keyExternalDrivers = guidedData.keyExternalDrivers || { opportunities: [], threats: [] }
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        console.error('[CorporateGuided] JSON Parse Error:', errorMsg)
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, guidedData, projectId)
    }

    // Save to CorporateStrategyIteration
    const latestIteration = await prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestIteration?.version ?? -1) + 1

    // Map zone name to DB zone key
    const zoneMap: Record<string, string> = {
      'Grow & Build': 'grow_build',
      'Hold & Maintain': 'hold_maintain',
      'Harvest or Divest': 'harvest_divest',
    }

    const newIteration = await prisma.corporateStrategyIteration.create({
      data: {
        projectId,
        version: nextVersion,
        strengthScores: guidedData.detailedScoring.strengths as any,
        weaknessScores: guidedData.detailedScoring.weaknesses as any,
        opportunityScores: guidedData.detailedScoring.opportunities as any,
        threatScores: guidedData.detailedScoring.threats as any,
        strengthsAvg: calculateAverage(guidedData.detailedScoring.strengths),
        weaknessesAvg: calculateAverage(guidedData.detailedScoring.weaknesses),
        opportunitiesAvg: calculateAverage(guidedData.detailedScoring.opportunities),
        threatsAvg: calculateAverage(guidedData.detailedScoring.threats),
        ifeScore: guidedData.ifeScore,
        efeScore: guidedData.efeScore,
        selectedZone: zoneMap[guidedData.ieMatrixPosition] || null,
        strategicMindset: guidedData.strategicImplication,
        confirmedAt: new Date(),
      },
    })

    // Log activity
    await logActivity({
      projectId,
      userId: session.user.id,
      action: 'generated',
      targetType: 'strategy',
      targetId: newIteration.id,
      targetName: 'Corporate Strategy (Guided)',
      details: {
        version: nextVersion,
        ifeScore: guidedData.ifeScore,
        efeScore: guidedData.efeScore,
        ieMatrixPosition: guidedData.ieMatrixPosition,
        mode: 'guided',
      },
    })

    return successResponse({
      ...guidedData,
      iterationId: newIteration.id,
      version: nextVersion,
      message: 'Corporate strategy analysis generated successfully.',
    })
  } catch (error) {
    return handleApiError(error)
  }
}

function calculateAverage(items: ScoreItem[]): number {
  if (!items || items.length === 0) return 2.5
  const sum = items.reduce((acc, item) => acc + item.score, 0)
  return Math.round((sum / items.length) * 100) / 100
}
