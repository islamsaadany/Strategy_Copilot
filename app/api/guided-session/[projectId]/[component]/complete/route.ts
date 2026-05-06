import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { SessionQuestion } from '@/lib/copilot/questions/foundation'

type RouteContext = {
  params: Promise<{ projectId: string; component: string }>
}

/**
 * POST /api/guided-session/[projectId]/[component]/complete
 * Mark a guided session as complete
 *
 * Body: { phase?: string }
 *
 * Validation: All questions must have answers (no skipped questions)
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { projectId, component } = await context.params
    const body = await request.json().catch(() => ({}))
    const phase = body.phase || 'foundation'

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

    if (guidedSession.status === 'completed') {
      return errorResponse('Session is already completed', 400)
    }

    // Validate all questions are answered
    const questions = guidedSession.questions as unknown as SessionQuestion[]
    const unansweredQuestions = questions.filter(
      (q) => !q.answer || q.answer.trim() === ''
    )

    if (unansweredQuestions.length > 0) {
      return errorResponse(
        `Please answer all questions before completing. ${unansweredQuestions.length} question(s) remaining.`,
        400
      )
    }

    // Mark session as complete
    const updatedSession = await prisma.guidedSession.update({
      where: { id: guidedSession.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
      },
    })

    // Build summary for AI generation
    const summary = buildSessionSummary(questions, component)

    return successResponse({
      session: updatedSession,
      summary,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * Build a summary of the session for display and AI generation
 */
function buildSessionSummary(
  questions: SessionQuestion[],
  component: string
): {
  component: string
  questionAnswers: Array<{ question: string; answer: string; whatItCaptures: string }>
  answeredAt: Date
} {
  return {
    component,
    questionAnswers: questions.map((q) => ({
      question: q.questionText,
      answer: q.answer || '',
      whatItCaptures: q.whatItCaptures,
    })),
    answeredAt: new Date(),
  }
}
