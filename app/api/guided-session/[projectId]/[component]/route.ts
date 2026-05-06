import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { getComponentQuestions, SessionQuestion } from '@/lib/copilot/questions/foundation'

type RouteContext = {
  params: Promise<{ projectId: string; component: string }>
}

/**
 * GET /api/guided-session/[projectId]/[component]
 * Get a specific guided session
 */
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { projectId, component } = await context.params

    // Get phase from query (default to foundation)
    const { searchParams } = new URL(request.url)
    const phase = searchParams.get('phase') || 'foundation'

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

    // Get session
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
      // Return empty session info with component config
      const componentConfig = getComponentQuestions(component)
      return successResponse({
        session: null,
        componentConfig: componentConfig
          ? {
              component: componentConfig.component,
              componentLabel: componentConfig.componentLabel,
              description: componentConfig.description,
              totalQuestions: componentConfig.questions.length,
            }
          : null,
      })
    }

    const questions = guidedSession.questions as unknown as SessionQuestion[]
    return successResponse({
      session: guidedSession,
      componentConfig: {
        component,
        componentLabel: getComponentQuestions(component)?.componentLabel || component,
        description: getComponentQuestions(component)?.description || '',
        totalQuestions: questions.length,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PATCH /api/guided-session/[projectId]/[component]
 * Update a guided session (save answer, update progress, or update status)
 *
 * Body: {
 *   phase?: string,
 *   questionId?: string,  // Required if updating an answer
 *   answer?: string,
 *   currentQuestion?: number,
 *   status?: 'in_progress' | 'completed'  // Optional status update
 * }
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { projectId, component } = await context.params
    const body = await request.json()
    const { phase = 'foundation', questionId, answer, currentQuestion, status } = body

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
      return errorResponse('Session not found. Create a session first.', 404)
    }

    // If just updating status (no questionId)
    if (status && !questionId) {
      const updatedSession = await prisma.guidedSession.update({
        where: { id: guidedSession.id },
        data: {
          status,
          updatedAt: new Date(),
        },
      })

      return successResponse({
        session: updatedSession,
      })
    }

    // If updating an answer, questionId is required
    if (!questionId) {
      return errorResponse('Missing required field: questionId', 400)
    }

    // Update the question answer
    const questions = guidedSession.questions as unknown as SessionQuestion[]
    const questionIndex = questions.findIndex((q) => q.id === questionId)

    if (questionIndex === -1) {
      return errorResponse(`Question not found: ${questionId}`, 404)
    }

    // Update the answer
    questions[questionIndex] = {
      ...questions[questionIndex],
      answer: answer || null,
      answeredAt: answer ? new Date() : null,
    }

    // Calculate answered count
    const answeredCount = questions.filter((q) => q.answer && q.answer.trim() !== '').length

    // Update session
    const updatedSession = await prisma.guidedSession.update({
      where: { id: guidedSession.id },
      data: {
        questions: questions as unknown as object,
        currentQuestion: currentQuestion ?? guidedSession.currentQuestion,
        status: status || guidedSession.status,
        updatedAt: new Date(),
      },
    })

    return successResponse({
      session: updatedSession,
      answeredCount,
      totalQuestions: questions.length,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/guided-session/[projectId]/[component]
 * Delete a guided session (reset to start over)
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { projectId, component } = await context.params
    const { searchParams } = new URL(request.url)
    const phase = searchParams.get('phase') || 'foundation'

    // Verify project access (only owner can delete)
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    if (project.ownerId !== session.user.id) {
      return errorResponse('Only the project owner can delete sessions', 403)
    }

    // Delete session
    await prisma.guidedSession.delete({
      where: {
        projectId_phase_component: {
          projectId,
          phase,
          component,
        },
      },
    })

    return successResponse({ deleted: true })
  } catch (error) {
    return handleApiError(error)
  }
}
