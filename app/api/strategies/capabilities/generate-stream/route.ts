import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildCoreCapabilitiesPrompt, CoreCapabilitiesInput } from '@/lib/ai/prompts/strategies/capabilities'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { disciplineInfo } from '@/lib/strategy/competitiveStrategyConfig'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { CAPABILITIES_MESSAGES, createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'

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
  years: { year1?: boolean; year2?: boolean; year3?: boolean }
}

/**
 * POST /api/strategies/capabilities/generate-stream
 * Generate Core Capabilities with streaming progress updates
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
        controller.enqueue(encoder.encode(createProgressEvent('init', CAPABILITIES_MESSAGES.INIT, 5)))

        // Step 2: Fetch project settings (for departments)
        const projectSettings = await prisma.projectSettings.findUnique({
          where: { projectId },
        })

        const departments = (projectSettings?.departments as any[]) || []

        if (departments.length === 0) {
          controller.enqueue(encoder.encode(createErrorEvent(
            'No departments configured. Please configure departments in Project Settings first.'
          )))
          controller.close()
          return
        }

        // Step 3: Fetch Competitive Strategy
        controller.enqueue(encoder.encode(createProgressEvent('fetch_competitive', CAPABILITIES_MESSAGES.FETCH_COMPETITIVE, 10)))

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

        // Step 4: Analyze discipline
        controller.enqueue(encoder.encode(createProgressEvent('analyze_discipline', CAPABILITIES_MESSAGES.ANALYZE_DISCIPLINE, 15)))

        // Step 5: Fetch Directional Strategy
        controller.enqueue(encoder.encode(createProgressEvent('fetch_directional', CAPABILITIES_MESSAGES.FETCH_DIRECTIONAL, 20)))

        const latestDirectional = await prisma.directionalStrategyIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        // Extract selected directions with year info
        const selectedDirections: CoreCapabilitiesInput['selectedDirections'] = []
        const hinderingFactors: CoreCapabilitiesInput['hinderingFactors'] = []

        if (latestDirectional) {
          const directions = (latestDirectional.directions as unknown as Direction[]) || []
          const rawMappings = (latestDirectional.mappings as unknown as any[]) || []
          const cases = (latestDirectional.cases as unknown as DirectionCase[]) || []
          const selectedForMapping = (latestDirectional.selectedForMapping as unknown as string[]) || []

          // Normalize mappings: guided flow saves years as number[] (e.g. [1, 2, 3]),
          // standard flow saves years as { year1: boolean, year2: boolean, year3: boolean }
          const mappings: DirectionMapping[] = rawMappings.map(m => {
            if (Array.isArray((m as any).years)) {
              const yearsArr = (m as any).years as number[]
              return {
                directionId: m.directionId,
                years: {
                  year1: yearsArr.includes(1),
                  year2: yearsArr.includes(2),
                  year3: yearsArr.includes(3),
                },
                tactics: m.tactics,
              } as DirectionMapping
            }
            return m as DirectionMapping
          })

          // Build selected directions list with year info
          for (const dirId of selectedForMapping) {
            const direction = directions.find(d => d.id === dirId)
            const mapping = mappings.find(m => m.directionId === dirId)
            if (direction && mapping) {
              // Determine year from mapping
              let year = 1
              if (mapping.years?.year1) year = 1
              else if (mapping.years?.year2) year = 2
              else if (mapping.years?.year3) year = 3

              selectedDirections.push({
                id: direction.id,
                name: direction.name,
                description: direction.description || '',
                year,
              })
            }
          }

          // Extract hindering factors for selected directions
          for (const dirId of selectedForMapping) {
            const direction = directions.find(d => d.id === dirId)
            const dirCase = cases.find(c => c.directionId === dirId)
            if (direction && dirCase) {
              const factors: HinderFactor[] = []

              // Handle both old format and new format
              if (Array.isArray(dirCase.hinderingFactors)) {
                factors.push(...dirCase.hinderingFactors)
              } else if (dirCase.hinderingFactors) {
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

        // Step 6: Analyze directions
        controller.enqueue(encoder.encode(createProgressEvent('analyze_directions', CAPABILITIES_MESSAGES.ANALYZE_DIRECTIONS(selectedDirections.length), 30)))

        // Step 7: Fetch SWOT weaknesses
        controller.enqueue(encoder.encode(createProgressEvent('fetch_swot', CAPABILITIES_MESSAGES.FETCH_SWOT, 35)))

        const latestGeneralSwot = await prisma.generalSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const legacySwot = !latestGeneralSwot
          ? await prisma.swotIteration.findFirst({
              where: { projectId },
              orderBy: { version: 'desc' },
            })
          : null

        const generalWeaknesses = (latestGeneralSwot?.weaknesses || legacySwot?.weaknesses || []) as any[]

        // Get Department SWOT
        const latestDeptSwot = await prisma.departmentSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const departmentWeaknesses: CoreCapabilitiesInput['departmentWeaknesses'] = []
        if (latestDeptSwot?.departmentSwot) {
          const deptSwot = latestDeptSwot.departmentSwot as Record<string, { weaknesses: any[] }>
          for (const [deptId, data] of Object.entries(deptSwot)) {
            const dept = departments.find((d: any) => d.id === deptId)
            if (dept && data.weaknesses?.length > 0) {
              departmentWeaknesses.push({
                departmentName: dept.name,
                weaknesses: data.weaknesses,
              })
            }
          }
        }

        // Step 8: Analyze gaps
        controller.enqueue(encoder.encode(createProgressEvent('analyze_gaps', CAPABILITIES_MESSAGES.ANALYZE_GAPS(generalWeaknesses.length), 40)))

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

        // Build cache input
        const cacheInput = {
          competitiveDiscipline,
          selectedDirections: selectedDirections.map(d => d.id),
          hinderingFactorsCount: hinderingFactors.reduce((sum, hf) => sum + hf.factors.length, 0),
          generalWeaknessesCount: generalWeaknesses.length,
          departmentWeaknessesCount: departmentWeaknesses.reduce((sum, dw) => sum + dw.weaknesses.length, 0),
          departmentsCount: departments.length,
          generalInstructions: settings?.generalInstructions,
        }

        // Check if we have enough data
        if (selectedDirections.length === 0 && generalWeaknesses.length === 0) {
          controller.enqueue(encoder.encode(createErrorEvent(
            'Insufficient data to generate capabilities. Please complete Directional Strategy or SWOT Analysis first.'
          )))
          controller.close()
          return
        }

        // Step 9: Check cache
        controller.enqueue(encoder.encode(createProgressEvent('check_cache', CAPABILITIES_MESSAGES.CHECK_CACHE, 45)))

        let strategyData: any = null
        if (!skipCache) {
          const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
          if (cachedResponse) {
            strategyData = cachedResponse
            controller.enqueue(encoder.encode(createProgressEvent('cache_hit', CAPABILITIES_MESSAGES.CACHE_HIT, 80)))
          }
        }

        // If no cache hit, call AI
        if (!strategyData) {
          // Step 10: Prepare prompt
          controller.enqueue(encoder.encode(createProgressEvent('prepare', CAPABILITIES_MESSAGES.PREPARE, 50)))

          const prompt = buildCoreCapabilitiesPrompt(promptInput, settings || undefined)

          // Step 11: Generate with AI
          controller.enqueue(encoder.encode(createProgressEvent('generate', CAPABILITIES_MESSAGES.GENERATE, 55)))

          // Simulated progress steps during AI generation
          controller.enqueue(encoder.encode(createProgressEvent('identify', CAPABILITIES_MESSAGES.IDENTIFY_CAPABILITIES, 60)))

          let aiResponse: string
          try {
            aiResponse = await generateWithGemini(prompt, {
              model: 'gemini-2.5-flash',
              temperature: 0.7,
              maxOutputTokens: 4096,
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

          controller.enqueue(encoder.encode(createProgressEvent('responsibilities', CAPABILITIES_MESSAGES.DEFINE_RESPONSIBILITIES, 70)))
          controller.enqueue(encoder.encode(createProgressEvent('rationale', CAPABILITIES_MESSAGES.BUILD_RATIONALE, 75)))

          // Step 12: Parse response
          controller.enqueue(encoder.encode(createProgressEvent('parse', CAPABILITIES_MESSAGES.PARSE, 80)))

          try {
            strategyData = parseAIJsonResponse(aiResponse)
          } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
            controller.enqueue(encoder.encode(createErrorEvent(`Failed to parse AI response: ${errorMsg}. Please try again.`)))
            controller.close()
            return
          }

          // Cache the response
          await setCachedResponse(CACHE_ENDPOINT, cacheInput, strategyData, projectId)
        }

        // Step 13: Save iteration
        controller.enqueue(encoder.encode(createProgressEvent('save', CAPABILITIES_MESSAGES.SAVE, 90)))

        const latestCapabilities = await prisma.coreCapabilitiesIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const nextVersion = (latestCapabilities?.version ?? -1) + 1

        const newIteration = await prisma.coreCapabilitiesIteration.create({
          data: {
            projectId,
            version: nextVersion,
            capabilities: strategyData.capabilities || null,
          },
        })

        // Step 14: Complete
        controller.enqueue(encoder.encode(createProgressEvent('complete', CAPABILITIES_MESSAGES.COMPLETE, 100)))

        // Log activity
        if (userId) {
          await logActivity({
            projectId,
            userId,
            action: 'generated',
            targetType: 'capabilities',
            targetName: `Core Capabilities v${nextVersion}`,
          })
        }

        controller.enqueue(encoder.encode(createSuccessEvent({
          iteration: newIteration,
          message: `Generated Core Capabilities (version ${nextVersion})`,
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
