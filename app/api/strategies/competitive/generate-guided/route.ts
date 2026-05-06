import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { logActivity } from '@/lib/activity/logActivity'
import {
  getZone, getDirection, getGap, checkAlignment, getAlignmentMessage, disciplineInfo,
  externalFactors, internalFactors,
  calculateTotalsFromSelections,
  type Factor, type SelectionsState,
} from '@/lib/strategy/competitiveStrategyConfig'

const CACHE_ENDPOINT = 'competitive-strategy-guided-v3'

interface GuidedTotals {
  btc: number
  bts: number
  bp: number
  total: number
}

interface GuidedZone {
  label: string
  color: string
  bg: string
  border: string
  textColor: string
}

interface FactorSelection {
  btc: number
  bts: number
  bp: number
}

interface GuidedCompetitiveResponse {
  externalTotals: GuidedTotals
  internalTotals: GuidedTotals
  externalSelections: Record<string, FactorSelection>
  internalSelections: Record<string, FactorSelection>
  externalDirection: string[]
  internalDirection: string[]
  externalGap: number
  internalGap: number
  externalZone: GuidedZone
  internalZone: GuidedZone
  isAligned: boolean
  alignmentMessage: string
  overallRationale: string
  disciplineTitle: string
  explanation?: string
}

// Allow up to 60s for AI generation
export const maxDuration = 60

/**
 * POST /api/strategies/competitive/generate-guided
 * Generate competitive strategy results for guided mode.
 * AI analyzes SWOT + Corporate Strategy and produces a full competitive result
 * with external/internal totals, gap analysis, alignment, and rationale.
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

    // Get latest SWOT - try GeneralSwotIteration first, fallback to legacy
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

    // Get latest confirmed Corporate Strategy
    const latestCorporate = await prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (!latestCorporate) {
      return errorResponse('No Corporate Strategy found. Please generate Corporate Strategy first.')
    }

    // Get settings
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input
    const cacheInput = {
      swot: { id: latestSwot.id, version: latestSwot.version },
      corporate: { id: latestCorporate.id, version: latestCorporate.version },
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
    }

    // Check cache first
    let guidedData: GuidedCompetitiveResponse | null = null
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<GuidedCompetitiveResponse>(
        CACHE_ENDPOINT,
        cacheInput,
        projectId
      )
      if (cachedResponse) {
        guidedData = cachedResponse
        console.log('[CompetitiveGuided] Using cached response')
      }
    }

    // If no cache hit, call AI
    if (!guidedData) {
      const swot = {
        strengths: (latestSwot.strengths as any[]) || [],
        weaknesses: (latestSwot.weaknesses as any[]) || [],
        opportunities: (latestSwot.opportunities as any[]) || [],
        threats: (latestSwot.threats as any[]) || [],
      }

      const formatSwotItems = (items: any[]) =>
        items.map((item: any) => {
          if (typeof item === 'string') return item
          return item.title || item.description || JSON.stringify(item)
        })

      // Get zone display name
      const zoneNames: Record<string, string> = {
        'grow_build': 'Grow & Build',
        'hold_maintain': 'Hold & Maintain',
        'harvest_divest': 'Harvest or Divest',
      }
      const zoneName = latestCorporate.selectedZone
        ? zoneNames[latestCorporate.selectedZone] || latestCorporate.selectedZone
        : 'Unknown'

      // Build concise factor list for the prompt (names + short discipline options only)
      const formatFactors = (factors: Factor[]) =>
        factors.map(f =>
          `${f.id}. ${f.name} — BTC: ${f.btc.title} | BTS: ${f.bts.title} | BP: ${f.bp.title}`
        ).join('\n')

      const prompt = `You are a strategic planning expert conducting a Value Discipline competitive analysis using Treacy & Wiersema's framework. Analyze each competitive factor individually based on the organization's SWOT analysis and Corporate Strategy results.

## SWOT Summary

**Strengths:**
${formatSwotItems(swot.strengths).map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')}

**Weaknesses:**
${formatSwotItems(swot.weaknesses).map((w: string, i: number) => `${i + 1}. ${w}`).join('\n')}

**Opportunities:**
${formatSwotItems(swot.opportunities).map((o: string, i: number) => `${i + 1}. ${o}`).join('\n')}

**Threats:**
${formatSwotItems(swot.threats).map((t: string, i: number) => `${i + 1}. ${t}`).join('\n')}

## Corporate Strategy (IE Matrix)

- IFE Score: ${latestCorporate.ifeScore || 'N/A'}
- EFE Score: ${latestCorporate.efeScore || 'N/A'}
- IE Matrix Zone: ${zoneName}
- Strategic Mindset: ${latestCorporate.strategicMindset || 'N/A'}

## Value Disciplines

- **BTC (Best Total Cost)** — Operational Excellence
- **BTS (Best Total Solution)** — Customer Intimacy
- **BP (Best Product)** — Product Leadership

## Task

For EACH factor below, assign a score to EACH discipline:
- 2 = Strong match / fully describes the organization's situation
- 1 = Partial match / somewhat relevant
- 0 = Not relevant / does not apply

### EXTERNAL DYNAMICS (10 factors — what the market demands)

${formatFactors(externalFactors)}

### INTERNAL DYNAMICS (10 factors — what the organization is built for)

${formatFactors(internalFactors)}

## Output

Return JSON:
{
  "externalSelections": {
    "1": { "btc": 0|1|2, "bts": 0|1|2, "bp": 0|1|2 },
    "2": { "btc": 0|1|2, "bts": 0|1|2, "bp": 0|1|2 },
    ...
    "10": { "btc": 0|1|2, "bts": 0|1|2, "bp": 0|1|2 }
  },
  "internalSelections": {
    "1": { "btc": 0|1|2, "bts": 0|1|2, "bp": 0|1|2 },
    "2": { "btc": 0|1|2, "bts": 0|1|2, "bp": 0|1|2 },
    ...
    "10": { "btc": 0|1|2, "bts": 0|1|2, "bp": 0|1|2 }
  },
  "overallRationale": "<2-3 sentences about the overall competitive positioning given SWOT and IE Matrix>",
  "explanation": "<A conversational 3-5 sentence paragraph explaining the competitive analysis results in plain language. Explain what the market demands vs what the organization is built for, whether they're aligned, and what this means strategically. Write as if you're a strategy advisor briefing a CEO.>"
}

IMPORTANT:
- You MUST score ALL 10 external AND all 10 internal factors (keys "1" through "10")
- Each factor MUST have btc, bts, and bp scores (0, 1, or 2)
- For each factor, at least one discipline should score 2 (strongest match)
- Reference SWOT items and IE Matrix in your rationale
- Return ONLY valid JSON, no markdown or extra text`

      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: 'gemini-2.5-flash',
          temperature: 0.7,
          maxOutputTokens: 8192,
          jsonMode: true,
        })
      } catch (aiError) {
        if (aiError instanceof GeminiRateLimitError) {
          console.error('[CompetitiveGuided] Rate limit error:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            rateLimitInfo: aiError.toJSON(),
          }, { status: 429 })
        }
        if (aiError instanceof GeminiServiceOverloadedError) {
          console.error('[CompetitiveGuided] Service overloaded:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            serviceOverloadedInfo: aiError.toJSON(),
          }, { status: 503 })
        }
        const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
        console.error('[CompetitiveGuided] Gemini AI Error:', errorMessage)
        return errorResponse(errorMessage, 500)
      }

      try {
        const parsed = parseAIJsonResponse(aiResponse) as {
          externalSelections: Record<string, { btc: number; bts: number; bp: number }>
          internalSelections: Record<string, { btc: number; bts: number; bp: number }>
          overallRationale: string
          explanation?: string
        }

        // Convert AI selections to SelectionsState format for calculation
        const toSelectionsState = (aiSelections: Record<string, { btc: number; bts: number; bp: number }>, factors: Factor[]): SelectionsState => {
          const state: SelectionsState = {}
          factors.forEach(f => {
            const sel = aiSelections[String(f.id)]
            if (sel) {
              state[f.id] = {
                btc: Math.min(2, Math.max(0, Math.round(sel.btc))) as 0 | 1 | 2,
                bts: Math.min(2, Math.max(0, Math.round(sel.bts))) as 0 | 1 | 2,
                bp: Math.min(2, Math.max(0, Math.round(sel.bp))) as 0 | 1 | 2,
              }
            } else {
              state[f.id] = { btc: 0, bts: 0, bp: 0 }
            }
          })
          return state
        }

        const extSelState = toSelectionsState(parsed.externalSelections || {}, externalFactors)
        const intSelState = toSelectionsState(parsed.internalSelections || {}, internalFactors)

        // Calculate totals from selections (same formula as tool mode)
        const externalTotals: GuidedTotals = calculateTotalsFromSelections(extSelState, externalFactors)
        const internalTotals: GuidedTotals = calculateTotalsFromSelections(intSelState, internalFactors)

        // Preserve the raw selections in response-friendly format
        const externalSelections: Record<string, FactorSelection> = {}
        const internalSelections: Record<string, FactorSelection> = {}
        externalFactors.forEach(f => { externalSelections[String(f.id)] = extSelState[f.id] || { btc: 0, bts: 0, bp: 0 } })
        internalFactors.forEach(f => { internalSelections[String(f.id)] = intSelState[f.id] || { btc: 0, bts: 0, bp: 0 } })

        // Calculate gap analysis using config functions
        const externalDirection = getDirection(externalTotals)
        const internalDirection = getDirection(internalTotals)
        const externalGap = getGap(externalTotals)
        const internalGap = getGap(internalTotals)
        const externalZone = getZone(externalGap)
        const internalZone = getZone(internalGap)
        const isAligned = checkAlignment(externalDirection, internalDirection)
        const alignmentMessage = getAlignmentMessage(isAligned, externalDirection, internalDirection)

        // Determine discipline title from external direction (market demands)
        const primaryKey = externalDirection[0]?.toLowerCase() as 'btc' | 'bts' | 'bp' | undefined
        const primaryInfo = primaryKey ? disciplineInfo[primaryKey] : disciplineInfo.btc
        const disciplineTitle = `${primaryInfo.fullName} - ${primaryInfo.subtitle}`

        guidedData = {
          externalTotals,
          internalTotals,
          externalSelections,
          internalSelections,
          externalDirection,
          internalDirection,
          externalGap,
          internalGap,
          externalZone,
          internalZone,
          isAligned,
          alignmentMessage,
          overallRationale: parsed.overallRationale || '',
          disciplineTitle,
          explanation: parsed.explanation || '',
        }
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        console.error('[CompetitiveGuided] JSON Parse Error:', errorMsg)
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, guidedData, projectId)
    }

    // Save to CompetitiveStrategyIteration
    const latestIteration = await prisma.competitiveStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestIteration?.version ?? -1) + 1

    const newIteration = await prisma.competitiveStrategyIteration.create({
      data: {
        projectId,
        version: nextVersion,
        externalRankings: guidedData.externalSelections as any,
        internalRankings: guidedData.internalSelections as any,
        externalTotals: guidedData.externalTotals as any,
        internalTotals: guidedData.internalTotals as any,
        externalDirection: guidedData.externalDirection as any,
        internalDirection: guidedData.internalDirection as any,
        externalGap: guidedData.externalGap,
        internalGap: guidedData.internalGap,
        isAligned: guidedData.isAligned,
        alignmentMessage: guidedData.alignmentMessage,
        disciplineTitle: guidedData.disciplineTitle || null,
        disciplineReasoning: guidedData.overallRationale || null,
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
      targetName: 'Competitive Strategy (Guided)',
      details: {
        version: nextVersion,
        primaryDiscipline: guidedData.disciplineTitle,
        externalDirection: guidedData.externalDirection,
        internalDirection: guidedData.internalDirection,
        mode: 'guided',
      },
    })

    return successResponse({
      ...guidedData,
      iterationId: newIteration.id,
      version: nextVersion,
      message: 'Competitive strategy analysis generated successfully.',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
