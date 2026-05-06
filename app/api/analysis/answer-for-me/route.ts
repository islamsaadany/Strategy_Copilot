import { NextRequest } from 'next/server'
import { generateWithGemini } from '@/lib/ai/gemini'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

const ANSWER_FOR_ME_PROMPT = `You are a business strategy consultant helping a client fill out a strategic analysis questionnaire. Based on their company context, generate a thoughtful draft answer that they can review and edit.

**Company Context:**
- Company Name: {companyName}
- Industry: {industry}
- Who We Are: {whoWeAre}
- Purpose: {purpose}
- Winning Aspiration: {winningAspiration}
- North Star: {northStar}
- Core Values: {coreValues}

**Analysis Framework:** {framework}

**Question to answer:**
"{question}"

**Instructions:**
1. Based on the company context provided, write a realistic draft answer to this question
2. Use specific details from their context where applicable
3. If some information is missing, make reasonable assumptions based on their industry and stated purpose
4. Write in first person as if YOU are the company representative
5. Keep the answer focused and practical (2-4 sentences)
6. Include specific examples or metrics where possible

Write ONLY the answer text, nothing else. No preamble, no explanation - just the draft answer they can edit.`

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
      coreValues: '',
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
        coreValues: iterationMap.get(foundationActive.coreValuesVersion)?.coreValues || '',
      }
    }

    const prompt = ANSWER_FOR_ME_PROMPT
      .replace('{companyName}', project.name || 'the company')
      .replace('{industry}', industry || 'general business')
      .replace('{whoWeAre}', foundationContent.whoWeAre || 'Not defined yet')
      .replace('{purpose}', foundationContent.purpose || 'Not defined yet')
      .replace('{winningAspiration}', foundationContent.winningAspiration || 'Not defined yet')
      .replace('{northStar}', foundationContent.northStar || 'Not defined yet')
      .replace('{coreValues}', foundationContent.coreValues || 'Not defined yet')
      .replace('{framework}', framework)
      .replace('{question}', question)

    const suggestedAnswer = await generateWithGemini(prompt)

    return successResponse({ suggestedAnswer })
  } catch (error) {
    return handleApiError(error)
  }
}
