import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildCoreCapabilitiesPrompt, CoreCapabilitiesInput } from '@/lib/ai/prompts/strategies/capabilities'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { disciplineInfo } from '@/lib/strategy/competitiveStrategyConfig'

const CACHE_ENDPOINT = 'capabilities-strategy-generate'

interface HinderFactor {
  id: string
  description: string
  type: 'external' | 'internal'
}

interface DirectionCase {
  directionId: string
  hinderingFactors: HinderFactor[] | { external: string[]; internal: string[] }
}

interface Direction {
  id: string
  name: string
  description?: string
}

interface DirectionMapping {
  directionId: string
  year: number
}

/**
 * POST /api/strategies/capabilities/generate
 * Generate Core Capabilities from strategic context using AI
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, skipCache } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get project settings (for departments)
    const projectSettings = await prisma.projectSettings.findUnique({
      where: { projectId },
    })

    const departments = (projectSettings?.departments as any[]) || []

    // Get latest Competitive Strategy (for discipline)
    const latestCompetitive = await prisma.competitiveStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Extract competitive discipline
    let competitiveDiscipline: CoreCapabilitiesInput['competitiveDiscipline'] = {
      discipline: null,
      disciplineName: null,
    }

    if (latestCompetitive) {
      const externalDirection = (latestCompetitive.externalDirection as string[]) || []
      if (externalDirection.length > 0) {
        const discipline = externalDirection[0].toLowerCase() as 'btc' | 'bts' | 'bp'
        competitiveDiscipline = {
          discipline,
          disciplineName: disciplineInfo[discipline]?.fullName || null,
        }
      }
    }

    // Get latest Directional Strategy (for selected directions and hindering factors)
    const latestDirectional = await prisma.directionalStrategyIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Extract selected directions with year info
    const selectedDirections: CoreCapabilitiesInput['selectedDirections'] = []
    const hinderingFactors: CoreCapabilitiesInput['hinderingFactors'] = []

    if (latestDirectional) {
      const directions = (latestDirectional.directions as unknown as Direction[]) || []
      const mappings = (latestDirectional.mappings as unknown as DirectionMapping[]) || []
      const cases = (latestDirectional.cases as unknown as DirectionCase[]) || []
      const selectedForMapping = (latestDirectional.selectedForMapping as unknown as string[]) || []

      // Build selected directions list with year info
      for (const dirId of selectedForMapping) {
        const direction = directions.find(d => d.id === dirId)
        const mapping = mappings.find(m => m.directionId === dirId)
        if (direction) {
          selectedDirections.push({
            id: direction.id,
            name: direction.name,
            description: direction.description || '',
            year: mapping?.year || 1,
          })
        }
      }

      // Extract hindering factors for selected directions (especially Year 1)
      for (const dirId of selectedForMapping) {
        const direction = directions.find(d => d.id === dirId)
        const dirCase = cases.find(c => c.directionId === dirId)
        if (direction && dirCase) {
          const factors: HinderFactor[] = []

          // Handle both old format (object with external/internal arrays) and new format (array of objects)
          if (Array.isArray(dirCase.hinderingFactors)) {
            factors.push(...dirCase.hinderingFactors)
          } else if (dirCase.hinderingFactors) {
            // Old format: { external: string[], internal: string[] }
            const oldFormat = dirCase.hinderingFactors as { external: string[]; internal: string[] }
            if (oldFormat.external) {
              factors.push(...oldFormat.external.map((desc, i) => ({
                id: `ext_${i}`,
                description: desc,
                type: 'external' as const,
              })))
            }
            if (oldFormat.internal) {
              factors.push(...oldFormat.internal.map((desc, i) => ({
                id: `int_${i}`,
                description: desc,
                type: 'internal' as const,
              })))
            }
          }

          if (factors.length > 0) {
            hinderingFactors.push({
              directionName: direction.name,
              factors,
            })
          }
        }
      }
    }

    // Get latest General SWOT (for weaknesses)
    const latestGeneralSwot = await prisma.generalSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Fallback to legacy SWOT if no general SWOT
    const legacySwot = !latestGeneralSwot
      ? await prisma.swotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })
      : null

    const generalWeaknesses = (latestGeneralSwot?.weaknesses || legacySwot?.weaknesses || []) as any[]

    // Get latest Department SWOT (for department weaknesses)
    const latestDeptSwot = await prisma.departmentSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Build department weaknesses
    const departmentWeaknesses: CoreCapabilitiesInput['departmentWeaknesses'] = []
    if (latestDeptSwot?.departmentSwot) {
      const deptSwot = latestDeptSwot.departmentSwot as Record<string, { weaknesses: any[] }>
      for (const [deptId, data] of Object.entries(deptSwot)) {
        const dept = departments.find(d => d.id === deptId)
        if (dept && data.weaknesses?.length > 0) {
          departmentWeaknesses.push({
            departmentName: dept.name,
            weaknesses: data.weaknesses,
          })
        }
      }
    }

    // Get global settings
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build input for prompt
    const promptInput: CoreCapabilitiesInput = {
      competitiveDiscipline,
      selectedDirections,
      hinderingFactors,
      generalWeaknesses,
      departmentWeaknesses,
      departments,
    }

    // Build cache input for consistent hashing
    const cacheInput = {
      competitiveDiscipline,
      selectedDirections: selectedDirections.map(d => d.id),
      hinderingFactorsCount: hinderingFactors.reduce((sum, hf) => sum + hf.factors.length, 0),
      generalWeaknessesCount: generalWeaknesses.length,
      departmentWeaknessesCount: departmentWeaknesses.reduce((sum, dw) => sum + dw.weaknesses.length, 0),
      departmentsCount: departments.length,
      generalInstructions: settings?.generalInstructions,
    }

    // Check cache first (unless skipCache is true)
    let strategyData
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
      if (cachedResponse) {
        strategyData = cachedResponse
      }
    }

    // If no cache hit, call AI
    if (!strategyData) {
      // Check if we have enough data to generate
      if (selectedDirections.length === 0 && generalWeaknesses.length === 0) {
        return errorResponse(
          'Insufficient data to generate capabilities. Please complete Directional Strategy or SWOT Analysis first.'
        )
      }

      // Build prompt
      const prompt = buildCoreCapabilitiesPrompt(promptInput, settings || undefined)

      // Call Gemini AI
      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: 'gemini-2.5-flash',
          temperature: 0.7,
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

      // Parse AI response
      try {
        strategyData = parseAIJsonResponse(aiResponse)
      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the successful response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, strategyData, projectId)
    }

    // Get next version number
    const latestCapabilities = await prisma.coreCapabilitiesIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestCapabilities?.version ?? -1) + 1

    // Create new iteration
    const newIteration = await prisma.coreCapabilitiesIteration.create({
      data: {
        projectId,
        version: nextVersion,
        capabilities: strategyData.capabilities || null,
      },
    })

    return successResponse({
      iteration: newIteration,
      message: `Generated Core Capabilities (version ${nextVersion})`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
