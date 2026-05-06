import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { SessionQuestion } from '@/lib/copilot/questions/foundation'

type RouteContext = {
  params: Promise<{ projectId: string; component: string }>
}

/**
 * POST /api/guided-session/[projectId]/[component]/follow-up
 * Add a follow-up question and answer to a specific question
 *
 * Body: {
 *   phase?: string,
 *   questionId: string,
 *   followUpQuestion: string,
 *   followUpAnswer: string
 * }
 *
 * Note: Maximum 2 follow-ups per question (see COPILOT_FLOW.md Section 6.3)
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { projectId, component } = await context.params
    const body = await request.json()
    const { phase = 'foundation', questionId, followUpQuestion, followUpAnswer } = body

    if (!questionId || !followUpQuestion || !followUpAnswer) {
      return errorResponse(
        'Missing required fields: questionId, followUpQuestion, followUpAnswer',
        400
      )
    }

    // Verify project access
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          where: { userId: session.user.id },
        },
      },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    const isOwner = project.ownerId === session.user.id
    const isMember = project.members.length > 0

    if (!isOwner && !isMember) {
      return errorResponse('Access denied', 403)
    }

    // Get existing session
    const guidedSession = await prisma.guidedSession.findUnique({
      where: {
        projectId_phase_component: {
          projectId,
          phase,
          component,
        },
      },
    })

    if (!guidedSession) {
      return errorResponse('Session not found', 404)
    }

    // Find the question
    const questions = guidedSession.questions as unknown as SessionQuestion[]
    const questionIndex = questions.findIndex((q) => q.id === questionId)

    if (questionIndex === -1) {
      return errorResponse(`Question not found: ${questionId}`, 404)
    }

    const question = questions[questionIndex]

    // Check max follow-ups (2 per question)
    if (question.followUps && question.followUps.length >= 2) {
      return errorResponse('Maximum follow-up limit reached (2 per question)', 400)
    }

    // Add follow-up
    const followUp = {
      question: followUpQuestion,
      answer: followUpAnswer,
      answeredAt: new Date(),
    }

    questions[questionIndex] = {
      ...question,
      followUps: [...(question.followUps || []), followUp],
    }

    // Update session
    const updatedSession = await prisma.guidedSession.update({
      where: { id: guidedSession.id },
      data: {
        questions: questions as unknown as object,
        updatedAt: new Date(),
      },
    })

    return successResponse({
      session: updatedSession,
      followUpCount: questions[questionIndex].followUps?.length || 0,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
