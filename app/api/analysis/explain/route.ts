import { NextRequest } from 'next/server'
import { generateWithGemini } from '@/lib/ai/gemini'
import { auth } from '@/lib/auth/auth'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

const EXPLAIN_PROMPT = `You are a helpful business strategy consultant. A user is filling out a strategic analysis questionnaire and doesn't understand a question even after seeing the initial explanation.

The question is about: {framework} analysis
Industry: {industry}

Original question:
"{question}"

Please provide an alternative explanation that:
1. Uses simpler language and different wording
2. Gives a concrete example specific to their industry
3. Suggests what kind of information they should share
4. Is encouraging and supportive

Keep your response concise (2-3 short paragraphs max). Don't use bullet points or formal structure - write conversationally.`

export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { question, industry, framework } = body

    if (!question || !framework) {
      return errorResponse('Missing required fields', 400)
    }

    const prompt = EXPLAIN_PROMPT
      .replace('{question}', question)
      .replace('{industry}', industry || 'general business')
      .replace('{framework}', framework)

    const explanation = await generateWithGemini(prompt)

    return successResponse({ explanation })
  } catch (error) {
    return handleApiError(error)
  }
}
