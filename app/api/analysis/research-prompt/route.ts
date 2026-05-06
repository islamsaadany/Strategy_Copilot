import { NextRequest } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { generatePorterResearchPrompt, generateDestepResearchPrompt } from '@/lib/prompts/deep-research-prompts'

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, framework } = body

    if (!projectId || !framework) {
      return errorResponse('Missing required fields', 400)
    }

    // Fetch project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    // Get project settings for industry
    const settings = await prisma.projectSettings.findUnique({
      where: { projectId },
    })

    // Get foundation content
    const foundationActive = await prisma.foundationActive.findUnique({
      where: { projectId },
    })

    let foundationContent = {
      whoWeAre: '',
      purpose: '',
      winningAspiration: '',
      northStar: '',
    }

    if (foundationActive) {
      const iterations = await prisma.foundationIteration.findMany({
        where: { projectId },
      })

      const iterationMap = new Map(iterations.map(i => [i.version, i]))

      foundationContent = {
        whoWeAre: iterationMap.get(foundationActive.whoWeAreVersion)?.whoWeAre || '',
        purpose: iterationMap.get(foundationActive.purposeVersion)?.purpose || '',
        winningAspiration: iterationMap.get(foundationActive.winningAspirationVersion)?.winningAspiration || '',
        northStar: iterationMap.get(foundationActive.northStarVersion)?.northStar || '',
      }
    }

    // Build context for prompt generation
    const context = {
      companyName: project.name || 'the company',
      industry: settings?.industry || 'Not specified',
      whoWeAre: foundationContent.whoWeAre,
      purpose: foundationContent.purpose,
      winningAspiration: foundationContent.winningAspiration,
      northStar: foundationContent.northStar,
    }

    // Generate the appropriate prompt based on framework
    let promptText: string
    let promptTitle: string

    if (framework === 'Porter') {
      promptText = generatePorterResearchPrompt(context)
      promptTitle = "Porter's Five Forces - Deep Research Prompt"
    } else if (framework === 'DESTEP') {
      promptText = generateDestepResearchPrompt(context)
      promptTitle = 'DESTEP Analysis - Deep Research Prompt'
    } else {
      return errorResponse('Invalid framework. Use "Porter" or "DESTEP"', 400)
    }

    return successResponse({
      promptTitle,
      promptText,
      framework,
      companyName: context.companyName,
      industry: context.industry,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
