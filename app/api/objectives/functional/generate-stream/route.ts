import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { FUNCTIONAL_OBJECTIVES_INSTRUCTIONS, buildFunctionalObjectivesPrompt } from '@/lib/ai/prompts/instructions/functional-objectives'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { FUNCTIONAL_OBJECTIVES_MESSAGES } from '@/lib/utils/copilotMessages'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

interface Department {
  id: string
  name: string
  description?: string
}

interface DepartmentSwotData {
  strengths: { title: string; description: string }[]
  weaknesses: { title: string; description: string }[]
}

// POST /api/objectives/functional/generate-stream
export async function POST(request: NextRequest) {
  const encoder = new TextEncoder()
  const session = await auth()
  const userId = session?.user?.id

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (data: any) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        const body = await request.json()
        const { projectId, format = 'smart', skipCache = false } = body

        if (!projectId) {
          sendEvent({ type: 'error', error: 'Project ID is required' })
          controller.close()
          return
        }

        // Step 1: Fetch project settings (departments)
        sendEvent({ type: 'progress', step: 'settings', message: FUNCTIONAL_OBJECTIVES_MESSAGES.FETCH_SETTINGS, progress: 5 })

        const projectSettings = await prisma.projectSettings.findUnique({
          where: { projectId },
        })

        const departments = (projectSettings?.departments as unknown as Department[]) || []

        if (departments.length === 0) {
          sendEvent({ type: 'error', error: 'No departments configured. Please add departments in project settings.' })
          controller.close()
          return
        }

        // Step 2: Fetch company objectives
        sendEvent({ type: 'progress', step: 'company_objectives', message: FUNCTIONAL_OBJECTIVES_MESSAGES.FETCH_COMPANY_OBJECTIVES, progress: 15 })

        const companyObjectivesIteration = await prisma.corporateObjectivesIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        if (!companyObjectivesIteration?.objectives) {
          sendEvent({ type: 'error', error: 'Company objectives not found. Please generate company objectives first.' })
          controller.close()
          return
        }

        // Step 3: Fetch departmental SWOT
        sendEvent({ type: 'progress', step: 'department_swot', message: FUNCTIONAL_OBJECTIVES_MESSAGES.FETCH_DEPT_SWOT, progress: 25 })

        const departmentSwotIteration = await prisma.departmentSwotIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const departmentSwot = (departmentSwotIteration?.departmentSwot as unknown as Record<string, DepartmentSwotData>) || {}

        // Step 4: Fetch directional strategy (for tactics and targets)
        sendEvent({ type: 'progress', step: 'directional', message: FUNCTIONAL_OBJECTIVES_MESSAGES.FETCH_DIRECTIONAL, progress: 35 })

        const directionalIteration = await prisma.directionalStrategyIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const directions = (directionalIteration?.directions as any[]) || []
        const mappings = (directionalIteration?.mappings as any[]) || []

        // Step 5: Fetch competitive strategy
        sendEvent({ type: 'progress', step: 'competitive', message: FUNCTIONAL_OBJECTIVES_MESSAGES.FETCH_COMPETITIVE, progress: 45 })

        const competitiveIteration = await prisma.competitiveStrategyIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        // Step 6: Generate functional objectives for each department
        sendEvent({ type: 'progress', step: 'generating', message: FUNCTIONAL_OBJECTIVES_MESSAGES.GENERATING, progress: 55 })

        const functionalObjectives: Record<string, any> = {}

        // Build context for AI
        const context = {
          companyObjectives: companyObjectivesIteration.objectives,
          companyFormat: String(companyObjectivesIteration.format || format),
          directions,
          mappings,
          competitiveStrategy: {
            externalDirection: typeof competitiveIteration?.externalDirection === 'string' ? competitiveIteration.externalDirection : undefined,
            internalDirection: typeof competitiveIteration?.internalDirection === 'string' ? competitiveIteration.internalDirection : undefined,
          },
        }

        // Generate for each department
        for (let i = 0; i < departments.length; i++) {
          const dept = departments[i]
          const progress = 55 + Math.round((i / departments.length) * 35)

          sendEvent({
            type: 'progress',
            step: 'generating_dept',
            message: FUNCTIONAL_OBJECTIVES_MESSAGES.GENERATE(dept.name),
            progress,
          })

          const deptSwot = departmentSwot[dept.id] || { strengths: [], weaknesses: [] }

          // Build prompt for this department
          const prompt = buildFunctionalObjectivesPrompt({
            department: dept,
            departmentSwot: deptSwot,
            context,
            format,
          })

          try {
            const model = genAI.getGenerativeModel({
              model: 'gemini-2.0-flash',
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 4096,
              },
            })

            const result = await model.generateContent(prompt)
            const responseText = result.response.text()

            // Parse JSON from response
            const jsonMatch = responseText.match(/\{[\s\S]*\}/)
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0])
              functionalObjectives[dept.id] = {
                departmentName: dept.name,
                objectives: parsed.objectives || [],
                initiatives: parsed.initiatives || [],
              }
            }
          } catch (aiError) {
            console.error(`Error generating for ${dept.name}:`, aiError)
            // Continue with next department even if one fails
            functionalObjectives[dept.id] = {
              departmentName: dept.name,
              objectives: [],
              initiatives: [],
            }
          }
        }

        // Step 7: Save to database
        sendEvent({ type: 'progress', step: 'saving', message: FUNCTIONAL_OBJECTIVES_MESSAGES.SAVE, progress: 95 })

        // Get latest version
        const latestIteration = await prisma.functionalObjectivesIteration.findFirst({
          where: { projectId },
          orderBy: { version: 'desc' },
        })

        const newVersion = (latestIteration?.version || 0) + 1

        const newIteration = await prisma.functionalObjectivesIteration.create({
          data: {
            projectId,
            version: newVersion,
            format,
            functionalObjectives,
          },
        })

        // Log activity
        if (userId) {
          await logActivity({
            projectId,
            userId,
            action: 'generated',
            targetType: 'objective',
            targetName: `Functional Objectives v${newVersion}`,
            details: { departmentCount: departments.length },
          })
        }

        sendEvent({
          type: 'success',
          data: {
            iteration: newIteration,
            message: 'Functional objectives generated successfully',
          },
        })
      } catch (error) {
        console.error('Error generating functional objectives:', error)
        sendEvent({
          type: 'error',
          error: error instanceof Error ? error.message : 'Failed to generate functional objectives',
        })
      } finally {
        controller.close()
      }
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
