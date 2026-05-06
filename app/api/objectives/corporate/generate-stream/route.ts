import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { buildObjectivesPromptFromHardcodedInstructions, getFormatInstructions, OBJECTIVES_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/objectives'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { OBJECTIVES_MESSAGES, createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'

const CACHE_ENDPOINT = 'corporate-objectives-generate'

type ObjectiveFormat = 'smart' | 'bsc' | 'okr'

/**
 * POST /api/objectives/corporate/generate-stream
 * Generate corporate objectives with streaming progress
 */
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder()
  const session = await auth()
  const userId = session?.user?.id

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const body = await request.json()
        const { projectId, format, skipCache } = body

        if (!projectId) {
          controller.enqueue(encoder.encode(createErrorEvent('Project ID is required')))
          controller.close()
          return
        }

        const objectiveFormat: ObjectiveFormat = format || 'smart'

        // Step 1: Initialize
        controller.enqueue(encoder.encode(createProgressEvent('init', OBJECTIVES_MESSAGES.INIT, 5)))

        // Step 2: Fetch Foundation data
        controller.enqueue(encoder.encode(createProgressEvent('fetch_foundation', OBJECTIVES_MESSAGES.FETCH_FOUNDATION, 10)))

        const latestFoundation = await prisma.foundationIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const foundation = latestFoundation ? {
          purpose: latestFoundation.purpose,
          winningAspiration: latestFoundation.winningAspiration,
          whoWeAre: latestFoundation.whoWeAre,
          coreValues: latestFoundation.coreValues,
          northStar: latestFoundation.northStar,
        } : null

        // Step 3: Fetch SWOT
        controller.enqueue(encoder.encode(createProgressEvent('fetch_swot', OBJECTIVES_MESSAGES.FETCH_SWOT, 20)))

        const latestSwot = await prisma.generalSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const swot = latestSwot ? {
          strengths: latestSwot.strengths || [],
          weaknesses: latestSwot.weaknesses || [],
          opportunities: latestSwot.opportunities || [],
          threats: latestSwot.threats || [],
        } : null

        // Step 4: Fetch Corporate Strategy
        controller.enqueue(encoder.encode(createProgressEvent('fetch_corporate', OBJECTIVES_MESSAGES.FETCH_CORPORATE, 30)))

        const latestCorporate = await prisma.corporateStrategyIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const corporateStrategy = latestCorporate ? {
          selectedZone: latestCorporate.selectedZone,
          ifeScore: latestCorporate.ifeScore,
          efeScore: latestCorporate.efeScore,
        } : null

        // Step 5: Fetch Competitive Strategy
        controller.enqueue(encoder.encode(createProgressEvent('fetch_competitive', OBJECTIVES_MESSAGES.FETCH_COMPETITIVE, 40)))

        const latestCompetitive = await prisma.competitiveStrategyIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const competitiveStrategy = latestCompetitive ? {
          externalDirection: latestCompetitive.externalDirection,
          internalDirection: latestCompetitive.internalDirection,
        } : null

        // Step 6: Fetch Directional Strategy
        controller.enqueue(encoder.encode(createProgressEvent('fetch_directional', OBJECTIVES_MESSAGES.FETCH_DIRECTIONAL, 50)))

        const latestDirectional = await prisma.directionalStrategyIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        let directionalStrategy: any = null
        if (latestDirectional) {
          const directions = (latestDirectional.directions as any[]) || []
          const mappings = (latestDirectional.mappings as any[]) || []
          const selectedForMapping = (latestDirectional.selectedForMapping as string[]) || []

          const selectedDirections = selectedForMapping.map(id => {
            const dir = directions.find(d => d.id === id)
            const mapping = mappings.find(m => m.directionId === id)
            return { ...dir, mapping }
          }).filter(d => d)

          directionalStrategy = { selectedDirections }
        }

        // Step 7: Fetch Core Capabilities
        controller.enqueue(encoder.encode(createProgressEvent('fetch_capabilities', OBJECTIVES_MESSAGES.FETCH_CAPABILITIES, 60)))

        const latestCapabilities = await prisma.coreCapabilitiesIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const capabilities = (latestCapabilities?.capabilities as any[]) || []

        // Step 8: Consolidate
        controller.enqueue(encoder.encode(createProgressEvent('consolidate', OBJECTIVES_MESSAGES.CONSOLIDATE, 65)))

        // Get settings
        const settings = await prisma.settings.findUnique({
          where: { id: 'global' },
        })

        const projectSettings = await prisma.projectSettings.findUnique({
          where: { projectId },
        })

        const departments = (projectSettings?.departments as any[]) || []

        // Build cache input
        const cacheInput = {
          format: objectiveFormat,
          foundationVersion: latestFoundation?.version,
          swotVersion: latestSwot?.version,
          corporateVersion: latestCorporate?.version,
          competitiveVersion: latestCompetitive?.version,
          directionalVersion: latestDirectional?.version,
          capabilitiesVersion: latestCapabilities?.version,
          generalInstructions: settings?.generalInstructions,
        }

        // Check cache
        controller.enqueue(encoder.encode(createProgressEvent('check_cache', OBJECTIVES_MESSAGES.CHECK_CACHE, 70)))

        let objectivesData: any = null
        if (!skipCache) {
          const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
          if (cachedResponse) {
            objectivesData = cachedResponse
            controller.enqueue(encoder.encode(createProgressEvent('cache_hit', OBJECTIVES_MESSAGES.CACHE_HIT, 85)))
          }
        }

        // If no cache, generate with AI
        if (!objectivesData) {
          controller.enqueue(encoder.encode(createProgressEvent('prepare', OBJECTIVES_MESSAGES.PREPARE, 75)))

          // Build prompt based on format
          const prompt = buildObjectivesPrompt(
            objectiveFormat,
            foundation,
            swot,
            corporateStrategy,
            competitiveStrategy,
            directionalStrategy,
            capabilities,
            departments,
            settings
          )

          controller.enqueue(encoder.encode(createProgressEvent('generate', OBJECTIVES_MESSAGES.GENERATE_FORMAT(getFormatName(objectiveFormat)), 80)))

          let aiResponse: string
          try {
            aiResponse = await generateWithGemini(prompt, {
              model: 'gemini-2.5-flash',
              temperature: 0.7,
              maxOutputTokens: 8192,
            })
          } catch (aiError) {
            if (aiError instanceof GeminiRateLimitError) {
              controller.enqueue(encoder.encode(createErrorEvent(aiError.message, aiError.toJSON())))
              controller.close()
              return
            }

            if (aiError instanceof GeminiServiceOverloadedError) {
              controller.enqueue(encoder.encode(createErrorEvent(aiError.message, { serviceOverloaded: true })))
              controller.close()
              return
            }

            const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
            controller.enqueue(encoder.encode(createErrorEvent(errorMessage)))
            controller.close()
            return
          }

          // Parse response
          controller.enqueue(encoder.encode(createProgressEvent('parse', OBJECTIVES_MESSAGES.PARSE, 90)))

          try {
            objectivesData = parseAIJsonResponse(aiResponse)
          } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
            controller.enqueue(encoder.encode(createErrorEvent(`Failed to parse AI response: ${errorMsg}. Please try again.`)))
            controller.close()
            return
          }

          // Cache the response
          await setCachedResponse(CACHE_ENDPOINT, cacheInput, objectivesData, projectId)
        }

        // Step 9: Save iteration
        controller.enqueue(encoder.encode(createProgressEvent('save', OBJECTIVES_MESSAGES.SAVE, 95)))

        const latestObjectives = await prisma.corporateObjectivesIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const nextVersion = (latestObjectives?.version ?? -1) + 1

        const newIteration = await prisma.corporateObjectivesIteration.create({
          data: {
            projectId,
            version: nextVersion,
            format: objectiveFormat,
            objectives: objectivesData.objectives || null,
          },
        })

        // Step 10: Complete
        controller.enqueue(encoder.encode(createProgressEvent('complete', OBJECTIVES_MESSAGES.COMPLETE, 100)))

        // Log activity
        if (userId) {
          await logActivity({
            projectId,
            userId,
            action: 'generated',
            targetType: 'objective',
            targetName: `Corporate Objectives (${getFormatName(objectiveFormat)}) v${nextVersion}`,
          })
        }

        controller.enqueue(encoder.encode(createSuccessEvent({
          iteration: newIteration,
          message: `Generated ${getFormatName(objectiveFormat)} objectives (version ${nextVersion})`,
        })))

        controller.close()
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred'
        controller.enqueue(encoder.encode(createErrorEvent(errorMessage)))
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

function getFormatName(format: ObjectiveFormat): string {
  switch (format) {
    case 'smart': return 'SMART'
    case 'bsc': return 'Balanced Scorecard'
    case 'okr': return 'OKR'
  }
}

function buildObjectivesPrompt(
  format: ObjectiveFormat,
  foundation: any,
  swot: any,
  corporateStrategy: any,
  competitiveStrategy: any,
  directionalStrategy: any,
  capabilities: any[],
  departments: any[],
  _settings: any // kept for backward compatibility but unused - instructions are now hard-coded
): string {
  // Get hard-coded instructions
  const baseInstructions = buildObjectivesPromptFromHardcodedInstructions()
  const formatInstructions = getFormatInstructions(format)

  // Common context section
  let contextSection = `${baseInstructions}

${formatInstructions}

## Strategic Context (Source Data for Objectives)

This section contains ALL the strategic data that should inform your objectives generation.
Objectives must be traceable back to this strategic foundation.

### 1. Strategic Foundation
${foundation ? `
- **Purpose:** ${foundation.purpose || 'Not defined'}
- **Winning Aspiration:** ${foundation.winningAspiration || 'Not defined'}
- **Who We Are:** ${foundation.whoWeAre || 'Not defined'}
- **North Star:** ${foundation.northStar || 'Not defined'}
- **Core Values:** ${foundation.coreValues || 'Not defined'}
` : 'Not available'}

### 2. SWOT Analysis
${swot ? `
- **Strengths (${(swot.strengths as any[]).length}):** ${(swot.strengths as any[]).slice(0, 5).map((s: any) => s.item || s).join('; ')}${(swot.strengths as any[]).length > 5 ? '...' : ''}
- **Weaknesses (${(swot.weaknesses as any[]).length}):** ${(swot.weaknesses as any[]).slice(0, 5).map((s: any) => s.item || s).join('; ')}${(swot.weaknesses as any[]).length > 5 ? '...' : ''}
- **Opportunities (${(swot.opportunities as any[]).length}):** ${(swot.opportunities as any[]).slice(0, 5).map((s: any) => s.item || s).join('; ')}${(swot.opportunities as any[]).length > 5 ? '...' : ''}
- **Threats (${(swot.threats as any[]).length}):** ${(swot.threats as any[]).slice(0, 5).map((s: any) => s.item || s).join('; ')}${(swot.threats as any[]).length > 5 ? '...' : ''}
` : 'Not available'}

### 3. Corporate Strategy
${corporateStrategy ? `
- **Strategic Zone:** ${corporateStrategy.selectedZone || 'Not defined'}
- **IFE Score:** ${corporateStrategy.ifeScore || 'N/A'}
- **EFE Score:** ${corporateStrategy.efeScore || 'N/A'}
` : 'Not available'}

### 4. Competitive Strategy
${competitiveStrategy ? `
- **External Direction (Value Discipline):** ${Array.isArray(competitiveStrategy.externalDirection) ? competitiveStrategy.externalDirection.join(', ') : competitiveStrategy.externalDirection || 'Not defined'}
- **Internal Direction:** ${Array.isArray(competitiveStrategy.internalDirection) ? competitiveStrategy.internalDirection.join(', ') : competitiveStrategy.internalDirection || 'Not defined'}
` : 'Not available'}

### 5. Selected Directional Strategies
${directionalStrategy?.selectedDirections?.length > 0 ? directionalStrategy.selectedDirections.map((d: any, i: number) => `
${i + 1}. **${d.name}** - ${d.description || 'No description'}
   Year: ${d.mapping?.years?.year1 ? 'Year 1' : d.mapping?.years?.year2 ? 'Year 2' : 'Year 3'}
`).join('') : 'Not available'}

### 6. Core Capabilities to Build
${capabilities.length > 0 ? capabilities.map((c: any, i: number) => `
${i + 1}. **${c.name}** - ${c.description || 'No description'}
   Responsible: ${c.responsibleFunction || 'TBD'}
`).join('') : 'Not available'}

### Available Departments
${departments.length > 0 ? departments.map((d: any) => `- ${d.name}`).join('\n') : 'Not specified'}

`

  // Get format-specific output requirements
  const formatConfig = OBJECTIVES_INSTRUCTIONS.formats[format]

  // Format-specific instructions
  switch (format) {
    case 'smart':
      return buildSmartPrompt(contextSection, formatConfig)
    case 'bsc':
      return buildBscPrompt(contextSection, formatConfig)
    case 'okr':
      return buildOkrPrompt(contextSection, formatConfig)
  }
}

function buildSmartPrompt(contextSection: string, formatConfig: any): string {
  const { numberOfObjectives } = formatConfig

  return `${contextSection}

## Output Requirements

Generate ${numberOfObjectives.minimum}-${numberOfObjectives.maximum} SMART objectives that cover the strategic priorities.
Ensure objectives are distributed across different strategic themes.

IMPORTANT: Return ONLY valid JSON in this exact format:
{
  "objectives": [
    {
      "id": "obj_1",
      "objective": "Brief objective statement (action verb + outcome)",
      "specific": "Detailed description of what exactly will be accomplished and the scope",
      "measurable": "Specific metrics and targets (e.g., 'Increase X from Y to Z')",
      "achievable": "Why this is realistic and what enables achievement",
      "relevant": "How this connects to strategic directions, capabilities, or competitive strategy",
      "timeBound": "Specific timeline (e.g., 'By Q4 2026' or 'Within 18 months')",
      "owner": "Responsible department/function",
      "strategicAlignment": "Which strategy/direction this supports",
      "priority": "High|Medium|Low"
    }
  ]
}

Return ONLY the JSON, no additional text.`
}

function buildBscPrompt(contextSection: string, formatConfig: any): string {
  const { numberOfObjectives } = formatConfig

  return `${contextSection}

## Output Requirements

Generate ${numberOfObjectives.total.minimum}-${numberOfObjectives.total.maximum} objectives distributed across all four perspectives:
- Financial: ${numberOfObjectives.perPerspective.minimum}-${numberOfObjectives.perPerspective.maximum} objectives
- Customer: ${numberOfObjectives.perPerspective.minimum}-${numberOfObjectives.perPerspective.maximum} objectives
- Internal Process: ${numberOfObjectives.perPerspective.minimum}-${numberOfObjectives.perPerspective.maximum} objectives
- Learning & Growth: ${numberOfObjectives.perPerspective.minimum}-${numberOfObjectives.perPerspective.maximum} objectives

IMPORTANT: Return ONLY valid JSON in this exact format:
{
  "objectives": [
    {
      "id": "obj_1",
      "category": "Financial|Customer|Internal Process|Learning & Growth",
      "objective": "Clear objective statement",
      "description": "Detailed description of the objective",
      "kpis": [
        {
          "name": "KPI name",
          "target": "Target value with units",
          "baseline": "Current baseline value",
          "timeline": "Target achievement date",
          "measurement": "How this will be measured"
        }
      ],
      "owner": "Responsible department",
      "strategicAlignment": "Which strategy this supports",
      "priority": "High|Medium|Low"
    }
  ]
}

Return ONLY the JSON, no additional text.`
}

function buildOkrPrompt(contextSection: string, formatConfig: any): string {
  const { numberOfObjectives } = formatConfig

  return `${contextSection}

## Output Requirements

Generate ${numberOfObjectives.minimum}-${numberOfObjectives.maximum} corporate-level OKRs with ${numberOfObjectives.keyResultsPerObjective.minimum}-${numberOfObjectives.keyResultsPerObjective.maximum} Key Results each.
Focus on Year 1 / Q1-Q4 timeframe.

IMPORTANT: Return ONLY valid JSON in this exact format:
{
  "objectives": [
    {
      "id": "okr_1",
      "objective": "Inspirational, qualitative objective statement",
      "description": "Context and rationale for this objective",
      "keyResults": [
        {
          "id": "kr_1",
          "result": "Specific, measurable key result statement",
          "target": "Target value with units",
          "baseline": "Current baseline value",
          "progress": 0
        }
      ],
      "owner": "Responsible department",
      "quarter": "Q1 2026|Q2 2026|Q3 2026|Q4 2026|Full Year",
      "strategicAlignment": "Which strategy this supports",
      "priority": "High|Medium|Low"
    }
  ]
}

Return ONLY the JSON, no additional text.`
}
