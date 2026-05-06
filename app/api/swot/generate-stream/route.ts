import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildGeneralSwotPrompt, FoundationData } from '@/lib/ai/prompts/swot'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { SWOT_MESSAGES, createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'
import {
  buildGuidedSessionContext,
  buildHybridPrompt,
  buildGuidedOnlyPrompt,
  buildEnrichedGuidedPrompt,
  buildEnrichedHybridPrompt,
  GuidedSessionData,
  FoundationContext,
  MicroAnalysisContext,
  MacroAnalysisContext,
  DepartmentContext,
} from '@/lib/ai/prompts/analysis/swot-guided'

const CACHE_ENDPOINT = 'swot-general-generate'

/**
 * POST /api/swot/generate-stream
 * Generate SWOT analysis with streaming progress updates
 */
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      try {
        // Get session for activity logging
        const session = await auth()
        const userId = session?.user?.id

        const body = await request.json()
        const { projectId, skipCache } = body

        if (!projectId) {
          controller.enqueue(encoder.encode(createErrorEvent('Project ID is required')))
          controller.close()
          return
        }

        // Step 1: Initialize
        controller.enqueue(encoder.encode(createProgressEvent('init', SWOT_MESSAGES.INIT, 5)))

        // Step 2: Fetch files and guided sessions
        controller.enqueue(encoder.encode(createProgressEvent('fetch_files', 'Gathering your inputs...', 10)))

        // Fetch uploaded files
        const files = await prisma.uploadedFile.findMany({
          where: { projectId },
          select: {
            id: true,
            fileName: true,
            extractedText: true,
          },
        })

        // Fetch guided sessions
        const guidedSessions = await prisma.swotGuidedSession.findMany({
          where: { projectId },
        })

        const hasFiles = files.length > 0
        const hasGuidedSessions = guidedSessions.some((s) => {
          const questions = s.questions as any[]
          return questions.some((q) => q.answer && q.answer.trim() !== '')
        })

        // Check if we have any input at all
        if (!hasFiles && !hasGuidedSessions) {
          controller.enqueue(encoder.encode(createErrorEvent('No inputs found. Please upload documents or complete guided sessions first.')))
          controller.close()
          return
        }

        // Step 3: Extract text from documents
        let extractedTexts: string[] = []
        if (hasFiles) {
          controller.enqueue(encoder.encode(createProgressEvent('extract_text', SWOT_MESSAGES.EXTRACT_TEXT(files.length), 20)))
          extractedTexts = files
            .filter(f => f.extractedText)
            .map(f => f.extractedText as string)
        }

        // Prepare guided session data
        const guidedSessionData: GuidedSessionData[] = guidedSessions
          .filter((s) => {
            const questions = s.questions as any[]
            return questions.some((q) => q.answer && q.answer.trim() !== '')
          })
          .map((s) => ({
            category: s.category,
            questions: s.questions as any[],
          }))

        // Determine generation mode
        const generationMode = hasFiles && hasGuidedSessions ? 'hybrid' : hasFiles ? 'documents' : 'guided'
        console.log(`SWOT Generation mode: ${generationMode} (files: ${files.length}, guided sessions: ${guidedSessionData.length})`)

        // Step 4: Fetch foundation data
        controller.enqueue(encoder.encode(createProgressEvent('fetch_foundation', SWOT_MESSAGES.FETCH_FOUNDATION, 30)))

        const foundationActive = await prisma.foundationActive.findUnique({
          where: { projectId },
        })

        let foundationData: FoundationData | undefined

        if (foundationActive) {
          const iterations = await prisma.foundationIteration.findMany({
            where: { projectId },
          })

          foundationData = {
            whoWeAre: iterations.find(i => i.version === foundationActive.whoWeAreVersion)?.whoWeAre || '',
            purpose: iterations.find(i => i.version === foundationActive.purposeVersion)?.purpose || '',
            winningAspiration: iterations.find(i => i.version === foundationActive.winningAspirationVersion)?.winningAspiration || '',
            northStar: iterations.find(i => i.version === foundationActive.northStarVersion)?.northStar || '',
            coreValues: iterations.find(i => i.version === foundationActive.coreValuesVersion)?.coreValues || '',
          }
        }

        // Step 4b: Fetch Micro, Macro, and Department analysis data
        controller.enqueue(encoder.encode(createProgressEvent('fetch_analysis', 'Gathering analysis context...', 32)))

        let microContext: MicroAnalysisContext | null = null
        let macroContext: MacroAnalysisContext | null = null
        let departmentContext: DepartmentContext | null = null

        // Fetch latest Micro Analysis
        const latestMicro = await prisma.microAnalysisIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })
        if (latestMicro) {
          microContext = {
            competitiveRivalry: (latestMicro.competitiveRivalry as any[]) || [],
            threatOfNewEntrants: (latestMicro.threatOfNewEntrants as any[]) || [],
            threatOfSubstitutes: (latestMicro.threatOfSubstitutes as any[]) || [],
            supplierPower: (latestMicro.supplierPower as any[]) || [],
            buyerPower: (latestMicro.buyerPower as any[]) || [],
            overallAssessment: (latestMicro.overallAssessment as string) || undefined,
          }
        }

        // Fetch latest Macro Analysis
        const latestMacro = await prisma.macroAnalysisIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })
        if (latestMacro) {
          macroContext = {
            demographic: (latestMacro.demographic as any[]) || [],
            economic: (latestMacro.economic as any[]) || [],
            social: (latestMacro.social as any[]) || [],
            technological: (latestMacro.technological as any[]) || [],
            environmental: (latestMacro.environmental as any[]) || [],
            political: (latestMacro.political as any[]) || [],
            overallAssessment: (latestMacro.overallAssessment as string) || undefined,
          }
        }

        // Fetch latest Department SWOT
        const latestDeptSwot = await prisma.departmentSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })
        if (latestDeptSwot && latestDeptSwot.departmentSwot) {
          // Fetch department names
          const projectSettings = await prisma.projectSettings.findUnique({
            where: { projectId },
          })
          const deptList = (projectSettings?.departments as any[]) || []
          const deptMap: Record<string, string> = {}
          for (const d of deptList) {
            deptMap[d.id] = d.name
          }

          const rawDeptSwot = latestDeptSwot.departmentSwot as Record<string, any>
          const deptCtx: DepartmentContext = {}
          for (const [deptId, data] of Object.entries(rawDeptSwot)) {
            const deptName = deptMap[deptId] || deptId
            deptCtx[deptName] = {
              strengths: data.strengths || [],
              weaknesses: data.weaknesses || [],
            }
          }
          if (Object.keys(deptCtx).length > 0) {
            departmentContext = deptCtx
          }
        }

        const hasEnrichment = !!microContext || !!macroContext || !!departmentContext
        console.log(`Enrichment context: micro=${!!microContext}, macro=${!!macroContext}, dept=${!!departmentContext}`)

        // Get settings
        const settings = await prisma.settings.findUnique({
          where: { id: 'global' },
        })

        // Step 5: Check cache
        controller.enqueue(encoder.encode(createProgressEvent('check_cache', SWOT_MESSAGES.CHECK_CACHE, 35)))

        const cacheInput = {
          extractedTexts,
          guidedSessionData,
          foundationData,
          generalInstructions: settings?.generalInstructions,
          phaseSettings: settings?.phaseSettings,
          type: 'general',
          generationMode,
        }

        let swotData
        if (!skipCache) {
          const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
          if (cachedResponse) {
            swotData = cachedResponse
            controller.enqueue(encoder.encode(createProgressEvent('cache_hit', SWOT_MESSAGES.CACHE_HIT, 70)))
          }
        }

        // If no cache hit, call AI
        if (!swotData) {
          // Step 6: Prepare prompt based on generation mode
          controller.enqueue(encoder.encode(createProgressEvent('prepare_prompt', SWOT_MESSAGES.PREPARE_PROMPT, 40)))

          // Build Foundation context for guided prompts
          const foundationContext: FoundationContext | null = foundationData ? {
            whoWeAre: foundationData.whoWeAre,
            purpose: foundationData.purpose,
            winningAspiration: foundationData.winningAspiration,
            northStar: foundationData.northStar,
            coreValues: foundationData.coreValues,
          } : null

          let prompt: string
          if (generationMode === 'hybrid') {
            // Hybrid: Both documents and guided sessions
            const combinedDocText = extractedTexts.join('\n\n---\n\n')
            if (hasEnrichment) {
              prompt = buildEnrichedHybridPrompt(combinedDocText, guidedSessionData, foundationContext, microContext, macroContext, departmentContext)
            } else {
              prompt = buildHybridPrompt(combinedDocText, guidedSessionData, foundationContext)
            }
          } else if (generationMode === 'guided') {
            // Guided only: No documents
            if (hasEnrichment) {
              prompt = buildEnrichedGuidedPrompt(guidedSessionData, foundationContext, microContext, macroContext, departmentContext)
            } else {
              prompt = buildGuidedOnlyPrompt(guidedSessionData, foundationContext)
            }
          } else {
            // Documents only: Original behavior
            prompt = buildGeneralSwotPrompt(
              extractedTexts,
              foundationData,
              settings || undefined
            )
          }

          // Step 7: Analyze documents with AI
          controller.enqueue(encoder.encode(createProgressEvent('analyze_docs', SWOT_MESSAGES.ANALYZE_DOCS, 50)))

          const selectedModel = 'gemini-2.5-flash'

          let aiResponse: string
          try {
            // Step 8: Generate SWOT
            controller.enqueue(encoder.encode(createProgressEvent('generate_swot', SWOT_MESSAGES.GENERATE_SWOT, 60)))

            aiResponse = await generateWithGemini(prompt, {
              model: selectedModel,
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

          // Step 9: Parse response
          controller.enqueue(encoder.encode(createProgressEvent('parse_response', SWOT_MESSAGES.PARSE_RESPONSE, 75)))

          try {
            swotData = parseAIJsonResponse(aiResponse)

            // Step 10: Validate
            controller.enqueue(encoder.encode(createProgressEvent('validate', SWOT_MESSAGES.VALIDATE, 80)))

            if (!swotData || typeof swotData !== 'object') {
              throw new Error('Parsed response is not an object')
            }

            swotData.strengths = Array.isArray(swotData.strengths) ? swotData.strengths : []
            swotData.weaknesses = Array.isArray(swotData.weaknesses) ? swotData.weaknesses : []
            swotData.opportunities = Array.isArray(swotData.opportunities) ? swotData.opportunities : []
            swotData.threats = Array.isArray(swotData.threats) ? swotData.threats : []

            console.log(`General SWOT parsed successfully: S:${swotData.strengths.length}, W:${swotData.weaknesses.length}, O:${swotData.opportunities.length}, T:${swotData.threats.length}`)

          } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
            controller.enqueue(encoder.encode(createErrorEvent(`Failed to parse AI response: ${errorMsg}. Please try again.`)))
            controller.close()
            return
          }

          // Cache the successful response
          await setCachedResponse(CACHE_ENDPOINT, cacheInput, swotData, projectId)
        }

        // Step 11: Save to database
        controller.enqueue(encoder.encode(createProgressEvent('save', SWOT_MESSAGES.SAVE, 90)))

        const latestSwot = await prisma.generalSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const nextVersion = (latestSwot?.version ?? -1) + 1

        const newSwot = await prisma.generalSwotIteration.create({
          data: {
            projectId,
            version: nextVersion,
            strengths: swotData.strengths || [],
            weaknesses: swotData.weaknesses || [],
            opportunities: swotData.opportunities || [],
            threats: swotData.threats || [],
          },
        })

        // Log activity
        if (userId) {
          await logActivity({
            projectId,
            userId,
            action: 'generated',
            targetType: 'swot',
            targetName: `General SWOT v${nextVersion}`,
          })
        }

        // Step 12: Complete
        controller.enqueue(encoder.encode(createProgressEvent('complete', SWOT_MESSAGES.COMPLETE, 100)))

        // Build success message based on generation mode
        let successMessage = `Generated General SWOT analysis (version ${nextVersion})`
        if (generationMode === 'hybrid') {
          successMessage += ` from ${files.length} document(s) and ${guidedSessionData.length} guided session(s)`
        } else if (generationMode === 'guided') {
          successMessage += ` from ${guidedSessionData.length} guided session(s)`
        } else {
          successMessage += ` from ${files.length} document(s)`
        }

        controller.enqueue(encoder.encode(createSuccessEvent({
          swot: newSwot,
          message: successMessage,
          generationMode,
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
