import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildDepartmentSwotPrompt, buildGuidedDepartmentSwotPrompt, FoundationData, Department } from '@/lib/ai/prompts/swot'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { DEPT_SWOT_MESSAGES, createProgressEvent, createErrorEvent, createSuccessEvent } from '@/lib/utils/copilotMessages'

const CACHE_ENDPOINT = 'swot-department-generate'

/**
 * POST /api/swot/department/generate-stream
 * Generate Department SWOT analysis with streaming progress updates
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
        const { projectId, skipCache, departmentId, guidedAnswers } = body
        const hasGuidedAnswers = guidedAnswers && typeof guidedAnswers === 'object' && Object.keys(guidedAnswers).length > 0

        if (!projectId) {
          controller.enqueue(encoder.encode(createErrorEvent('Project ID is required')))
          controller.close()
          return
        }

        // Check if this is a single department regeneration
        const isSingleDepartment = !!departmentId

        // Step 1: Initialize
        controller.enqueue(encoder.encode(createProgressEvent('init', DEPT_SWOT_MESSAGES.INIT, 5)))

        // Step 2: Fetch departments
        controller.enqueue(encoder.encode(createProgressEvent('fetch_depts', DEPT_SWOT_MESSAGES.FETCH_DEPTS, 10)))

        const projectSettings = await prisma.projectSettings.findUnique({
          where: { projectId },
        })

        const allDepartments: Department[] = Array.isArray(projectSettings?.departments)
          ? (projectSettings.departments as unknown as Department[])
          : []

        if (allDepartments.length === 0) {
          controller.enqueue(encoder.encode(createErrorEvent('No departments configured. Please configure departments in Settings first.')))
          controller.close()
          return
        }

        // Filter to single department if departmentId is provided
        const departments = isSingleDepartment
          ? allDepartments.filter(d => d.id === departmentId)
          : allDepartments

        if (isSingleDepartment && departments.length === 0) {
          controller.enqueue(encoder.encode(createErrorEvent('Department not found')))
          controller.close()
          return
        }

        // Step 3: Fetch files
        controller.enqueue(encoder.encode(createProgressEvent('fetch_files', DEPT_SWOT_MESSAGES.FETCH_FILES, 15)))

        const files = await prisma.uploadedFile.findMany({
          where: { projectId },
          select: {
            id: true,
            fileName: true,
            extractedText: true,
          },
        })

        if (files.length === 0 && !hasGuidedAnswers) {
          controller.enqueue(encoder.encode(createErrorEvent('No inputs found. Please upload documents or complete guided questions first.')))
          controller.close()
          return
        }

        // Step 4: Extract text (if files exist)
        let extractedTexts: string[] = []
        if (files.length > 0) {
          controller.enqueue(encoder.encode(createProgressEvent('extract_text', DEPT_SWOT_MESSAGES.EXTRACT_TEXT(files.length), 25)))
          extractedTexts = files
            .filter(f => f.extractedText)
            .map(f => f.extractedText as string)
        } else if (hasGuidedAnswers) {
          controller.enqueue(encoder.encode(createProgressEvent('extract_text', 'Processing guided answers...', 25)))
        }

        // Step 5: Fetch foundation data
        controller.enqueue(encoder.encode(createProgressEvent('fetch_foundation', DEPT_SWOT_MESSAGES.FETCH_FOUNDATION, 30)))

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

        // Get settings
        const settings = await prisma.settings.findUnique({
          where: { id: 'global' },
        })

        // Step 6: Check cache
        controller.enqueue(encoder.encode(createProgressEvent('check_cache', DEPT_SWOT_MESSAGES.CHECK_CACHE, 35)))

        const cacheInput = {
          extractedTexts,
          foundationData,
          generalInstructions: settings?.generalInstructions,
          phaseSettings: settings?.phaseSettings,
          departments,
          guidedAnswers: guidedAnswers || null,
          type: 'department',
        }

        let deptSwotData
        if (!skipCache) {
          const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
          if (cachedResponse) {
            deptSwotData = cachedResponse
            controller.enqueue(encoder.encode(createProgressEvent('cache_hit', DEPT_SWOT_MESSAGES.CACHE_HIT, 70)))
          }
        }

        // If no cache hit, call AI
        if (!deptSwotData) {
          // Step 7: Prepare prompt
          controller.enqueue(encoder.encode(createProgressEvent('prepare_prompt', DEPT_SWOT_MESSAGES.PREPARE_PROMPT, 40)))

          let prompt: string
          if (hasGuidedAnswers && extractedTexts.length === 0) {
            // Q&A-only generation
            prompt = buildGuidedDepartmentSwotPrompt(departments, guidedAnswers, foundationData)
          } else {
            // Document-based (or hybrid) generation
            prompt = buildDepartmentSwotPrompt(
              extractedTexts,
              departments,
              foundationData,
              settings || undefined
            )
          }

          // Step 8: Analyze departments with AI
          controller.enqueue(encoder.encode(createProgressEvent('analyze_depts', DEPT_SWOT_MESSAGES.ANALYZE_DEPTS(departments.length), 50)))

          const selectedModel = 'gemini-2.5-flash'

          let aiResponse: string
          try {
            // Step 9: Generate SWOT
            controller.enqueue(encoder.encode(createProgressEvent('generate_swot', DEPT_SWOT_MESSAGES.GENERATE_SWOT, 60)))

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

          // Step 10: Parse response
          controller.enqueue(encoder.encode(createProgressEvent('parse_response', DEPT_SWOT_MESSAGES.PARSE_RESPONSE, 75)))

          try {
            deptSwotData = parseAIJsonResponse(aiResponse)

            // Step 11: Validate
            controller.enqueue(encoder.encode(createProgressEvent('validate', DEPT_SWOT_MESSAGES.VALIDATE, 80)))

            if (!deptSwotData || typeof deptSwotData !== 'object') {
              throw new Error('Parsed response is not an object')
            }

            if (!deptSwotData.departmentSwot || typeof deptSwotData.departmentSwot !== 'object') {
              deptSwotData.departmentSwot = {}
            }

            // Ensure each department has strengths and weaknesses arrays
            for (const dept of departments) {
              if (!deptSwotData.departmentSwot[dept.id]) {
                deptSwotData.departmentSwot[dept.id] = { strengths: [], weaknesses: [] }
              } else {
                deptSwotData.departmentSwot[dept.id].strengths = Array.isArray(deptSwotData.departmentSwot[dept.id].strengths)
                  ? deptSwotData.departmentSwot[dept.id].strengths
                  : []
                deptSwotData.departmentSwot[dept.id].weaknesses = Array.isArray(deptSwotData.departmentSwot[dept.id].weaknesses)
                  ? deptSwotData.departmentSwot[dept.id].weaknesses
                  : []
              }
            }

            const deptCount = Object.keys(deptSwotData.departmentSwot).length
            console.log(`Department SWOT parsed successfully: ${deptCount} departments`)

          } catch (parseError) {
            const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
            controller.enqueue(encoder.encode(createErrorEvent(`Failed to parse AI response: ${errorMsg}. Please try again.`)))
            controller.close()
            return
          }

          // Cache the successful response
          await setCachedResponse(CACHE_ENDPOINT, cacheInput, deptSwotData, projectId)
        }

        // Step 12: Save to database
        controller.enqueue(encoder.encode(createProgressEvent('save', DEPT_SWOT_MESSAGES.SAVE, 90)))

        const latestDeptSwot = await prisma.departmentSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        let newDeptSwot
        let messageText

        if (isSingleDepartment && latestDeptSwot) {
          // For single department: merge with existing data in the same version
          const existingDeptSwot = (latestDeptSwot.departmentSwot as Record<string, any>) || {}
          const mergedDeptSwot = {
            ...existingDeptSwot,
            ...deptSwotData.departmentSwot,
          }

          newDeptSwot = await prisma.departmentSwotIteration.update({
            where: { id: latestDeptSwot.id },
            data: {
              departmentSwot: mergedDeptSwot,
            },
          })
          messageText = `Regenerated SWOT for ${departments[0]?.name || 'department'}`
        } else {
          // For all departments: create a new version
          const nextVersion = (latestDeptSwot?.version ?? -1) + 1

          newDeptSwot = await prisma.departmentSwotIteration.create({
            data: {
              projectId,
              version: nextVersion,
              departmentSwot: deptSwotData.departmentSwot,
            },
          })
          messageText = `Generated Department SWOT analysis (version ${nextVersion}) for ${departments.length} department(s)`
        }

        // Log activity
        if (userId) {
          await logActivity({
            projectId,
            userId,
            action: 'generated',
            targetType: 'swot',
            targetName: isSingleDepartment
              ? `${departments[0]?.name || 'Department'} SWOT`
              : `Department SWOT (${departments.length} depts)`,
          })
        }

        // Step 13: Complete
        controller.enqueue(encoder.encode(createProgressEvent('complete', DEPT_SWOT_MESSAGES.COMPLETE, 100)))

        controller.enqueue(encoder.encode(createSuccessEvent({
          departmentSwot: newDeptSwot,
          message: messageText,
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
