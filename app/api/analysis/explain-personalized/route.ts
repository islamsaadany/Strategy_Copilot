import { NextRequest } from 'next/server'
import { generateWithGemini } from '@/lib/ai/gemini'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

const PERSONALIZED_EXPLAIN_PROMPT = `You are a helpful business strategy consultant. A user is filling out a strategic analysis questionnaire and needs help understanding a question in the context of THEIR specific business.

**Company Context:**
- Company Name: {companyName}
- Industry: {industry}
- Who We Are: {whoWeAre}
- Purpose: {purpose}
- Winning Aspiration: {winningAspiration}
- North Star: {northStar}

**Analysis Framework:** {framework}

**Question they need help with:**
"{question}"

Please provide a personalized explanation that:
1. Relates the question directly to THEIR business context (use their company name, industry specifics)
2. Uses simple, conversational language
3. Gives a concrete example relevant to their specific situation
4. Suggests what kind of information they should think about based on their business

Keep your response concise (2-3 short paragraphs). Write conversationally as if you're talking to them directly. Reference their company context where relevant.`

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, question, industry, framework } = body

    if (!projectId || !question || !framework) {
      return errorResponse('Missing required fields', 400)
    }

    // Fetch project and foundation data
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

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

    const prompt = PERSONALIZED_EXPLAIN_PROMPT
      .replace('{companyName}', project.name || 'the company')
      .replace('{industry}', industry || 'general business')
      .replace('{whoWeAre}', foundationContent.whoWeAre || 'Not defined yet')
      .replace('{purpose}', foundationContent.purpose || 'Not defined yet')
      .replace('{winningAspiration}', foundationContent.winningAspiration || 'Not defined yet')
      .replace('{northStar}', foundationContent.northStar || 'Not defined yet')
      .replace('{framework}', framework)
      .replace('{question}', question)

    const explanation = await generateWithGemini(prompt)

    return successResponse({ explanation })
  } catch (error) {
    return handleApiError(error)
  }
}
