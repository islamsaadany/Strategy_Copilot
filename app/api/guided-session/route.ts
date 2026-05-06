import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { initializeSessionQuestions, getComponentQuestions } from '@/lib/copilot/questions/foundation'

/**
 * POST /api/guided-session
 * Create or resume a guided session for a component
 *
 * Body: { projectId, phase, component }
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, phase, component } = body

    if (!projectId || !phase || !component) {
      return errorResponse('Missing required fields: projectId, phase, component', 400)
    }

    // Verify project exists and user has access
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

    // Check if user is owner or member
    const isOwner = project.ownerId === session.user.id
    const isMember = project.members.length > 0

    if (!isOwner && !isMember) {
      return errorResponse('Access denied', 403)
    }

    // Check if session already exists (resume case)
    let guidedSession = await prisma.guidedSession.findUnique({
      where: {
        projectId_phase_component: {
          projectId,
          phase,
          component,
        },
      },
    })

    if (guidedSession) {
      // Resume existing session
      return successResponse({
        session: guidedSession,
        isResumed: true,
      })
    }

    // Validate component and get questions
    const componentConfig = getComponentQuestions(component)
    if (!componentConfig) {
      return errorResponse(`Invalid component: ${component}`, 400)
    }

    // Initialize questions with empty answers
    const questions = initializeSessionQuestions(component)
    if (!questions) {
      return errorResponse('Failed to initialize questions', 500)
    }

    // Issue #17: Use try/catch to handle race condition where two concurrent
    // requests both pass the findUnique check and try to create
    try {
      guidedSession = await prisma.guidedSession.create({
        data: {
          projectId,
          phase,
          component,
          questions: questions as unknown as object,
          status: 'in_progress',
          currentQuestion: 0,
        },
      })
    } catch (createError: unknown) {
      // If unique constraint violation, another request created it first - just fetch it
      if (
        createError &&
        typeof createError === 'object' &&
        'code' in createError &&
        (createError as { code: string }).code === 'P2002'
      ) {
        guidedSession = await prisma.guidedSession.findUnique({
          where: {
            projectId_phase_component: { projectId, phase, component },
          },
        })
        if (guidedSession) {
          return successResponse({ session: guidedSession, isResumed: true })
        }
      }
      throw createError
    }

    return successResponse(
      {
        session: guidedSession,
        isResumed: false,
      },
      201
    )
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * GET /api/guided-session
 * List all guided sessions for a project
 *
 * Query: ?projectId=xxx&phase=foundation (optional)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')
    const phase = searchParams.get('phase')

    if (!projectId) {
      return errorResponse('Missing required parameter: projectId', 400)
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

    // Build query - exclude archived sessions
    const where: { projectId: string; phase?: string; status?: { not: string } } = {
      projectId,
      status: { not: 'archived' },
    }
    if (phase) {
      where.phase = phase
    }

    // Get sessions
    const sessions = await prisma.guidedSession.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
    })

    return successResponse({ sessions })
  } catch (error) {
    return handleApiError(error)
  }
}
