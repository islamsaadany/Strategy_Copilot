import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { buildTacticalPromptFromHardcodedInstructions, TACTICAL_PLANS_INSTRUCTIONS } from '@/lib/ai/prompts/instructions/tactical'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { TACTICAL_PLANS_MESSAGES, createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'

const CACHE_ENDPOINT = 'tactical-plans-generate'

interface Direction {
  id: string
  name: string
  description?: string
  category?: string
}

interface DirectionMapping {
  directionId: string
  years: { year1?: boolean; year2?: boolean; year3?: boolean }
  tactics?: {
    year1?: { keyTactics: string[]; keyTargets: string[] }
  }
}

interface Department {
  id: string
  name: string
  description?: string
}

/**
 * POST /api/plans/tactical/generate-stream
 * Generate tactical plans with streaming progress
 */
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder()
  const session = await auth()
  const userId = session?.user?.id

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const body = await request.json()
        const { projectId, skipCache } = body

        if (!projectId) {
          controller.enqueue(encoder.encode(createErrorEvent('Project ID is required')))
          controller.close()
          return
        }

        // Step 1: Initialize
        controller.enqueue(encoder.encode(createProgressEvent('init', TACTICAL_PLANS_MESSAGES.INIT, 5)))

        // Step 2: Fetch project settings
        controller.enqueue(encoder.encode(createProgressEvent('fetch_settings', TACTICAL_PLANS_MESSAGES.FETCH_SETTINGS, 10)))

        const projectSettings = await prisma.projectSettings.findUnique({
          where: { projectId },
        })

        const departments = (projectSettings?.departments as unknown as Department[]) || []

        // Validate departments
        controller.enqueue(encoder.encode(createProgressEvent('validate_departments', TACTICAL_PLANS_MESSAGES.VALIDATE_DEPARTMENTS, 15)))

        if (departments.length === 0) {
          controller.enqueue(encoder.encode(createErrorEvent(
            'No departments configured. Please configure departments in Project Settings first.'
          )))
          controller.close()
          return
        }

        // Step 3: Fetch Directional Strategy
        controller.enqueue(encoder.encode(createProgressEvent('fetch_directional', TACTICAL_PLANS_MESSAGES.FETCH_DIRECTIONAL, 20)))

        const latestDirectional = await prisma.directionalStrategyIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        if (!latestDirectional) {
          controller.enqueue(encoder.encode(createErrorEvent(
            'No directional strategy found. Please complete the Directional Strategy phase first.'
          )))
          controller.close()
          return
        }

        const directions = (latestDirectional.directions as unknown as Direction[]) || []
        const rawMappings = (latestDirectional.mappings as unknown as any[]) || []
        const selectedForMapping = (latestDirectional.selectedForMapping as unknown as string[]) || []
        const yearDistribution = latestDirectional.yearDistribution as any

        // Normalize mappings: guided flow saves years as number[] (e.g. [1, 2, 3]),
        // standard flow saves years as { year1: boolean, year2: boolean, year3: boolean }
        const mappings: DirectionMapping[] = rawMappings.map(m => {
          if (Array.isArray(m.years)) {
            return {
              directionId: m.directionId,
              years: {
                year1: m.years.includes(1),
                year2: m.years.includes(2),
                year3: m.years.includes(3),
              },
              tactics: m.tactics,
            }
          }
          return m as DirectionMapping
        })

        // Step 4: Identify Year 1 directions
        controller.enqueue(encoder.encode(createProgressEvent('identify_year1', TACTICAL_PLANS_MESSAGES.IDENTIFY_YEAR1, 30)))

        const year1Directions: Array<{
          direction: Direction
          mapping: DirectionMapping
        }> = []

        for (const dirId of selectedForMapping) {
          const direction = directions.find(d => d.id === dirId)
          const mapping = mappings.find(m => m.directionId === dirId)

          if (direction && mapping && mapping.years?.year1) {
            year1Directions.push({ direction, mapping })
          }
        }

        // Fallback: if no mappings matched but yearDistribution exists (guided flow),
        // derive year1 directions from yearDistribution
        if (year1Directions.length === 0 && yearDistribution?.year1?.directions?.length > 0) {
          for (const yd of yearDistribution.year1.directions) {
            const direction = directions.find(d => d.id === yd.directionId)
            if (direction) {
              year1Directions.push({
                direction,
                mapping: {
                  directionId: yd.directionId,
                  years: { year1: true, year2: false, year3: false },
                  tactics: { year1: { keyTactics: yd.tactics || [], keyTargets: [] } },
                },
              })
            }
          }
        }

        if (year1Directions.length === 0) {
          controller.enqueue(encoder.encode(createErrorEvent(
            'No Year 1 directions found. Please map at least one direction to Year 1 in the Directional Strategy phase.'
          )))
          controller.close()
          return
        }

        // Get global settings
        const settings = await prisma.settings.findUnique({
          where: { id: 'global' },
        })

        // Build cache input
        const cacheInput = {
          year1DirectionIds: year1Directions.map(d => d.direction.id),
          departmentsCount: departments.length,
          generalInstructions: settings?.generalInstructions,
        }

        // Check cache
        controller.enqueue(encoder.encode(createProgressEvent('check_cache', TACTICAL_PLANS_MESSAGES.CHECK_CACHE, 35)))

        let plansData: any = null
        if (!skipCache) {
          const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
          if (cachedResponse) {
            plansData = cachedResponse
            controller.enqueue(encoder.encode(createProgressEvent('cache_hit', TACTICAL_PLANS_MESSAGES.CACHE_HIT, 80)))
          }
        }

        // If no cache, generate with AI
        if (!plansData) {
          controller.enqueue(encoder.encode(createProgressEvent('prepare', TACTICAL_PLANS_MESSAGES.PREPARE, 40)))

          // Build prompt
          const prompt = buildTacticalPlansPrompt(year1Directions, departments, settings)

          controller.enqueue(encoder.encode(createProgressEvent('generate', TACTICAL_PLANS_MESSAGES.GENERATE, 50)))

          // Show progress for each direction
          for (let i = 0; i < year1Directions.length; i++) {
            const dir = year1Directions[i]
            const progress = 50 + Math.floor((i / year1Directions.length) * 25)
            controller.enqueue(encoder.encode(createProgressEvent(
              'generate_direction',
              TACTICAL_PLANS_MESSAGES.GENERATE_DIRECTION(dir.direction.name),
              progress
            )))
          }

          let aiResponse: string
          try {
            aiResponse = await generateWithGemini(prompt, {
              model: 'gemini-2.5-flash',
              temperature: 0.7,
              maxOutputTokens: 16384,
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
          controller.enqueue(encoder.encode(createProgressEvent('parse', TACTICAL_PLANS_MESSAGES.PARSE, 80)))

          try {
            plansData = parseAIJsonResponse(aiResponse)
          } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
            controller.enqueue(encoder.encode(createErrorEvent(`Failed to parse AI response: ${errorMsg}. Please try again.`)))
            controller.close()
            return
          }

          // Cache the response
          await setCachedResponse(CACHE_ENDPOINT, cacheInput, plansData, projectId)
        }

        // Step 5: Save iteration
        controller.enqueue(encoder.encode(createProgressEvent('save', TACTICAL_PLANS_MESSAGES.SAVE, 90)))

        const latestPlans = await prisma.tacticalPlansIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const nextVersion = (latestPlans?.version ?? -1) + 1

        const newIteration = await prisma.tacticalPlansIteration.create({
          data: {
            projectId,
            version: nextVersion,
            plans: plansData.plans || null,
          },
        })

        // Step 6: Complete
        controller.enqueue(encoder.encode(createProgressEvent('complete', TACTICAL_PLANS_MESSAGES.COMPLETE, 100)))

        // Log activity
        if (userId) {
          await logActivity({
            projectId,
            userId,
            action: 'generated',
            targetType: 'plan',
            targetName: `Tactical Plans v${nextVersion}`,
          })
        }

        controller.enqueue(encoder.encode(createSuccessEvent({
          iteration: newIteration,
          message: `Generated Tactical Plans (version ${nextVersion}) for ${year1Directions.length} directions`,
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

function buildTacticalPlansPrompt(
  year1Directions: Array<{ direction: Direction; mapping: DirectionMapping }>,
  departments: Department[],
  _settings: any // kept for backward compatibility but unused - instructions are now hard-coded
): string {
  // Get hard-coded instructions
  const hardcodedInstructions = buildTacticalPromptFromHardcodedInstructions()
  const { tacticGeneration, outputFormat } = TACTICAL_PLANS_INSTRUCTIONS

  // Build directions context
  const directionsContext = year1Directions.map((item, index) => {
    const existingTactics = item.mapping.tactics?.year1?.keyTactics || []
    const existingTargets = item.mapping.tactics?.year1?.keyTargets || []

    return `
### Direction ${index + 1}: ${item.direction.name}
- **Category:** ${item.direction.category || 'N/A'}
- **Description:** ${item.direction.description || 'N/A'}
${existingTactics.length > 0 ? `- **Key Tactics from Strategy:** ${existingTactics.join(', ')}` : ''}
${existingTargets.length > 0 ? `- **Key Targets:** ${existingTargets.join(', ')}` : ''}`
  }).join('\n')

  // Build departments context
  const departmentsContext = departments.map(d => `- ${d.name}${d.description ? `: ${d.description}` : ''}`).join('\n')

  return `${hardcodedInstructions}

## Year 1 Strategic Directions to Plan:
${directionsContext}

## Available Departments/Functions (for Owners and Requirements):
${departmentsContext}

## Output Requirements

Generate ${tacticGeneration.numberOfTactics.recommended} tactics for EACH direction. Each tactic should span realistic time in quarters (some in Q1 only, some across multiple quarters).

IMPORTANT: Return ONLY valid JSON in this exact format:
{
  "plans": [
    {
      "directionId": "direction_id_here",
      "directionName": "Direction Name",
      "directionDescription": "Direction description",
      "tactics": [
        {
          "id": "tactic_1",
          "name": "Tactic Name",
          "description": "What this tactic involves and its scope",
          "outcomes": "Specific measurable outcomes with targets (e.g., 'Market research report with 5 competitor analyses and 3 customer segments')",
          "owner": "Department/Function Name",
          "requirements": "Team1: Contribution needed; Team2: Another contribution needed",
          "quarters": {
            "q1": true,
            "q2": false,
            "q3": false,
            "q4": false
          }
        }
      ]
    }
  ]
}

Ensure each directionId matches exactly: ${year1Directions.map(d => d.direction.id).join(', ')}

Return ONLY the JSON, no additional text.`
}
