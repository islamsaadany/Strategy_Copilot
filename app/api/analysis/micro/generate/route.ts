import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { generateWithGemini, parseAIJsonResponse } from '@/lib/ai/gemini'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { buildMicroAnalysisPrompt } from '@/lib/ai/prompts/instructions/micro'

interface Message {
  role: 'assistant' | 'user'
  content: string
  timestamp: string
}

interface MicroFactor {
  title: string
  description: string
  impactLevel: 'high' | 'medium' | 'low'
  evidence?: string
}

interface MicroAnalysisResult {
  competitiveRivalry: MicroFactor[]
  threatOfNewEntrants: MicroFactor[]
  threatOfSubstitutes: MicroFactor[]
  supplierPower: MicroFactor[]
  buyerPower: MicroFactor[]
  overallAssessment: { opportunities: string[]; threats: string[] } | string
}

/**
 * POST /api/analysis/micro/generate
 * Generate Porter's 5 Forces analysis from conversation
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id

    const body = await request.json()
    const { projectId, conversationHistory } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!conversationHistory || !Array.isArray(conversationHistory)) {
      return errorResponse('Conversation history is required')
    }

    // Build conversation string for prompt
    const conversationText = conversationHistory
      .map((msg: Message) => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
      .join('\n\n')

    // Use centralized AI instructions
    const prompt = buildMicroAnalysisPrompt(conversationText)

    // Generate analysis with AI
    const aiResponse = await generateWithGemini(prompt, {
      model: 'gemini-2.5-flash',
      temperature: 0.7,
      maxOutputTokens: 4096,
      jsonMode: true,
    })

    // Parse the response
    const analysisResult = parseAIJsonResponse(aiResponse) as MicroAnalysisResult

    // Get latest version
    // Note: Types will be available after running `prisma generate`
    const latestIteration = await (prisma as any).microAnalysisIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const newVersion = (latestIteration?.version ?? -1) + 1

    // Save to database
    const newIteration = await (prisma as any).microAnalysisIteration.create({
      data: {
        projectId,
        version: newVersion,
        competitiveRivalry: analysisResult.competitiveRivalry,
        threatOfNewEntrants: analysisResult.threatOfNewEntrants,
        threatOfSubstitutes: analysisResult.threatOfSubstitutes,
        supplierPower: analysisResult.supplierPower,
        buyerPower: analysisResult.buyerPower,
        conversationHistory: conversationHistory,
        overallAssessment: typeof analysisResult.overallAssessment === 'object'
          ? JSON.stringify(analysisResult.overallAssessment)
          : analysisResult.overallAssessment,
      },
    })

    // Log activity
    if (userId) {
      await logActivity({
        projectId,
        userId,
        action: 'generated',
        targetType: 'analysis',
        targetName: `Porter's 5 Forces Analysis v${newVersion}`,
      })
    }

    return successResponse({
      iteration: newIteration,
      message: `Generated Porter's 5 Forces Analysis (version ${newVersion})`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
