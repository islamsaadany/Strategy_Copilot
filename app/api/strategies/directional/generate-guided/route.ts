import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError, type GenerateOptions } from '@/lib/ai/gemini'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { logActivity } from '@/lib/activity/logActivity'

// Allow up to 60s for AI generation (default is too short for multi-step prompts)
export const maxDuration = 60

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
 * POST /api/strategies/directional/generate-guided
 * Generate simplified directional strategy for guided mode.
 *
 * Supports 4 actions:
 * - identify: Recommend 5-8 strategic directions grouped by type
 * - cases: Generate simplified business cases for each direction
 * - score: Score each direction on Urgency x Importance x Ease
 * - map: Distribute directions across Year 1/2/3 with tactics
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const body = await request.json()
    const { projectId, action, skipCache, directions: inputDirections } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!action) {
      return errorResponse('Action is required (identify, cases, score, map, themes)')
    }

    const { yearPlan: inputYearPlan } = body

    switch (action) {
      case 'identify':
        return handleIdentify(projectId, session.user.id, skipCache)
      case 'cases':
        return handleCases(projectId, session.user.id, inputDirections, skipCache)
      case 'score':
        return handleScore(projectId, session.user.id, inputDirections, skipCache)
      case 'map':
        return handleMap(projectId, session.user.id, inputDirections, skipCache)
      case 'themes':
        return handleThemes(projectId, session.user.id, inputDirections, inputYearPlan, skipCache)
      default:
        return errorResponse(`Invalid action: ${action}. Must be one of: identify, cases, score, map, themes`)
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
// ACTION: IDENTIFY
// ============================================

async function handleIdentify(projectId: string, userId: string, skipCache?: boolean) {
  console.log('[DirectionalGuided] Starting identification for project:', projectId)

  // Fetch all required prior data
  const [latestSwot, legacySwot, latestCorporate, latestCompetitive, settings] = await Promise.all([
    prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.swotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.competitiveStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.settings.findUnique({
      where: { id: 'global' },
    }),
  ])

  const swotSource = latestSwot || legacySwot
  if (!swotSource) {
    return errorResponse('No SWOT analysis found. Please generate SWOT first.')
  }
  if (!latestCorporate) {
    return errorResponse('No Corporate Strategy found. Please complete Corporate Strategy first.')
  }
  if (!latestCompetitive) {
    return errorResponse('No Competitive Strategy found. Please complete Competitive Strategy first.')
  }

  const cacheKey = 'directional-strategy-guided-identify'
  const cacheInput = {
    swot: { id: swotSource.id, version: swotSource.version },
    corporate: { id: latestCorporate.id, version: latestCorporate.version },
    competitive: { id: latestCompetitive.id, version: latestCompetitive.version },
  }

  // Check cache
  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[DirectionalGuided] Using cached identify response')
      return successResponse(cached)
    }
  }

  const swot = {
    strengths: (swotSource.strengths as any[]) || [],
    weaknesses: (swotSource.weaknesses as any[]) || [],
    opportunities: (swotSource.opportunities as any[]) || [],
    threats: (swotSource.threats as any[]) || [],
  }

  const formatItems = (items: any[]) =>
    items.map((item: any) => typeof item === 'string' ? item : item.title || item.description || JSON.stringify(item))

  const zoneNames: Record<string, string> = {
    'grow_build': 'Grow & Build',
    'hold_maintain': 'Hold & Maintain',
    'harvest_divest': 'Harvest or Divest',
  }
  const zoneName = latestCorporate.selectedZone
    ? zoneNames[latestCorporate.selectedZone] || latestCorporate.selectedZone
    : 'Unknown'

  const prompt = `You are a strategic planning expert. Based on the SWOT, Corporate Strategy (IE Matrix), and Competitive Strategy, recommend 5-8 strategic directions.

## SWOT Summary
**Strengths:** ${formatItems(swot.strengths).join('; ')}
**Weaknesses:** ${formatItems(swot.weaknesses).join('; ')}
**Opportunities:** ${formatItems(swot.opportunities).join('; ')}
**Threats:** ${formatItems(swot.threats).join('; ')}

## Corporate Strategy
- IE Matrix Zone: ${zoneName}
- IFE Score: ${latestCorporate.ifeScore || 'N/A'}
- EFE Score: ${latestCorporate.efeScore || 'N/A'}
- Strategic Mindset: ${latestCorporate.strategicMindset || 'N/A'}

## Competitive Strategy
- Primary Discipline: ${latestCompetitive.disciplineTitle || 'N/A'}
- Reasoning: ${latestCompetitive.disciplineReasoning || 'N/A'}

## Direction Categories
- **Growth**: Market Penetration, Market Development, Product Development, Diversification
- **Integration**: Backward Integration, Forward Integration, Horizontal Integration
- **Defensive**: Retrenchment, Divestiture, Liquidation, Turnaround

## Task
Recommend 5-8 strategic directions WITH a simplified business case for each. For each direction:
- Mark whether it's "recommended" (true/false) based on strategic fit
- Provide a reason for recommendation or non-recommendation
- Group by category (Growth, Integration, Defensive)
- Include supporting factors (from SWOT strengths/opportunities), opposing factors (from SWOT weaknesses/threats), and cost of lost opportunity
- Prefer Growth directions for Grow & Build zones, mix for Hold & Maintain, Defensive for Harvest or Divest

## Output
Return JSON:
{
  "directions": [
    {
      "id": "<kebab-case-id>",
      "name": "<Direction Name>",
      "description": "<1-2 sentences describing this direction>",
      "category": "<Growth|Integration|Defensive>",
      "recommended": <boolean>,
      "reason": "<1-2 sentences explaining recommendation or non-recommendation>",
      "factorsFor": ["<supporting factor 1>", "<supporting factor 2>", "<supporting factor 3>"],
      "factorsAgainst": ["<opposing factor 1>", "<opposing factor 2>"],
      "costOfLostOpportunity": "<What we risk by not pursuing this direction>"
    }
  ],
  "explanation": "<A conversational 3-5 sentence paragraph explaining the strategic directions in plain language. Explain why you recommended these specific directions given the IE Matrix zone and competitive discipline. Mention how the directions connect to SWOT findings. Write as a strategy advisor briefing a CEO.>"
}

IMPORTANT:
- Include 5-8 directions total
- At least 3 should be recommended=true
- At least 1 non-recommended for contrast
- Each direction must have 2-4 factorsFor and 1-3 factorsAgainst referencing SWOT items
- IDs must be unique kebab-case strings
- Return ONLY valid JSON`

  const result = await generateAndParse(prompt, {
    model: 'gemini-2.5-flash',
    temperature: 0.7,
    maxOutputTokens: 8192,
    jsonMode: true,
  }, 'DirectionalGuided:identify')

  // Validate AI returned actual directions before caching
  if (!result.directions || !Array.isArray(result.directions) || result.directions.length === 0) {
    console.error('[DirectionalGuided] AI returned empty directions, not caching')
    return errorResponse('AI did not return any strategic directions. Please try again.')
  }

  // Cache and log
  await setCachedResponse(cacheKey, cacheInput, result, projectId)

  // Persist directions (with inline cases) to DB so they survive tab switches
  try {
    const dirs = result.directions || []
    // Extract inline case data from directions
    const cases = dirs
      .filter((d: any) => d.factorsFor || d.factorsAgainst || d.costOfLostOpportunity)
      .map((d: any) => ({
        directionId: d.id,
        factorsFor: d.factorsFor || [],
        factorsAgainst: d.factorsAgainst || [],
        costOfLostOpportunity: d.costOfLostOpportunity || '',
      }))

    const latestIteration = await prisma.directionalStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (latestIteration) {
      await prisma.directionalStrategyIteration.update({
        where: { id: latestIteration.id },
        data: {
          directions: dirs,
          cases: cases.length > 0 ? cases : undefined,
          currentPhase: 'identification',
          completedPhases: ['identification'],
        },
      })
    } else {
      await prisma.directionalStrategyIteration.create({
        data: {
          projectId,
          version: 1,
          directions: dirs,
          cases: cases.length > 0 ? cases : undefined,
          currentPhase: 'identification',
          completedPhases: ['identification'],
        },
      })
    }
  } catch (saveErr) {
    console.error('[DirectionalGuided:identify] Failed to persist directions to DB:', saveErr)
  }

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: 'Directional Strategy - Identify (Guided)',
    details: {
      action: 'identify',
      directionCount: result.directions?.length || 0,
      mode: 'guided',
    },
  })

  return successResponse(result)
}

// ============================================
// ACTION: CASES
// ============================================

async function handleCases(projectId: string, userId: string, directions: any[], skipCache?: boolean) {
  console.log('[DirectionalGuided] Starting case building for', directions?.length, 'directions')

  if (!directions || !Array.isArray(directions) || directions.length === 0) {
    return errorResponse('Directions array is required for case building')
  }

  // Fetch SWOT for context
  const [latestSwot, legacySwot, latestCorporate] = await Promise.all([
    prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.swotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
    prisma.corporateStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    }),
  ])

  const swotSource = latestSwot || legacySwot

  const swot = swotSource ? {
    strengths: (swotSource.strengths as any[]) || [],
    weaknesses: (swotSource.weaknesses as any[]) || [],
    opportunities: (swotSource.opportunities as any[]) || [],
    threats: (swotSource.threats as any[]) || [],
  } : null

  const formatItems = (items: any[]) =>
    items.map((item: any) => typeof item === 'string' ? item : item.title || item.description || JSON.stringify(item))

  const cacheKey = 'directional-strategy-guided-cases'
  const cacheInput = {
    directionIds: directions.map((d: any) => d.id).sort(),
    swotId: swotSource?.id,
    corporateId: latestCorporate?.id,
  }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[DirectionalGuided] Using cached cases response')
      return successResponse(cached)
    }
  }

  const directionsList = directions.map((d: any) =>
    `- ${d.name} (${d.id}): ${d.description || 'No description'} [Category: ${d.category || 'Unknown'}]`
  ).join('\n')

  const prompt = `You are a strategic planning expert. Generate simplified business cases for each strategic direction.

## Directions to Evaluate
${directionsList}

${swot ? `## SWOT Context
**Strengths:** ${formatItems(swot.strengths).join('; ')}
**Weaknesses:** ${formatItems(swot.weaknesses).join('; ')}
**Opportunities:** ${formatItems(swot.opportunities).join('; ')}
**Threats:** ${formatItems(swot.threats).join('; ')}` : ''}

${latestCorporate ? `## Corporate Strategy Context
- IE Zone: ${latestCorporate.selectedZone || 'N/A'}
- IFE: ${latestCorporate.ifeScore || 'N/A'}, EFE: ${latestCorporate.efeScore || 'N/A'}` : ''}

## Task
For each direction, provide a simplified business case with:
1. factorsFor: 3-4 supporting factors (from SWOT strengths/opportunities)
2. factorsAgainst: 2-3 opposing factors (from SWOT weaknesses/threats)
3. costOfLostOpportunity: What happens if we DON'T pursue this direction (1-2 sentences)

## Output
Return JSON:
{
  "cases": [
    {
      "directionId": "<matching id from input>",
      "factorsFor": ["<factor 1>", "<factor 2>", "<factor 3>"],
      "factorsAgainst": ["<factor 1>", "<factor 2>"],
      "costOfLostOpportunity": "<What we risk by not pursuing this>"
    }
  ]
}

IMPORTANT:
- Generate a case for EVERY direction provided
- Each directionId must match exactly one of the input direction IDs
- factorsFor should reference actual SWOT strengths/opportunities where possible
- factorsAgainst should reference actual SWOT weaknesses/threats where possible
- Return ONLY valid JSON`

  const result = await generateAndParse(prompt, {
    model: 'gemini-2.5-flash',
    temperature: 0.7,
    maxOutputTokens: 8192,
    jsonMode: true,
  }, 'DirectionalGuided:cases')

  // Validate and normalize case directionIds to match actual direction IDs
  const directionIds = directions.map((d: any) => d.id)
  if (result.cases && Array.isArray(result.cases)) {
    // Build a lookup from various forms of direction ID to the canonical ID
    const idLookup = new Map<string, string>()
    for (const d of directions) {
      const id = d.id as string
      idLookup.set(id, id)
      idLookup.set(id.toLowerCase(), id)
      idLookup.set(id.replace(/-/g, ''), id) // no-hyphen form
      idLookup.set(id.replace(/-/g, '_'), id) // underscore form
      // Also map the direction name (lowered, kebab-ified)
      if (d.name) {
        const nameKebab = (d.name as string).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        idLookup.set(nameKebab, id)
      }
    }

    result.cases = result.cases.map((c: any, idx: number) => {
      const matchedId = idLookup.get(c.directionId) || idLookup.get(c.directionId?.toLowerCase())
      if (matchedId) {
        return { ...c, directionId: matchedId }
      }
      // Fallback: assign by index if ID doesn't match
      if (idx < directionIds.length) {
        console.warn(`[DirectionalGuided] Case directionId "${c.directionId}" didn't match any direction, assigning by index to "${directionIds[idx]}"`)
        return { ...c, directionId: directionIds[idx] }
      }
      return c
    })

    // Ensure every direction has a case — fill gaps with placeholder
    const coveredIds = new Set(result.cases.map((c: any) => c.directionId))
    for (const id of directionIds) {
      if (!coveredIds.has(id)) {
        console.warn(`[DirectionalGuided] No case generated for direction "${id}", adding placeholder`)
        result.cases.push({
          directionId: id,
          factorsFor: ['Strategic fit with current position'],
          factorsAgainst: ['Requires further analysis'],
          costOfLostOpportunity: 'Potential missed opportunity if not explored further.',
        })
      }
    }
  }

  await setCachedResponse(cacheKey, cacheInput, result, projectId)
  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: 'Directional Strategy - Cases (Guided)',
    details: {
      action: 'cases',
      caseCount: result.cases?.length || 0,
      mode: 'guided',
    },
  })

  return successResponse(result)
}

// ============================================
// ACTION: SCORE
// ============================================

async function handleScore(projectId: string, userId: string, directions: any[], skipCache?: boolean) {
  console.log('[DirectionalGuided] Starting scoring for', directions?.length, 'directions')

  if (!directions || !Array.isArray(directions) || directions.length === 0) {
    return errorResponse('Directions array with cases is required for scoring')
  }

  const cacheKey = 'directional-strategy-guided-score'
  const cacheInput = {
    directionIds: directions.map((d: any) => d.id).sort(),
  }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[DirectionalGuided] Using cached score response')
      return successResponse(cached)
    }
  }

  const directionsList = directions.map((d: any) => {
    const caseInfo = d.case
      ? `\n    Factors For: ${(d.case.factorsFor || []).join('; ')}\n    Factors Against: ${(d.case.factorsAgainst || []).join('; ')}\n    Cost of Lost Opportunity: ${d.case.costOfLostOpportunity || 'N/A'}`
      : ''
    return `- ${d.name} (${d.id}): ${d.description || 'No description'} [Category: ${d.category || 'Unknown'}]${caseInfo}`
  }).join('\n')

  const prompt = `You are a strategic planning expert. Score each strategic direction on three criteria to produce a priority ranking.

## Directions to Score
${directionsList}

## Scoring Criteria (1-5 scale each)

1. **Urgency** (1-5): How time-sensitive is this direction? Will delay significantly reduce its value?
   - 5 = Critical now, major competitive disadvantage if delayed
   - 3 = Important but can wait 1-2 quarters
   - 1 = No time pressure

2. **Importance** (1-5): How significant is this for long-term strategic success?
   - 5 = Core to achieving strategic vision
   - 3 = Contributes meaningfully but not essential
   - 1 = Nice to have

3. **Ease** (1-5): How feasible is implementation given current capabilities?
   - 5 = Can execute immediately with existing resources
   - 3 = Requires moderate investment/capability building
   - 1 = Major transformation needed

## Composite Score Formula
Score = Urgency × Importance × Ease (Multiplicative Formula)
This produces a 1-125 score. A low score in ANY dimension significantly reduces priority.
- (5, 5, 5) = 125 (maximum)
- (4, 4, 4) = 64
- (3, 3, 3) = 27
- 100+ : Highest priority, definite Year 1
- 60-99 : High priority, likely Year 1
- 30-59 : Medium priority, Year 1 or 2
- 15-29 : Lower priority, Year 2 or 3
- Below 15 : Reconsider inclusion

## Output
Return JSON:
{
  "rankings": [
    {
      "directionId": "<matching id>",
      "score": <1-125 composite score>,
      "urgency": <1.0-5.0>,
      "importance": <1.0-5.0>,
      "ease": <1.0-5.0>,
      "rationale": "<1-2 sentences explaining this ranking>"
    }
  ],
  "explanation": "<A conversational 3-5 sentence paragraph explaining the scoring rationale in plain language. Highlight which directions scored highest and why, any surprising rankings, and what the scoring pattern tells us about strategic priorities. Write as a strategy advisor.>"
}

IMPORTANT:
- Score EVERY direction provided
- Rankings should be sorted by score (highest first)
- Score must be calculated using the multiplicative formula: Urgency × Importance × Ease
- All scores should be differentiated (avoid identical scores)
- Return ONLY valid JSON`

  const result = await generateAndParse(prompt, {
    model: 'gemini-2.5-flash',
    temperature: 0.7,
    maxOutputTokens: 4096,
    jsonMode: true,
  }, 'DirectionalGuided:score')

  // Sort rankings by score descending
  if (result.rankings && Array.isArray(result.rankings)) {
    result.rankings.sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
  }

  await setCachedResponse(cacheKey, cacheInput, result, projectId)

  // Persist scores to DB so they survive tab switches
  try {
    const latestIteration = await prisma.directionalStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })
    if (latestIteration) {
      await prisma.directionalStrategyIteration.update({
        where: { id: latestIteration.id },
        data: {
          scores: result.rankings,
          currentPhase: 'scoring',
          completedPhases: ['identification', 'case_building', 'scoring'],
        },
      })
    }
  } catch (saveErr) {
    console.error('[DirectionalGuided:score] Failed to persist scores to DB:', saveErr)
  }

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: 'Directional Strategy - Score (Guided)',
    details: {
      action: 'score',
      rankingCount: result.rankings?.length || 0,
      mode: 'guided',
    },
  })

  return successResponse(result)
}

// ============================================
// ACTION: MAP
// ============================================

async function handleMap(projectId: string, userId: string, directions: any[], skipCache?: boolean) {
  console.log('[DirectionalGuided] Starting year mapping for', directions?.length, 'directions')

  if (!directions || !Array.isArray(directions) || directions.length === 0) {
    return errorResponse('Scored directions array is required for mapping')
  }

  const cacheKey = 'directional-strategy-guided-map'
  const cacheInput = {
    directionIds: directions.map((d: any) => d.id).sort(),
    scores: directions.map((d: any) => ({ id: d.id, score: d.score })),
  }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[DirectionalGuided] Using cached map response')
      return successResponse(cached)
    }
  }

  const directionsList = directions.map((d: any) =>
    `- ${d.name} (${d.id}): Score=${d.score || 'N/A'}, Urgency=${d.urgency || 'N/A'}, Importance=${d.importance || 'N/A'}, Ease=${d.ease || 'N/A'}, Category=${d.category || 'Unknown'}`
  ).join('\n')

  const prompt = `You are a strategic planning expert. Allocate scored strategic directions across a 3-year implementation timeline.

## Scored Directions (ranked by priority)
${directionsList}

## Allocation Guidelines
- A direction can span **one or more years** — many strategic initiatives run across multiple years.
- **Year 1 (Foundation & Quick Wins):** High-urgency and high-ease directions start here. Almost all directions should be active in Year 1.
- **Year 2 (Growth & Scale):** Directions that need sustained effort continue from Year 1. Medium-urgency directions may start here.
- **Year 3 (Expand & Optimize):** Long-running directions continue. Lower-urgency but important directions may start or end here.

## Output
Return JSON:
{
  "yearAllocation": [
    {
      "directionId": "<matching id>",
      "years": [1, 2],
      "score": <number>
    }
  ],
  "explanation": "<A conversational 3-5 sentence paragraph explaining the year allocation. Explain why certain directions span multiple years, why some are focused in a single year, and what the overall strategic trajectory looks like. Write as a strategy advisor.>"
}

IMPORTANT:
- Every direction must appear exactly once in the yearAllocation array
- The "years" array contains which years the direction is active (e.g. [1,2,3] means all 3 years, [2,3] means years 2-3 only)
- Every direction must be active in at least one year
- Higher-scored directions should generally start earlier (include year 1)
- Long-term transformational directions should span more years
- Quick wins may only need 1 year
- Return ONLY valid JSON`

  const result = await generateAndParse(prompt, {
    model: 'gemini-2.5-flash',
    temperature: 0.7,
    maxOutputTokens: 8192,
    jsonMode: true,
  }, 'DirectionalGuided:map')

  // Normalise: AI returns yearAllocation array
  const yearAllocation: { directionId: string; years: number[]; score: number }[] =
    result.yearAllocation || []

  // Build a yearPlan object (year-centric) for downstream compatibility (themes step)
  const yearPlan: Record<string, { title: string; directions: { directionId: string; score: number; tactics: string[] }[] }> = {
    year1: { title: 'Year 1', directions: [] },
    year2: { title: 'Year 2', directions: [] },
    year3: { title: 'Year 3', directions: [] },
  }
  const allDirectionIds: string[] = []

  for (const alloc of yearAllocation) {
    allDirectionIds.push(alloc.directionId)
    for (const y of alloc.years) {
      const key = `year${y}` as keyof typeof yearPlan
      if (yearPlan[key]) {
        yearPlan[key].directions.push({
          directionId: alloc.directionId,
          score: alloc.score,
          tactics: [],
        })
      }
    }
  }

  await setCachedResponse(cacheKey, cacheInput, result, projectId)

  // Save to DirectionalStrategyIteration (update existing or create)
  const latestIteration = await prisma.directionalStrategyIteration.findFirst({
    where: { projectId },
    orderBy: { version: 'desc' },
  })

  let savedIteration
  const mappingData = {
    currentPhase: 'mapping' as const,
    completedPhases: ['identification', 'case_building', 'scoring', 'mapping'],
    directions: directions,
    selectedForMapping: allDirectionIds,
    mappings: yearAllocation,
    yearDistribution: yearPlan,
  }

  if (latestIteration) {
    savedIteration = await prisma.directionalStrategyIteration.update({
      where: { id: latestIteration.id },
      data: mappingData,
    })
  } else {
    savedIteration = await prisma.directionalStrategyIteration.create({
      data: { projectId, version: 1, ...mappingData },
    })
  }

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: 'Directional Strategy - Map (Guided)',
    details: {
      action: 'map',
      version: savedIteration.version,
      directionCount: allDirectionIds.length,
      mode: 'guided',
    },
  })

  return successResponse({
    yearPlan,
    yearAllocation,
    explanation: result.explanation || '',
    iterationId: savedIteration.id,
    version: savedIteration.version,
    message: 'Year plan generated and saved successfully.',
  })
}

// ============================================
// ACTION: THEMES
// ============================================

async function handleThemes(
  projectId: string,
  userId: string,
  directions: any[],
  yearPlan: any,
  skipCache?: boolean
) {
  console.log('[DirectionalGuided] Starting themes generation')

  if (!directions || !Array.isArray(directions) || directions.length === 0) {
    return errorResponse('Directions array is required for themes generation')
  }

  if (!yearPlan) {
    return errorResponse('Year plan is required for themes generation')
  }

  const cacheKey = 'directional-strategy-guided-themes'
  const cacheInput = {
    directionIds: directions.map((d: any) => d.id).sort(),
    yearPlan: JSON.stringify(yearPlan),
  }

  if (!skipCache) {
    const cached = await getCachedResponse<any>(cacheKey, cacheInput, projectId)
    if (cached) {
      console.log('[DirectionalGuided] Using cached themes response')
      return successResponse(cached)
    }
  }

  // Build context for the prompt
  const yearSections = ['year1', 'year2', 'year3'].map(yearKey => {
    const year = yearPlan[yearKey]
    if (!year?.directions?.length) return ''
    const yearNum = yearKey.replace('year', '')
    const dirList = year.directions.map((yd: any) => {
      const dir = directions.find((d: any) => d.id === yd.directionId)
      return `- ${dir?.name || yd.directionId} (Score: ${yd.score || 'N/A'})`
    }).join('\n')
    return `Year ${yearNum} (${year.title || ''}):\n${dirList}`
  }).filter(Boolean).join('\n\n')

  const prompt = `You are a strategic planning expert. Generate yearly themes and specific implementation tactics for the strategic roadmap.

## Year Plan
${yearSections}

## Task
For each year, generate:
1. A **theme** (2-5 words) capturing the strategic focus for that year
2. For each direction assigned to that year, generate 3-4 specific **tactics** (actionable implementation steps)
3. For each direction, suggest 2-3 **targets** (measurable goals for the year)

## Output
Return JSON:
{
  "themes": {
    "year1": {
      "theme": "<Year 1 Theme — 2-5 words>",
      "directions": [
        {
          "directionId": "<matching id>",
          "tactics": ["<specific tactic 1>", "<specific tactic 2>", "<specific tactic 3>"],
          "targets": ["<measurable target 1>", "<measurable target 2>"]
        }
      ]
    },
    "year2": {
      "theme": "<Year 2 Theme>",
      "directions": [
        {
          "directionId": "<matching id>",
          "tactics": ["<tactic 1>", "<tactic 2>", "<tactic 3>"],
          "targets": ["<target 1>", "<target 2>"]
        }
      ]
    },
    "year3": {
      "theme": "<Year 3 Theme>",
      "directions": [
        {
          "directionId": "<matching id>",
          "tactics": ["<tactic 1>", "<tactic 2>", "<tactic 3>"],
          "targets": ["<target 1>", "<target 2>"]
        }
      ]
    }
  },
  "explanation": "<A conversational 3-5 sentence paragraph explaining the yearly themes, how they build on each other, and what the overall strategic narrative looks like across the 3 years. Write as a strategy advisor.>"
}

IMPORTANT:
- Every direction in the year plan must appear in the corresponding year
- Tactics should be specific and actionable (not generic)
- Targets should be measurable and time-bound within that year
- Themes should tell a strategic story (e.g., "Foundation & Quick Wins" → "Scale & Expand" → "Optimize & Lead")
- Return ONLY valid JSON`

  const result = await generateAndParse(prompt, {
    model: 'gemini-2.5-flash',
    temperature: 0.7,
    maxOutputTokens: 8192,
    jsonMode: true,
  }, 'DirectionalGuided:themes')

  await setCachedResponse(cacheKey, cacheInput, result, projectId)

  // Persist themes to DB so they survive tab switches
  const latestIteration = await prisma.directionalStrategyIteration.findFirst({
    where: { projectId },
    orderBy: { version: 'desc' },
  })
  if (latestIteration) {
    await prisma.directionalStrategyIteration.update({
      where: { id: latestIteration.id },
      data: { themes: result.themes },
    })
  }

  await logActivity({
    projectId,
    userId,
    action: 'generated',
    targetType: 'strategy',
    targetName: 'Directional Strategy - Themes (Guided)',
    details: {
      action: 'themes',
      mode: 'guided',
    },
  })

  return successResponse(result)
}
