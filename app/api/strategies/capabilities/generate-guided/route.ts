import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { logActivity } from '@/lib/activity/logActivity'

const CACHE_ENDPOINT = 'capabilities-strategy-guided'

interface GuidedCapability {
  id: string
  name: string
  type: 'core' | 'internal_pillar' | 'cross_cutting'
  category: string
  rationale: string
  keyMeasures: string[]
  keyTactics: string[]
  owner: string
}

interface GuidedCapabilitiesResponse {
  capabilities: GuidedCapability[]
  summary: {
    coreCount: number
    pillarCount: number
    crossCuttingCount: number
    totalCount: number
  }
  explanation?: string
}

// Allow up to 60s for AI generation
export const maxDuration = 60

/**
 * POST /api/strategies/capabilities/generate-guided
 * Generate simplified capabilities for guided mode.
 * Analyzes SWOT, competitive strategy, and directional strategy
 * to recommend capabilities grouped by type (Core/Internal Pillars/Cross-Cutting).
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

    // Fetch all required data in parallel
    const [
      latestSwot,
      legacySwot,
      latestCompetitive,
      latestDirectional,
      latestCorporate,
      settings,
      projectSettings,
    ] = await Promise.all([
      prisma.generalSwotIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.swotIteration.findFirst({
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
      prisma.corporateStrategyIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.settings.findUnique({
        where: { id: 'global' },
      }),
      prisma.projectSettings.findUnique({
        where: { projectId },
      }),
    ])

    const swotSource = latestSwot || legacySwot
    if (!swotSource) {
      return errorResponse('No SWOT analysis found. Please generate SWOT first.')
    }

    if (!latestCompetitive) {
      return errorResponse('No Competitive Strategy found. Please complete Competitive Strategy first.')
    }

    // Build cache input
    const cacheInput = {
      swot: { id: swotSource.id, version: swotSource.version },
      competitive: { id: latestCompetitive.id, version: latestCompetitive.version },
      directional: latestDirectional ? { id: latestDirectional.id, version: latestDirectional.version } : null,
      corporate: latestCorporate ? { id: latestCorporate.id, version: latestCorporate.version } : null,
      generalInstructions: settings?.generalInstructions,
    }

    // Check cache
    let guidedData: GuidedCapabilitiesResponse | null = null
    if (!skipCache) {
      const cached = await getCachedResponse<GuidedCapabilitiesResponse>(
        CACHE_ENDPOINT,
        cacheInput,
        projectId
      )
      if (cached) {
        guidedData = cached
        console.log('[CapabilitiesGuided] Using cached response')
      }
    }

    // If no cache hit, call AI
    if (!guidedData) {
      const swot = {
        strengths: (swotSource.strengths as any[]) || [],
        weaknesses: (swotSource.weaknesses as any[]) || [],
        opportunities: (swotSource.opportunities as any[]) || [],
        threats: (swotSource.threats as any[]) || [],
      }

      const formatItems = (items: any[]) =>
        items.map((item: any) => typeof item === 'string' ? item : item.title || item.description || JSON.stringify(item))

      // Extract competitive discipline info
      const disciplineTitle = latestCompetitive.disciplineTitle || 'Not determined'
      const disciplineReasoning = latestCompetitive.disciplineReasoning || ''

      // Extract directional strategy info
      let directionalInfo = 'No directional strategy available.'
      if (latestDirectional) {
        const directions = (latestDirectional.directions as any[]) || []
        const selectedIds = (latestDirectional.selectedForMapping as string[]) || []
        const selectedDirections = directions.filter((d: any) => selectedIds.includes(d.id))
        if (selectedDirections.length > 0) {
          directionalInfo = selectedDirections.map((d: any) =>
            `- ${d.name}: ${d.description || 'No description'}`
          ).join('\n')
        }
      }

      // Extract IE Matrix zone
      const zoneNames: Record<string, string> = {
        'grow_build': 'Grow & Build',
        'hold_maintain': 'Hold & Maintain',
        'harvest_divest': 'Harvest or Divest',
      }
      const zoneName = latestCorporate?.selectedZone
        ? zoneNames[latestCorporate.selectedZone] || latestCorporate.selectedZone
        : 'Unknown'

      // Extract departments from project settings
      const departments = (projectSettings?.departments as any[]) || []
      const departmentList = departments.length > 0
        ? departments.map((d: any) => d.name).join(', ')
        : 'Not configured'

      const prompt = `You are a strategic planning expert specializing in organizational capabilities. Based on the strategic context below, generate capabilities grouped by type.

## SWOT Summary
**Strengths:** ${formatItems(swot.strengths).join('; ')}
**Weaknesses:** ${formatItems(swot.weaknesses).join('; ')}
**Opportunities:** ${formatItems(swot.opportunities).join('; ')}
**Threats:** ${formatItems(swot.threats).join('; ')}

## Corporate Strategy
- IE Matrix Zone: ${zoneName}

## Competitive Strategy
- Primary Discipline: ${disciplineTitle}
- Reasoning: ${disciplineReasoning}

## Selected Directional Strategies
${directionalInfo}

## Available Departments
${departmentList}

## Capability Types

1. **Core Capabilities** (type: "core") - REACTIVE gap-closing enablers
   - Address weaknesses and gaps identified in SWOT
   - Enable execution of selected strategic directions
   - 2-4 capabilities recommended

2. **Internal Pillars** (type: "internal_pillar") - PROACTIVE transformation initiatives
   - Drive competitive advantage aligned with competitive discipline
   - Create new strengths for future positioning
   - 1-3 capabilities recommended

3. **Cross-Cutting Enablers** (type: "cross_cutting") - Support layer
   - Foundation capabilities that support both Core and Pillar capabilities
   - Typically organizational culture, governance, or technology foundations
   - 1-2 capabilities recommended

## Capability Categories
Choose from: "Technology & Digital", "People & Culture", "Operations & Process", "Customer & Market", "Finance & Risk", "Innovation & Growth"

## Output
Return JSON:
{
  "capabilities": [
    {
      "id": "<kebab-case-unique-id>",
      "name": "<Capability Name>",
      "type": "<core|internal_pillar|cross_cutting>",
      "category": "<one of the categories above>",
      "rationale": "<2-3 sentences explaining WHY this capability is needed, referencing SWOT items, competitive discipline, or directional strategies>",
      "keyMeasures": ["<measurable target 1>", "<measurable target 2>", "<measurable target 3>"],
      "keyTactics": ["<action to build this capability>", "<another action>"],
      "owner": "<Department or role responsible>"
    }
  ],
  "summary": {
    "coreCount": <number of core capabilities>,
    "pillarCount": <number of internal_pillar capabilities>,
    "crossCuttingCount": <number of cross_cutting capabilities>,
    "totalCount": <total number of capabilities>
  },
  "explanation": "<A conversational 3-5 sentence paragraph explaining the capabilities in plain language. Explain why these specific capabilities were chosen, how they connect to the organization's strategic directions and competitive discipline, and what the three types (core, pillars, enablers) contribute. Write as a strategy advisor briefing a CEO.>"
}

IMPORTANT:
- Generate 4-8 capabilities total
- Include at least 2 core, 1 internal_pillar, and 1 cross_cutting
- Each capability must have 2-3 keyMeasures (specific, measurable)
- Each capability must have 2-3 keyTactics (actionable steps)
- Owner should reference one of the available departments when possible
- Rationale must reference specific SWOT items or strategic decisions
- IDs must be unique kebab-case strings
- Return ONLY valid JSON`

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
          console.error('[CapabilitiesGuided] Rate limit error:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            rateLimitInfo: aiError.toJSON(),
          }, { status: 429 })
        }
        if (aiError instanceof GeminiServiceOverloadedError) {
          console.error('[CapabilitiesGuided] Service overloaded:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            serviceOverloadedInfo: aiError.toJSON(),
          }, { status: 503 })
        }
        const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
        console.error('[CapabilitiesGuided] Gemini AI Error:', errorMessage)
        return errorResponse(errorMessage, 500)
      }

      try {
        guidedData = parseAIJsonResponse(aiResponse) as GuidedCapabilitiesResponse

        // Ensure capabilities array exists
        guidedData.capabilities = guidedData.capabilities || []

        // Ensure summary is accurate
        const coreCount = guidedData.capabilities.filter(c => c.type === 'core').length
        const pillarCount = guidedData.capabilities.filter(c => c.type === 'internal_pillar').length
        const crossCuttingCount = guidedData.capabilities.filter(c => c.type === 'cross_cutting').length

        guidedData.summary = {
          coreCount,
          pillarCount,
          crossCuttingCount,
          totalCount: guidedData.capabilities.length,
        }
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        console.error('[CapabilitiesGuided] JSON Parse Error:', errorMsg)
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, guidedData, projectId)
    }

    // Save to CoreCapabilitiesIteration
    const latestIteration = await prisma.coreCapabilitiesIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestIteration?.version ?? -1) + 1

    const newIteration = await prisma.coreCapabilitiesIteration.create({
      data: {
        projectId,
        version: nextVersion,
        capabilities: guidedData.capabilities as any,
      },
    })

    // Log activity
    await logActivity({
      projectId,
      userId: session.user.id,
      action: 'generated',
      targetType: 'capabilities',
      targetId: newIteration.id,
      targetName: 'Capabilities (Guided)',
      details: {
        version: nextVersion,
        totalCount: guidedData.summary.totalCount,
        coreCount: guidedData.summary.coreCount,
        pillarCount: guidedData.summary.pillarCount,
        crossCuttingCount: guidedData.summary.crossCuttingCount,
        mode: 'guided',
      },
    })

    return successResponse({
      ...guidedData,
      iterationId: newIteration.id,
      version: nextVersion,
      message: 'Capabilities generated successfully.',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
