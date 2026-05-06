import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'

type StrategyPhase = 'corporate' | 'competitive' | 'directional' | 'capabilities' | 'pillars-competitive'

interface DiscussRequest {
  projectId: string
  phase: StrategyPhase
  subStep?: string
  context: Record<string, any>
  messages: { role: 'user' | 'ai'; content: string }[]
}

// Allow up to 60s for AI generation
export const maxDuration = 60

/**
 * POST /api/strategies/copilot/discuss
 * AI conversational discussion about strategy results.
 * Context-aware: knows what phase the user is in and what data was generated.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const body: DiscussRequest = await request.json()
    const { projectId, phase, subStep, context, messages } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!phase) {
      return errorResponse('Phase is required')
    }

    if (!messages || messages.length === 0) {
      return errorResponse('Messages array is required')
    }

    // Build phase-specific context summary
    const contextSummary = buildContextSummary(phase, subStep, context)

    // Build conversation history
    const conversationHistory = messages.map(m =>
      `${m.role === 'user' ? 'User' : 'Strategy Copilot'}: ${m.content}`
    ).join('\n\n')

    const latestUserMessage = messages[messages.length - 1]?.content || ''

    // Build phase-specific instructions
    const phaseInstructions = buildPhaseInstructions(phase)

    const prompt = `You are the Strategy Copilot — an expert strategic advisor helping users understand and refine their strategy. You are currently in the "${phase}" phase${subStep ? ` (sub-step: ${subStep})` : ''}.

## Your Role
- Explain AI-generated strategy results in clear, conversational language
- Answer questions about why certain decisions or scores were made
- Help users understand trade-offs and implications
- Be concise but insightful (2-4 paragraphs max)
- Reference specific data from the context when answering

## Current Strategy Context
${contextSummary}
${phaseInstructions}

## Conversation So Far
${conversationHistory}

## User's Latest Question
${latestUserMessage}

## Instructions
- Answer the user's question directly, referencing the strategy context above
- Be specific — use actual values, names, and data points from the context
- If the user asks about something outside the current context, acknowledge it and redirect to what you can help with
- Keep responses conversational and professional
- Do NOT use markdown headers — use plain text with line breaks
- Do NOT repeat information the user can already see in the tab

Respond now as the Strategy Copilot:`

    let aiResponse: string
    try {
      aiResponse = await generateWithGemini(prompt, {
        model: 'gemini-2.5-flash',
        temperature: 0.7,
        maxOutputTokens: 2048,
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
      const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
      console.error('[CopilotDiscuss] Gemini AI Error:', errorMessage)
      return errorResponse(errorMessage, 500)
    }

    return successResponse({ response: aiResponse.trim() })
  } catch (error) {
    return handleApiError(error)
  }
}

function buildContextSummary(phase: StrategyPhase, subStep: string | undefined, context: Record<string, any>): string {
  switch (phase) {
    case 'corporate': {
      const d = context
      return `Portfolio Strategy (IE Matrix):
- IFE Score: ${d.ifeScore ?? 'N/A'}/4.0 (${d.ifeLabel ?? 'N/A'})
- EFE Score: ${d.efeScore ?? 'N/A'}/4.0 (${d.efeLabel ?? 'N/A'})
- IE Matrix Position: ${d.ieMatrixPosition ?? 'N/A'}
- IE Matrix Zone: ${d.ieMatrixZone ?? 'N/A'}
- Strategic Implication: ${d.strategicImplication ?? 'N/A'}
- Key Strengths: ${d.keyInternalDrivers?.strengths?.join('; ') ?? 'N/A'}
- Key Weaknesses: ${d.keyInternalDrivers?.weaknesses?.join('; ') ?? 'N/A'}
- Key Opportunities: ${d.keyExternalDrivers?.opportunities?.join('; ') ?? 'N/A'}
- Key Threats: ${d.keyExternalDrivers?.threats?.join('; ') ?? 'N/A'}`
    }

    case 'competitive': {
      const d = context
      const sub = subStep || 'assessment'
      let summary = `Competitive Strategy (${sub}):
- External Direction: ${d.externalDirection?.join(' & ') ?? 'N/A'}
- Internal Direction: ${d.internalDirection?.join(' & ') ?? 'N/A'}
- External Totals: BTC=${d.externalTotals?.btc ?? 'N/A'}%, BTS=${d.externalTotals?.bts ?? 'N/A'}%, BP=${d.externalTotals?.bp ?? 'N/A'}%
- Internal Totals: BTC=${d.internalTotals?.btc ?? 'N/A'}%, BTS=${d.internalTotals?.bts ?? 'N/A'}%, BP=${d.internalTotals?.bp ?? 'N/A'}%
- Alignment: ${d.isAligned ? 'Aligned' : 'Gap identified'} — ${d.alignmentMessage ?? 'N/A'}
- Overall Rationale: ${d.overallRationale ?? 'N/A'}
- Discipline: ${d.disciplineTitle ?? 'N/A'}`
      if (d.outcome) {
        summary += `\n- Discipline Reasoning: ${d.outcome.reasoning?.join('; ') ?? 'N/A'}`
        summary += `\n- Value Proposition Pillars: ${d.outcome.valueProposition?.map((p: any) => p.name).join(', ') ?? 'N/A'}`
      }
      return summary
    }

    case 'directional': {
      const d = context
      const sub = subStep || 'identification'
      let summary = `Directional Strategy (${sub}):`
      if (d.directions?.length) {
        summary += `\n- Directions (${d.directions.length} total): ${d.directions.map((dir: any) => `${dir.name} [${dir.category}]`).join(', ')}`
      }
      if (d.selectedCount !== undefined) {
        summary += `\n- Selected: ${d.selectedCount} directions`
      }
      if (d.cases?.length) {
        summary += `\n- Cases built for ${d.cases.length} directions`
      }
      if (d.rankings?.length) {
        summary += `\n- Rankings: ${d.rankings.map((r: any) => `${r.directionId}: ${r.score}`).join(', ')}`
      }
      if (d.yearPlan) {
        const y1Count = d.yearPlan.year1?.directions?.length ?? 0
        const y2Count = d.yearPlan.year2?.directions?.length ?? 0
        const y3Count = d.yearPlan.year3?.directions?.length ?? 0
        summary += `\n- Year Plan: Y1=${y1Count} directions, Y2=${y2Count} directions, Y3=${y3Count} directions`
      }
      return summary
    }

    case 'capabilities': {
      const d = context
      const sub = subStep || 'all'
      let summary = `Strategic Capabilities (${sub}):`
      if (d.capabilities?.length) {
        const core = d.capabilities.filter((c: any) => c.type === 'core')
        const pillars = d.capabilities.filter((c: any) => c.type === 'internal_pillar' || c.type === 'pillar')
        const enablers = d.capabilities.filter((c: any) => c.type === 'cross_cutting' || c.type === 'cross-cutting' || c.type === 'enabler')
        summary += `\n- Core Capabilities (${core.length}): ${core.map((c: any) => c.name).join(', ') || 'None'}`
        summary += `\n- Internal Pillars (${pillars.length}): ${pillars.map((c: any) => c.name).join(', ') || 'None'}`
        summary += `\n- Cross-Cutting Enablers (${enablers.length}): ${enablers.map((c: any) => c.name).join(', ') || 'None'}`
      }
      return summary
    }

    case 'pillars-competitive': {
      const d = context
      let summary = `Strategic Pillars — Competitive Discipline Recommendation:`
      summary += `\n- Recommended Discipline: ${d.discipline ?? 'N/A'}`
      if (d.explanation) {
        summary += `\n- Explanation: ${d.explanation}`
      }
      if (d.marketReasoning?.length) {
        summary += `\n- Market Reasoning:\n${d.marketReasoning.map((r: string, i: number) => `  ${i + 1}. ${r}`).join('\n')}`
      }
      if (d.internalEnablers?.length) {
        summary += `\n- Internal Enablers:\n${d.internalEnablers.map((r: string, i: number) => `  ${i + 1}. ${r}`).join('\n')}`
      }
      // Legacy format fallback
      if (!d.marketReasoning?.length && d.reasoning?.length) {
        summary += `\n- Reasoning:\n${d.reasoning.map((r: string, i: number) => `  ${i + 1}. ${r}`).join('\n')}`
      }
      return summary
    }

    default:
      return `Phase: ${phase}, Sub-step: ${subStep || 'N/A'}`
  }
}

function buildPhaseInstructions(phase: StrategyPhase): string {
  switch (phase) {
    case 'pillars-competitive':
      return `
## Phase-Specific Rules (CRITICAL)
- The three value disciplines are: "Best Product", "Best Total Cost", and "Best Total Solution"
- NEVER use "Operational Excellence", "Product Leadership", or "Customer Intimacy" — those are operating models, NOT value disciplines
- When explaining WHY a discipline was chosen, always lead with MARKET reasoning (customer demand, competitive dynamics, market trends)
- Internal capabilities (strengths, assets) are ENABLERS that support execution — they are NOT the primary reason for choosing a discipline
- The discipline is chosen because the MARKET rewards it, and the organization happens to have capabilities that enable it`
    default:
      return ''
  }
}
