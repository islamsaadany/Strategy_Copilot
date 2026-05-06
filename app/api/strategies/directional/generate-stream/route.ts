import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import {
  buildDirectionIdentificationPrompt,
  buildBatchCaseBuildingPrompt,
  generateDirectionId,
  strategyCategories,
  markDirectionsFavorability,
  type Direction,
  type DirectionCase,
  type StrategyCategory,
  type CorporateZone,
  type DirectionPromptSettings,
} from '@/lib/strategy/directionalStrategyConfig'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { DIRECTIONAL_STRATEGY_MESSAGES, createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'

/**
 * POST /api/strategies/directional/generate-stream
 * Generate directional strategy content with streaming progress updates
 */
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder()
  const session = await auth()
  const userId = session?.user?.id

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const body = await request.json()
        const { projectId, action, directions } = body

        if (!projectId) {
          controller.enqueue(encoder.encode(createErrorEvent('Project ID is required')))
          controller.close()
          return
        }

        if (!action) {
          controller.enqueue(encoder.encode(createErrorEvent('Action is required')))
          controller.close()
          return
        }

        switch (action) {
          case 'identify':
            await handleIdentifyDirections(projectId, controller, encoder, userId)
            break
          case 'cases':
            await handleGenerateAllCases(projectId, directions, controller, encoder, userId)
            break
          default:
            controller.enqueue(encoder.encode(createErrorEvent(`Invalid action: ${action}`)))
        }

        controller.close()
      } catch (error) {
        if (error instanceof GeminiRateLimitError) {
          controller.enqueue(encoder.encode(createErrorEvent(error.message, error.toJSON())))
        } else if (error instanceof GeminiServiceOverloadedError) {
          controller.enqueue(encoder.encode(createErrorEvent(error.message, { serviceOverloaded: true })))
        } else {
          const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred'
          controller.enqueue(encoder.encode(createErrorEvent(errorMessage)))
        }
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}

async function handleIdentifyDirections(
  projectId: string,
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder,
  userId?: string
) {
  // Step 1: Initialize
  controller.enqueue(encoder.encode(createProgressEvent('init', DIRECTIONAL_STRATEGY_MESSAGES.IDENTIFY_INIT, 5)))

  // Step 2: Fetch all data
  controller.enqueue(encoder.encode(createProgressEvent('fetch_data', DIRECTIONAL_STRATEGY_MESSAGES.FETCH_DATA, 10)))

  let foundation, swot, corporateStrategy, competitiveStrategy, platformSettings, projectSettings
  try {
    controller.enqueue(encoder.encode(createProgressEvent('fetch_corporate', DIRECTIONAL_STRATEGY_MESSAGES.FETCH_CORPORATE, 15)))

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

    controller.enqueue(encoder.encode(createProgressEvent('fetch_competitive', DIRECTIONAL_STRATEGY_MESSAGES.FETCH_COMPETITIVE, 20)))
  } catch (dbError) {
    throw new Error(`Database error: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`)
  }

  if (!corporateStrategy || !competitiveStrategy) {
    throw new Error('Corporate and Competitive strategies must be completed first')
  }

  // Step 3: Analyze SWOT
  controller.enqueue(encoder.encode(createProgressEvent('fetch_swot', DIRECTIONAL_STRATEGY_MESSAGES.FETCH_SWOT, 30)))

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

  // Step 4: Prepare prompt
  controller.enqueue(encoder.encode(createProgressEvent('prepare', DIRECTIONAL_STRATEGY_MESSAGES.IDENTIFY_PREPARE, 40)))

  const phaseSettings = platformSettings?.phaseSettings as Record<string, any> | null
  const directionalSettings = phaseSettings?.strategy_selection?.directional

  const promptSettings: DirectionPromptSettings = {
    generalInstructions: platformSettings?.generalInstructions || undefined,
    directionalInstructions: typeof directionalSettings === 'string'
      ? directionalSettings
      : directionalSettings?.instructions || undefined,
    minDirections: projectSettings?.minDirections ??
      (typeof directionalSettings === 'object' ? directionalSettings?.minDirections : undefined),
    maxDirections: projectSettings?.maxDirections ??
      (typeof directionalSettings === 'object' ? directionalSettings?.maxDirections : undefined),
    includeInternalDirections: projectSettings?.includeInternalDirections ??
      (typeof directionalSettings === 'object' ? directionalSettings?.includeInternalDirections : undefined),
    projectContext: projectSettings ? {
      companyDescription: projectSettings.companyDescription,
      industryContext: projectSettings.industryContext,
      language: projectSettings.language,
      tone: projectSettings.tone,
    } : undefined,
  }

  const prompt = buildDirectionIdentificationPrompt(
    foundationData,
    swotData,
    corporateData,
    competitiveData,
    promptSettings
  )

  // Step 5: Generate with AI
  controller.enqueue(encoder.encode(createProgressEvent('generate', DIRECTIONAL_STRATEGY_MESSAGES.IDENTIFY_GENERATE, 50)))

  let response: string
  try {
    response = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.7,
      maxOutputTokens: 8192,
      jsonMode: true,
    })
  } catch (aiError) {
    throw aiError
  }

  // Step 6: Parse response
  controller.enqueue(encoder.encode(createProgressEvent('parse', DIRECTIONAL_STRATEGY_MESSAGES.IDENTIFY_PARSE, 75)))

  let parsedDirections
  try {
    parsedDirections = parseAIJsonResponse(response)
  } catch (parseError) {
    throw new Error(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`)
  }

  if (!Array.isArray(parsedDirections)) {
    throw new Error('Failed to parse AI response')
  }

  // Step 7: Validate
  controller.enqueue(encoder.encode(createProgressEvent('validate', DIRECTIONAL_STRATEGY_MESSAGES.IDENTIFY_VALIDATE, 90)))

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

  const corporateZone = corporateStrategy.selectedZone as CorporateZone | null
  directions = markDirectionsFavorability(directions, corporateZone)

  // Step 8: Complete
  controller.enqueue(encoder.encode(createProgressEvent('complete', DIRECTIONAL_STRATEGY_MESSAGES.IDENTIFY_COMPLETE, 100)))

  // Log activity
  if (userId) {
    await logActivity({
      projectId,
      userId,
      action: 'generated',
      targetType: 'strategy',
      targetName: `Directional Strategy - ${directions.length} directions`,
    })
  }

  controller.enqueue(encoder.encode(createSuccessEvent({
    directions,
    message: `Generated ${directions.length} potential directions`,
  })))
}

async function handleGenerateAllCases(
  projectId: string,
  directions: Direction[],
  controller: ReadableStreamDefaultController,
  encoder: TextEncoder,
  userId?: string
) {
  if (!directions || !Array.isArray(directions) || directions.length === 0) {
    throw new Error('Directions array is required')
  }

  // Step 1: Initialize
  controller.enqueue(encoder.encode(createProgressEvent('init', DIRECTIONAL_STRATEGY_MESSAGES.CASES_INIT, 5)))

  // Step 2: Fetch data
  controller.enqueue(encoder.encode(createProgressEvent('fetch_data', DIRECTIONAL_STRATEGY_MESSAGES.CASES_FETCH_DATA, 15)))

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
  } catch (dbError) {
    throw new Error(`Database error: ${dbError instanceof Error ? dbError.message : 'Unknown error'}`)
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

  // Step 3: Prepare prompt
  controller.enqueue(encoder.encode(createProgressEvent('prepare', DIRECTIONAL_STRATEGY_MESSAGES.CASES_PREPARE(directions.length), 30)))

  const prompt = buildBatchCaseBuildingPrompt(directions, foundationData, competitiveData)

  // Step 4: Generate with AI
  controller.enqueue(encoder.encode(createProgressEvent('generate', DIRECTIONAL_STRATEGY_MESSAGES.CASES_GENERATE, 45)))

  let response: string
  try {
    response = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.7,
      maxOutputTokens: 16384,
      jsonMode: true,
    })
  } catch (aiError) {
    throw aiError
  }

  // Step 5: Parse response
  controller.enqueue(encoder.encode(createProgressEvent('parse', DIRECTIONAL_STRATEGY_MESSAGES.CASES_PARSE, 75)))

  let parsedCases
  try {
    parsedCases = parseAIJsonResponse(response)
  } catch (parseError) {
    throw new Error(`Failed to parse AI response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`)
  }

  if (!Array.isArray(parsedCases)) {
    throw new Error('Failed to parse AI response - expected array')
  }

  // Step 6: Validate
  controller.enqueue(encoder.encode(createProgressEvent('validate', DIRECTIONAL_STRATEGY_MESSAGES.CASES_VALIDATE, 90)))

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

  // Step 7: Complete
  controller.enqueue(encoder.encode(createProgressEvent('complete', DIRECTIONAL_STRATEGY_MESSAGES.CASES_COMPLETE, 100)))

  // Log activity
  if (userId) {
    await logActivity({
      projectId,
      userId,
      action: 'generated',
      targetType: 'strategy',
      targetName: `Directional Strategy - ${cases.length} business cases`,
    })
  }

  controller.enqueue(encoder.encode(createSuccessEvent({
    cases,
    message: `Generated ${cases.length} business cases`,
  })))
}
