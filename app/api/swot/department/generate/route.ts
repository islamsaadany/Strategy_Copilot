import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generateWithGemini, parseAIJsonResponse, GeminiRateLimitError, GeminiServiceOverloadedError } from '@/lib/ai/gemini'
import { buildDepartmentSwotPrompt, FoundationData, Department } from '@/lib/ai/prompts/swot'
import { getCachedResponse, setCachedResponse } from '@/lib/ai/cache'

const CACHE_ENDPOINT = 'swot-department-generate'

/**
 * POST /api/swot/department/generate
 * Generate Department-Level SWOT analysis (Strengths and Weaknesses per department)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, model, skipCache } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get project settings for departments
    const projectSettings = await prisma.projectSettings.findUnique({
      where: { projectId },
    })

    // Extract departments
    const departments: Department[] = Array.isArray(projectSettings?.departments)
      ? (projectSettings.departments as unknown as Department[])
      : []

    if (departments.length === 0) {
      return errorResponse('No departments configured. Please configure departments in Settings first.')
    }

    // Get all uploaded files for the project
    const files = await prisma.uploadedFile.findMany({
      where: { projectId },
      select: {
        id: true,
        fileName: true,
        extractedText: true,
      },
    })

    if (files.length === 0) {
      return errorResponse('No files uploaded for this project. Please upload documents first.')
    }

    // Extract all texts
    const extractedTexts = files
      .filter(f => f.extractedText)
      .map(f => f.extractedText as string)

    if (extractedTexts.length === 0) {
      return errorResponse('No text could be extracted from uploaded files')
    }

    // Get foundation data for context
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

    // Get settings for AI instructions
    const settings = await prisma.settings.findUnique({
      where: { id: 'global' },
    })

    // Build cache input for consistent hashing
    const cacheInput = {
      extractedTexts,
      foundationData,
      generalInstructions: settings?.generalInstructions,
      phaseSettings: settings?.phaseSettings,
      departments,
      type: 'department',
    }

    // Check cache first (unless skipCache is true)
    let deptSwotData
    if (!skipCache) {
      const cachedResponse = await getCachedResponse<any>(CACHE_ENDPOINT, cacheInput, projectId)
      if (cachedResponse) {
        deptSwotData = cachedResponse
      }
    }

    // If no cache hit, call AI
    if (!deptSwotData) {
      // Build prompt for department SWOT
      const prompt = buildDepartmentSwotPrompt(
        extractedTexts,
        departments,
        foundationData,
        settings || undefined
      )

      // Call Gemini AI
      const selectedModel = model || 'gemini-2.5-flash'

      let aiResponse: string
      try {
        aiResponse = await generateWithGemini(prompt, {
          model: selectedModel,
          temperature: 0.7,
          maxOutputTokens: 8192,
          jsonMode: true,
        })
      } catch (aiError) {
        // Handle rate limit errors
        if (aiError instanceof GeminiRateLimitError) {
          console.error('Rate limit error:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            rateLimitInfo: aiError.toJSON(),
          }, { status: 429 })
        }

        // Handle service overloaded errors
        if (aiError instanceof GeminiServiceOverloadedError) {
          console.error('Service overloaded:', aiError.message)
          return NextResponse.json({
            success: false,
            error: aiError.message,
            serviceOverloadedInfo: aiError.toJSON(),
          }, { status: 503 })
        }

        const errorMessage = aiError instanceof Error ? aiError.message : 'AI generation failed'
        console.error('Gemini AI Error:', errorMessage)
        return errorResponse(errorMessage)
      }

      // Parse AI response
      try {
        deptSwotData = parseAIJsonResponse(aiResponse)

        // Validate structure
        if (!deptSwotData || typeof deptSwotData !== 'object') {
          throw new Error('Parsed response is not an object')
        }

        // Ensure departmentSwot is an object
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

        // Log successful parse stats
        const deptCount = Object.keys(deptSwotData.departmentSwot).length
        console.log(`Department SWOT parsed successfully: ${deptCount} departments`)

      } catch (parseError) {
        const errorMsg = parseError instanceof Error ? parseError.message : 'Unknown parse error'
        console.error('JSON Parse Error:', errorMsg)
        return errorResponse(`Failed to parse AI response: ${errorMsg}. Please try again.`)
      }

      // Cache the successful response
      await setCachedResponse(CACHE_ENDPOINT, cacheInput, deptSwotData, projectId)
    }

    // Get next version number for department SWOT
    const latestDeptSwot = await prisma.departmentSwotIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestDeptSwot?.version ?? -1) + 1

    // Create new Department SWOT iteration
    const newDeptSwot = await prisma.departmentSwotIteration.create({
      data: {
        projectId,
        version: nextVersion,
        departmentSwot: deptSwotData.departmentSwot,
      },
    })

    return successResponse({
      departmentSwot: newDeptSwot,
      message: `Generated Department SWOT analysis (version ${nextVersion}) for ${departments.length} department(s)`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
