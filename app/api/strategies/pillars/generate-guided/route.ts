import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError, type GenerateOptions } from '@/lib/ai/gemini'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { logActivity } from '@/lib/activity/logActivity'
import {
  buildCompetitiveRecommendPrompt,
  buildCompetitiveValuePropPrompt,
  buildPillarGenerationPrompt,
  buildYearAllocationPrompt,
  buildTacticsPrompt,
  buildPillarCoherencePrompt,
  type SwotData,
  type FoundationData,
} from '@/lib/ai/prompts/strategies/pillars'
import { getActiveInstruction } from '@/lib/ai/getActiveInstruction'

// Allow up to 60s for AI generation
export const maxDuration = 60

// Helper: normalize reasoning points — ensures both plain strings and {title,text} objects
// are converted to {title, text} format regardless of how the AI formats them.
function normalizeReasoningPoints(items: any[]): { title: string; text: string }[] {
  if (!Array.isArray(items)) return []
  return items.map(item => {
    if (typeof item === 'object' && item !== null && 'title' in item && 'text' in item) {
      return { title: String(item.title), text: String(item.text) }
    }
    if (typeof item === 'string') {
      // "**Title:** text" or "**Title**: text"
      const boldMatch = item.match(/^\*\*(.+?)\*\*:?\s*(.+)$/s)
      if (boldMatch) return { title: boldMatch[1].trim(), text: boldMatch[2].trim() }
      // "Title: text" where title is a short phrase (≤ 60 chars before first ": ")
      const colonIdx = item.indexOf(': ')
      if (colonIdx > 0 && colonIdx <= 60) {
        return { title: item.substring(0, colonIdx).trim(), text: item.substring(colonIdx + 2).trim() }
      }
      // Fallback: use first 4-5 words as title
      const words = item.split(' ')
      const cut = Math.min(5, Math.max(2, Math.ceil(words.length / 4)))
      return { title: words.slice(0, cut).join(' '), text: item }
    }
    return { title: '', text: String(item) }
  })
}

// Helper: generate + parse with one automatic retry on parse failure
async function generateAndParse(
  prompt: string,
  opts: GenerateOptions,
  label: string
): Promise<any> {
  let aiResponse = await generateWithGemini(prompt, opts)
  try {
    return parseAIJsonResponse(aiResponse)
  } catch {
    console.warn(`[${label}] First parse failed, retrying with lower temperature...`)
    console.warn(`[${label}] Raw (first 500 chars):`, aiResponse?.substring(0, 500))
    aiResponse = await generateWithGemini(prompt, { ...opts, temperature: 0.3 })
    return parseAIJsonResponse(aiResponse) // let it throw if retry also fails
  }
}

/**
 * POST /api/strategies/pillars/generate-guided
 * Generate strategic pillars for guided mode.
 *
 * Supports 6 actions:
 * - competitive-recommend: Recommend a competitive discipline + reasoning (Step 1A)
 * - competitive-value-prop: Generate value proposition canvas after discipline confirmed (Step 1B)
 * - generate: Generate 4-7 strategic pillars from SWOT clustering
 * - allocate: Allocate pillars to 3-year timeline
 * - tactics: Generate tactics per pillar per year
 * - coherence: Run simplified coherence check (SWOT coverage + Foundation alignment)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const body = await request.json()
    const { projectId, action, skipCache } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!action) {
      return errorResponse('Action is required (competitive-recommend, competitive-value-prop, generate, allocate, tactics, coherence)')
    }

    switch (action) {
      case 'competitive-recommend':
        return await handleCompetitiveRecommend(projectId, session.user.id, skipCache)
      case 'competitive-value-prop':
        return await handleCompetitiveValueProp(projectId, session.user.id, body.discipline, skipCache)
      // Legacy alias — maps to recommend for backward compat
      case 'competitive-simplified':
        return await handleCompetitiveRecommend(projectId, session.user.id, skipCache)
      case 'generate':
        return await handleGenerate(projectId, session.user.id, body.competitiveDiscipline, skipCache)
      case 'allocate':
        return await handleAllocate(projectId, session.user.id, body.pillars, skipCache)
      case 'tactics':
        return await handleTactics(projectId, session.user.id, body.pillars, skipCache)
      case 'coherence':
        return await handleCoherence(projectId, session.user.id, body.pillars, body.competitiveDiscipline, skipCache)
      default:
        return errorResponse(`Invalid action: ${action}. Must be one of: competitive-recommend, competitive-value-prop, generate, allocate, tactics, coherence`)
    }
  } catch (error) {
    if (error instanceof GeminiRateLimitError) {
      return NextResponse.json({
        success: false,
        error: error.message,
        rateLimitInfo: error.toJSON(),
      }, { status: 429 })
    }
    if (error instanceof GeminiServiceOverloadedError) {
      return NextResponse.json({
        success: false,
        error: error.message,
        serviceOverloadedInfo: error.toJSON(),
      }, { status: 503 })
    }
    return handleApiError(error)
  }
}

// ============================================
// HELPERS: Fetch SWOT and Foundation
// ============================================

async function fetchSwotAndFoundation(projectId: string): Promise<{ swot: SwotData; foundation: FoundationData }> {
  const [latestSwot, legacySwot, latestFoundation] = await Promise.all([
    prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.swotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.foundationIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
  ])

  const swotSource = latestSwot || legacySwot
  if (!swotSource) {
    throw new Error('NO_SWOT')
  }

  const swot: SwotData = {
    strengths: (swotSource.strengths as any[]) || [],
    weaknesses: (swotSource.weaknesses as any[]) || [],
    opportunities: (swotSource.opportunities as any[]) || [],
    threats: (swotSource.threats as any[]) || [],
  }

  const foundation: FoundationData = {
    mission: latestFoundation?.purpose || null,
    vision: latestFoundation?.northStar || null,
    values: latestFoundation?.coreValues || null,
    winningAspiration: latestFoundation?.winningAspiration || null,
  }

  return { swot, foundation }
}

// ============================================
// ACTION: COMPETITIVE-RECOMMEND (Step 1A)
// ============================================

async function handleCompetitiveRecommend(projectId: string, userId: string, skipCache?: boolean) {
  console.log('[PillarsGuided] Starting competitive-recommend for project:', projectId)

  let swot: SwotData
  let foundation: FoundationData
  try {
    const data = await fetchSwotAndFoundation(projectId)
    swot = data.swot
    foundation = data.foundation
  } catch (err: any) {
    if (err.message === 'NO_SWOT') {
      return errorResponse('No SWOT analysis found. Please generate SWOT first.')
    }
    throw err
  }

  const cacheKey = 'pillars-competitive-recommend-v4'
  const cacheInput = { swot, foundation }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[PillarsGuided] Using cached competitive-recommend response')
      return successResponse(cached)
    }
  }

  // Try DB instructions first, fall back to hardcoded
  const dbInstructions = await getActiveInstruction<string>('pillars', 'competitiveRecommend')

  const prompt = buildCompetitiveRecommendPrompt(swot, foundation, dbInstructions)
  const parsed = await generateAndParse(prompt, { maxOutputTokens: 4096, temperature: 0.7 }, 'PillarsCompetitiveRecommend')

  // Normalize reasoning arrays to always return {title, text} objects (AI may return plain strings)
  if (Array.isArray(parsed.marketReasoning)) {
    parsed.marketReasoning = normalizeReasoningPoints(parsed.marketReasoning)
  }
  if (Array.isArray(parsed.internalEnablers)) {
    parsed.internalEnablers = normalizeReasoningPoints(parsed.internalEnablers)
  }

  await setCachedResponse(cacheKey, cacheInput, parsed, projectId)

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: `Strategic Pillars — Recommended: ${parsed.discipline || 'N/A'}`,
  })

  return successResponse(parsed)
}

// ============================================
// ACTION: COMPETITIVE-VALUE-PROP (Step 1B)
// ============================================

async function handleCompetitiveValueProp(projectId: string, userId: string, discipline: string, skipCache?: boolean) {
  console.log('[PillarsGuided] Starting competitive-value-prop for project:', projectId)

  if (!discipline) {
    return errorResponse('Discipline is required for value proposition generation')
  }

  let swot: SwotData
  let foundation: FoundationData
  try {
    const data = await fetchSwotAndFoundation(projectId)
    swot = data.swot
    foundation = data.foundation
  } catch (err: any) {
    if (err.message === 'NO_SWOT') {
      return errorResponse('No SWOT analysis found.')
    }
    throw err
  }

  const cacheKey = 'pillars-competitive-valueprop-v3'
  const cacheInput = { swot, foundation, discipline }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[PillarsGuided] Using cached competitive-value-prop response')
      return successResponse(cached)
    }
  }

  // Try DB instructions first, fall back to hardcoded
  const dbInstructions = await getActiveInstruction<string>('pillars', 'competitiveValueProp')

  const prompt = buildCompetitiveValuePropPrompt(swot, foundation, discipline, dbInstructions)
  const parsed = await generateAndParse(prompt, { maxOutputTokens: 4096, temperature: 0.7 }, 'PillarsCompetitiveValueProp')

  await setCachedResponse(cacheKey, cacheInput, parsed, projectId)

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: `Strategic Pillars — Value Proposition (${discipline})`,
  })

  return successResponse(parsed)
}

// ============================================
// ACTION: GENERATE (Pillar Generation)
// ============================================

async function handleGenerate(projectId: string, userId: string, competitiveDiscipline: string, skipCache?: boolean) {
  console.log('[PillarsGuided] Starting pillar generation for project:', projectId)

  if (!competitiveDiscipline) {
    return errorResponse('Competitive discipline is required for pillar generation')
  }

  let swot: SwotData
  let foundation: FoundationData
  try {
    const data = await fetchSwotAndFoundation(projectId)
    swot = data.swot
    foundation = data.foundation
  } catch (err: any) {
    if (err.message === 'NO_SWOT') {
      return errorResponse('No SWOT analysis found. Please generate SWOT first.')
    }
    throw err
  }

  const cacheKey = 'pillars-generate-v3'
  const cacheInput = { swot, foundation, competitiveDiscipline }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[PillarsGuided] Using cached pillar generation response')
      return successResponse(cached)
    }
  }

  const prompt = buildPillarGenerationPrompt(swot, foundation, competitiveDiscipline)
  const parsed = await generateAndParse(prompt, { maxOutputTokens: 8192, temperature: 0.7 }, 'PillarsGenerate')

  // Extract pillars array (handle both { pillars: [...] } and [...] formats)
  const pillars = parsed.pillars || parsed

  await setCachedResponse(cacheKey, cacheInput, { pillars }, projectId)

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: `Strategic Pillars — ${Array.isArray(pillars) ? pillars.length : 0} pillars generated`,
  })

  return successResponse({ pillars })
}

// ============================================
// ACTION: ALLOCATE (Year Allocation)
// ============================================

async function handleAllocate(projectId: string, userId: string, pillars: any[], skipCache?: boolean) {
  console.log('[PillarsGuided] Starting year allocation for project:', projectId)

  if (!pillars || !Array.isArray(pillars) || pillars.length === 0) {
    return errorResponse('Pillars array is required for year allocation')
  }

  let foundation: FoundationData
  try {
    const data = await fetchSwotAndFoundation(projectId)
    foundation = data.foundation
  } catch (err: any) {
    if (err.message === 'NO_SWOT') {
      return errorResponse('No SWOT analysis found.')
    }
    throw err
  }

  const cacheKey = 'pillars-allocate-v5'
  const cacheInput = { pillarIds: pillars.map(p => p.id), foundation }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[PillarsGuided] Using cached year allocation response')
      return successResponse(cached)
    }
  }

  const prompt = buildYearAllocationPrompt(pillars, foundation)
  const parsed = await generateAndParse(prompt, { maxOutputTokens: 8192, temperature: 0.7 }, 'PillarsAllocate')

  // New format: pillarAllocations array + yearSummaries
  const pillarAllocations = parsed.pillarAllocations || []
  const yearSummaries = parsed.yearSummaries || {}
  await setCachedResponse(cacheKey, cacheInput, { pillarAllocations, yearSummaries }, projectId)

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: 'Strategic Pillars — Year Themes',
  })

  return successResponse({ pillarAllocations, yearSummaries })
}

// ============================================
// ACTION: TACTICS
// ============================================

async function handleTactics(projectId: string, userId: string, pillars: any[], skipCache?: boolean) {
  console.log('[PillarsGuided] Starting tactics generation for project:', projectId)

  if (!pillars || !Array.isArray(pillars) || pillars.length === 0) {
    return errorResponse('Pillars array is required for tactics generation')
  }

  const cacheKey = 'pillars-tactics-v4'
  const cacheInput = { pillarIds: pillars.map(p => p.id) }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[PillarsGuided] Using cached tactics response')
      return successResponse(cached)
    }
  }

  const prompt = buildTacticsPrompt(pillars)
  const parsed = await generateAndParse(prompt, { maxOutputTokens: 8192, temperature: 0.7 }, 'PillarsTactics')

  // New format: pillarTactics with year1 as array of { tactic, measure }
  const tactics = parsed.pillarTactics || parsed.tactics || []
  await setCachedResponse(cacheKey, cacheInput, { tactics }, projectId)

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: 'Strategic Pillars — Year 1 Tactics',
  })

  return successResponse({ tactics })
}

// ============================================
// ACTION: COHERENCE
// ============================================

async function handleCoherence(projectId: string, userId: string, pillars: any[], competitiveDiscipline?: string, skipCache?: boolean) {
  console.log('[PillarsGuided] Starting coherence check for project:', projectId)

  if (!pillars || !Array.isArray(pillars) || pillars.length === 0) {
    return errorResponse('Pillars array is required for coherence check')
  }

  let swot: SwotData
  let foundation: FoundationData
  try {
    const data = await fetchSwotAndFoundation(projectId)
    swot = data.swot
    foundation = data.foundation
  } catch (err: any) {
    if (err.message === 'NO_SWOT') {
      return errorResponse('No SWOT analysis found.')
    }
    throw err
  }

  const cacheKey = 'pillars-coherence-v1'
  const cacheInput = { pillarIds: pillars.map(p => p.id), swot, foundation }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[PillarsGuided] Using cached coherence response')
      return successResponse(cached)
    }
  }

  const prompt = buildPillarCoherencePrompt(pillars, swot, foundation, competitiveDiscipline)
  const parsed = await generateAndParse(prompt, { maxOutputTokens: 4096, temperature: 0.5 }, 'PillarsCoherence')

  await setCachedResponse(cacheKey, cacheInput, parsed, projectId)

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: `Strategic Pillars — Coherence (Score: ${parsed.overallScore || 'N/A'})`,
  })

  return successResponse(parsed)
}
