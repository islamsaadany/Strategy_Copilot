import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import {
  buildDirectionIdentificationPrompt,
  buildCaseBuildingPrompt,
  buildBatchCaseBuildingPrompt,
  buildTacticsPrompt,
  generateDirectionId,
  strategyCategories,
  markDirectionsFavorability,
  type Direction,
  type DirectionCase,
  type StrategyCategory,
  type CorporateZone,
  type DirectionPromptSettings,
} from '@/lib/strategy/directionalStrategyConfig'

/**
 * POST /api/strategies/directional/generate
 * Generate AI content for different phases of directional strategy
 *
 * Actions:
 * - identify: Generate potential strategic directions from previous analyses
 * - case: Generate business case for a specific direction
 * - tactics: Generate tactics and targets for a direction in a specific year
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, action, direction, directions, directionCase, year } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!action) {
      return errorResponse('Action is required (identify, case, cases, tactics)')
    }

    switch (action) {
      case 'identify':
        return handleIdentifyDirections(projectId)
      case 'case':
        return handleGenerateCase(projectId, direction)
      case 'cases':
        return handleGenerateAllCases(projectId, directions)
      case 'tactics':
        return handleGenerateTactics(direction, directionCase, year)
      default:
        return errorResponse(`Invalid action: ${action}`)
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

/**
 * Generate potential strategic directions from previous analyses
 */
async function handleIdentifyDirections(projectId: string) {
  console.log('[DirectionalStrategy] Starting identification for project:', projectId)

  // Fetch all required data including both platform and project settings
  let foundation, swot, corporateStrategy, competitiveStrategy, platformSettings, projectSettings
  try {
    ;[foundation, swot, corporateStrategy, competitiveStrategy, platformSettings, projectSettings] = await Promise.all([
      prisma.foundationIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.swotIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.corporateStrategyIteration.findFirst({
        where: { projectId, confirmedAt: { not: null } },
        orderBy: { version: 'desc' },
      }),
      prisma.competitiveStrategyIteration.findFirst({
        where: { projectId, confirmedAt: { not: null } },
        orderBy: { version: 'desc' },
      }),
      prisma.settings.findUnique({
        where: { id: 'global' },
      }),
      prisma.projectSettings.findUnique({
        where: { projectId },
      }),
    ])
    console.log('[DirectionalStrategy] Data fetched - Corporate:', !!corporateStrategy, 'Competitive:', !!competitiveStrategy, 'PlatformSettings:', !!platformSettings, 'ProjectSettings:', !!projectSettings)
  } catch (dbError) {
    console.error('[DirectionalStrategy] Database error:', dbError)
    return errorResponse(`Database error: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`, 500)
  }

  if (!corporateStrategy || !competitiveStrategy) {
    return errorResponse('Corporate and Competitive strategies must be completed first')
  }

  // Prepare data for AI
  const foundationData = foundation
    ? {
        whoWeAre: foundation.whoWeAre,
        purpose: foundation.purpose,
        winningAspiration: foundation.winningAspiration,
        northStar: foundation.northStar,
        coreValues: foundation.coreValues,
      }
    : null

  const swotData = swot
    ? {
        strengths: swot.strengths,
        weaknesses: swot.weaknesses,
        opportunities: swot.opportunities,
        threats: swot.threats,
      }
    : null

  const corporateData = {
    ifeScore: corporateStrategy.ifeScore,
    efeScore: corporateStrategy.efeScore,
    selectedZone: corporateStrategy.selectedZone,
    strategicMindset: corporateStrategy.strategicMindset,
    recommendedActions: corporateStrategy.recommendedActions,
  }

  const competitiveData = {
    externalDirection: competitiveStrategy.externalDirection,
    internalDirection: competitiveStrategy.internalDirection,
    isAligned: competitiveStrategy.isAligned,
    alignmentMessage: competitiveStrategy.alignmentMessage,
  }

  // Extract custom instructions from platform settings
  const phaseSettings = platformSettings?.phaseSettings as Record<string, any> | null
  const directionalSettings = phaseSettings?.strategy_selection?.directional

  // Build prompt settings: Platform settings first, then project settings override
  // Project settings take precedence for direction count and includeInternalDirections
  const promptSettings: DirectionPromptSettings = {
    // Platform AI instructions
    generalInstructions: platformSettings?.generalInstructions || undefined,
    directionalInstructions: typeof directionalSettings === 'string'
      ? directionalSettings
      : directionalSettings?.instructions || undefined,
    // Project settings override direction generation preferences
    minDirections: projectSettings?.minDirections ??
      (typeof directionalSettings === 'object' ? directionalSettings?.minDirections : undefined),
    maxDirections: projectSettings?.maxDirections ??
      (typeof directionalSettings === 'object' ? directionalSettings?.maxDirections : undefined),
    includeInternalDirections: projectSettings?.includeInternalDirections ??
      (typeof directionalSettings === 'object' ? directionalSettings?.includeInternalDirections : undefined),
    // Add project context if available
    projectContext: projectSettings ? {
      companyDescription: projectSettings.companyDescription,
      industryContext: projectSettings.industryContext,
      language: projectSettings.language,
      tone: projectSettings.tone,
    } : undefined,
  }
  console.log('[DirectionalStrategy] Settings merged:',
    'general:', !!promptSettings.generalInstructions,
    'directional:', !!promptSettings.directionalInstructions,
    'quantity:', promptSettings.minDirections, '-', promptSettings.maxDirections,
    'includeInternal:', promptSettings.includeInternalDirections,
    'projectContext:', !!promptSettings.projectContext)

  // Build prompt with settings
  const prompt = buildDirectionIdentificationPrompt(
    foundationData,
    swotData,
    corporateData,
    competitiveData,
    promptSettings
  )
  console.log('[DirectionalStrategy] Prompt built, length:', prompt.length)

  // Generate with AI - use JSON mode for cleaner responses
  let response: string
  try {
    console.log('[DirectionalStrategy] Calling Gemini API with jsonMode...')
    response = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.7,
      maxOutputTokens: 8192, // Increased for 8-12 detailed directions
      jsonMode: true,
    })
    console.log('[DirectionalStrategy] Gemini response received, length:', response.length)
  } catch (aiError) {
    console.error('[DirectionalStrategy] Gemini API error:', aiError)
    return errorResponse(`AI generation failed: ${aiError instanceof Error ? aiError.message : 'Unknown error'}`, 500)
  }

  // Parse response
  let parsedDirections
  try {
    // Log the raw response for debugging
    console.log('[DirectionalStrategy] Raw AI response (first 2000 chars):', response.substring(0, 2000))
    console.log('[DirectionalStrategy] Raw AI response (last 500 chars):', response.substring(response.length - 500))

    parsedDirections = parseAIJsonResponse(response)
    console.log('[DirectionalStrategy] Parsed directions count:', Array.isArray(parsedDirections) ? parsedDirections.length : 'not an array')
  } catch (parseError) {
    console.error('[DirectionalStrategy] JSON parse error:', parseError)
    console.error('[DirectionalStrategy] Full raw response that failed to parse:', response)
    return errorResponse(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`, 500)
  }

  if (!Array.isArray(parsedDirections)) {
    return errorResponse('Failed to parse AI response')
  }

  // Validate and transform directions
  const validCategories = strategyCategories.map(c => c.id)
  let directions: Direction[] = parsedDirections
    .filter((d: any) => d.name && d.category && validCategories.includes(d.category))
    .map((d: any, index: number) => {
      const categoryInfo = strategyCategories.find(c => c.id === d.category)
      return {
        id: generateDirectionId(),
        name: d.name,
        description: d.description || '',
        category: d.category as StrategyCategory,
        type: categoryInfo?.type || 'growth',
        evidence: Array.isArray(d.evidence) ? d.evidence : [],
        isCustom: false,
        status: 'suggested' as const,
        order: index,
      }
    })

  // Mark favorability based on corporate strategy zone
  const corporateZone = corporateStrategy.selectedZone as CorporateZone | null
  directions = markDirectionsFavorability(directions, corporateZone)

  return successResponse({
    directions,
    message: `Generated ${directions.length} potential directions`,
  })
}

/**
 * Generate business case for a direction
 */
async function handleGenerateCase(projectId: string, direction: Direction) {
  console.log('[DirectionalStrategy] Starting case generation for direction:', direction?.id)

  if (!direction) {
    return errorResponse('Direction is required')
  }

  // Fetch foundation and competitive strategy for context
  let foundation, competitiveStrategy
  try {
    ;[foundation, competitiveStrategy] = await Promise.all([
      prisma.foundationIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.competitiveStrategyIteration.findFirst({
        where: { projectId, confirmedAt: { not: null } },
        orderBy: { version: 'desc' },
      }),
    ])
    console.log('[DirectionalStrategy] Case data fetched - Foundation:', !!foundation, 'Competitive:', !!competitiveStrategy)
  } catch (dbError) {
    console.error('[DirectionalStrategy] Database error in case generation:', dbError)
    return errorResponse(`Database error: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`, 500)
  }

  const foundationData = foundation
    ? {
        purpose: foundation.purpose,
        winningAspiration: foundation.winningAspiration,
        northStar: foundation.northStar,
      }
    : null

  const competitiveData = competitiveStrategy
    ? {
        externalDirection: competitiveStrategy.externalDirection,
        internalDirection: competitiveStrategy.internalDirection,
        isAligned: competitiveStrategy.isAligned,
      }
    : null

  // Build prompt
  const prompt = buildCaseBuildingPrompt(direction, foundationData, competitiveData)
  console.log('[DirectionalStrategy] Case prompt built, length:', prompt.length)

  // Generate with AI - use JSON mode for cleaner responses
  let response: string
  try {
    console.log('[DirectionalStrategy] Calling Gemini API for case generation...')
    response = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.7,
      maxOutputTokens: 4096,
      jsonMode: true,
    })
    console.log('[DirectionalStrategy] Case response received, length:', response.length)
  } catch (aiError) {
    console.error('[DirectionalStrategy] Gemini API error in case generation:', aiError)
    return errorResponse(`AI generation failed: ${aiError instanceof Error ? aiError.message : 'Unknown error'}`, 500)
  }

  // Parse response
  let parsedCase
  try {
    parsedCase = parseAIJsonResponse(response)
    console.log('[DirectionalStrategy] Case parsed successfully')
  } catch (parseError) {
    console.error('[DirectionalStrategy] JSON parse error in case generation:', parseError)
    console.error('[DirectionalStrategy] Raw response that failed to parse:', response.substring(0, 1000))
    return errorResponse(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`, 500)
  }

  if (!parsedCase) {
    return errorResponse('Failed to parse AI response')
  }

  // Transform to DirectionCase format
  const directionCase: DirectionCase = {
    directionId: direction.id,
    initialDescription: direction.description || '',
    enablingFactors: [
      ...(parsedCase.enablingFactors?.external || []).map((desc: string, i: number) => ({
        id: `ef_ext_${i}`,
        description: desc,
        type: 'external' as const,
      })),
      ...(parsedCase.enablingFactors?.internal || []).map((desc: string, i: number) => ({
        id: `ef_int_${i}`,
        description: desc,
        type: 'internal' as const,
      })),
    ],
    hinderingFactors: [
      ...(parsedCase.hinderingFactors?.external || []).map((desc: string, i: number) => ({
        id: `hf_ext_${i}`,
        description: desc,
        type: 'external' as const,
      })),
      ...(parsedCase.hinderingFactors?.internal || []).map((desc: string, i: number) => ({
        id: `hf_int_${i}`,
        description: desc,
        type: 'internal' as const,
      })),
    ],
    estimateBudget: '',
    estimateROI: '',
    majorPrerequisites: parsedCase.majorPrerequisites || [],
    whatIfWeDont: parsedCase.whatIfWeDont || [],
    relevanceToPurpose: parsedCase.relevanceToPurpose || [],
    relevanceToAspiration: parsedCase.relevanceToAspiration || [],
    relevanceToNorthStar: parsedCase.relevanceToNorthStar || [],
    relevanceToCompetitiveStrategy: parsedCase.relevanceToCompetitiveStrategy || [],
  }

  return successResponse({
    case: directionCase,
    message: 'Case generated successfully',
  })
}

/**
 * Generate business cases for ALL directions at once
 */
async function handleGenerateAllCases(projectId: string, directions: Direction[]) {
  console.log('[DirectionalStrategy] Starting batch case generation for', directions?.length, 'directions')

  if (!directions || !Array.isArray(directions) || directions.length === 0) {
    return errorResponse('Directions array is required')
  }

  // Fetch foundation and competitive strategy for context
  let foundation, competitiveStrategy
  try {
    ;[foundation, competitiveStrategy] = await Promise.all([
      prisma.foundationIteration.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      }),
      prisma.competitiveStrategyIteration.findFirst({
        where: { projectId, confirmedAt: { not: null } },
        orderBy: { version: 'desc' },
      }),
    ])
    console.log('[DirectionalStrategy] Batch case data fetched - Foundation:', !!foundation, 'Competitive:', !!competitiveStrategy)
  } catch (dbError) {
    console.error('[DirectionalStrategy] Database error in batch case generation:', dbError)
    return errorResponse(`Database error: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`, 500)
  }

  const foundationData = foundation
    ? {
        purpose: foundation.purpose,
        winningAspiration: foundation.winningAspiration,
        northStar: foundation.northStar,
      }
    : null

  const competitiveData = competitiveStrategy
    ? {
        externalDirection: competitiveStrategy.externalDirection,
        internalDirection: competitiveStrategy.internalDirection,
        isAligned: competitiveStrategy.isAligned,
      }
    : null

  // Build batch prompt
  const prompt = buildBatchCaseBuildingPrompt(directions, foundationData, competitiveData)
  console.log('[DirectionalStrategy] Batch case prompt built, length:', prompt.length)

  // Generate with AI - use JSON mode, larger token limit for multiple cases
  let response: string
  try {
    console.log('[DirectionalStrategy] Calling Gemini API for batch case generation...')
    response = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.7,
      maxOutputTokens: 16384, // Increased for multiple cases
      jsonMode: true,
    })
    console.log('[DirectionalStrategy] Batch case response received, length:', response.length)
  } catch (aiError) {
    console.error('[DirectionalStrategy] Gemini API error in batch case generation:', aiError)
    return errorResponse(`AI generation failed: ${aiError instanceof Error ? aiError.message : 'Unknown error'}`, 500)
  }

  // Parse response
  let parsedCases
  try {
    parsedCases = parseAIJsonResponse(response)
    console.log('[DirectionalStrategy] Batch cases parsed, count:', Array.isArray(parsedCases) ? parsedCases.length : 'not an array')
  } catch (parseError) {
    console.error('[DirectionalStrategy] JSON parse error in batch case generation:', parseError)
    console.error('[DirectionalStrategy] Raw response that failed to parse:', response.substring(0, 2000))
    return errorResponse(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`, 500)
  }

  if (!Array.isArray(parsedCases)) {
    console.error('[DirectionalStrategy] Parsed result is not an array:', typeof parsedCases)
    return errorResponse('Failed to parse AI response - expected array')
  }

  // Transform to DirectionCase format
  const cases: DirectionCase[] = parsedCases.map((parsedCase: any) => {
    const direction = directions.find(d => d.id === parsedCase.directionId)
    return {
      directionId: parsedCase.directionId,
      initialDescription: direction?.description || '',
      enablingFactors: [
        ...(parsedCase.enablingFactors?.external || []).map((desc: string, i: number) => ({
          id: `ef_ext_${i}`,
          description: desc,
          type: 'external' as const,
        })),
        ...(parsedCase.enablingFactors?.internal || []).map((desc: string, i: number) => ({
          id: `ef_int_${i}`,
          description: desc,
          type: 'internal' as const,
        })),
      ],
      hinderingFactors: [
        ...(parsedCase.hinderingFactors?.external || []).map((desc: string, i: number) => ({
          id: `hf_ext_${i}`,
          description: desc,
          type: 'external' as const,
        })),
        ...(parsedCase.hinderingFactors?.internal || []).map((desc: string, i: number) => ({
          id: `hf_int_${i}`,
          description: desc,
          type: 'internal' as const,
        })),
      ],
      estimateBudget: '',
      estimateROI: '',
      majorPrerequisites: parsedCase.majorPrerequisites || [],
      whatIfWeDont: parsedCase.whatIfWeDont || [],
      relevanceToPurpose: parsedCase.relevanceToPurpose || [],
      relevanceToAspiration: parsedCase.relevanceToAspiration || [],
      relevanceToNorthStar: parsedCase.relevanceToNorthStar || [],
      relevanceToCompetitiveStrategy: parsedCase.relevanceToCompetitiveStrategy || [],
    }
  })

  return successResponse({
    cases,
    message: `Generated ${cases.length} business cases`,
  })
}

/**
 * Generate tactics and targets for a direction in a specific year
 */
async function handleGenerateTactics(
  direction: Direction,
  directionCase: DirectionCase,
  year: 1 | 2 | 3
) {
  console.log('[DirectionalStrategy] Starting tactics generation for direction:', direction?.id, 'year:', year)

  if (!direction || !year) {
    return errorResponse('Direction and year are required')
  }

  // Build prompt
  const prompt = buildTacticsPrompt(direction, directionCase, year)
  console.log('[DirectionalStrategy] Tactics prompt built, length:', prompt.length)

  // Generate with AI - use JSON mode for cleaner responses
  let response: string
  try {
    console.log('[DirectionalStrategy] Calling Gemini API for tactics generation...')
    response = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.7,
      maxOutputTokens: 2048,
      jsonMode: true,
    })
    console.log('[DirectionalStrategy] Tactics response received, length:', response.length)
  } catch (aiError) {
    console.error('[DirectionalStrategy] Gemini API error in tactics generation:', aiError)
    return errorResponse(`AI generation failed: ${aiError instanceof Error ? aiError.message : 'Unknown error'}`, 500)
  }

  // Parse response
  let parsedTactics
  try {
    parsedTactics = parseAIJsonResponse(response)
    console.log('[DirectionalStrategy] Tactics parsed successfully')
  } catch (parseError) {
    console.error('[DirectionalStrategy] JSON parse error in tactics generation:', parseError)
    console.error('[DirectionalStrategy] Raw response that failed to parse:', response.substring(0, 1000))
    return errorResponse(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`, 500)
  }

  if (!parsedTactics) {
    return errorResponse('Failed to parse AI response')
  }

  return successResponse({
    tactics: {
      keyTactics: parsedTactics.keyTactics || [],
      keyTargets: parsedTactics.keyTargets || [],
    },
    message: `Tactics for Year ${year} generated successfully`,
  })
}
