import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

type RouteContext = {
  params: Promise<{ projectId: string; component: string }>
}

/**
 * POST /api/guided-session/[projectId]/[component]/archive
 * Archive the current session (mark as archived) so a fresh one can be created
 *
 * Body: {
 *   phase?: string
 * }
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { projectId, component } = await context.params
    const body = await request.json()
    const { phase = 'foundation' } = body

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
      // No session to archive
      return successResponse({ archived: false, message: 'No session to archive' })
    }

    // Archive the session by updating its status to 'archived'
    // This breaks the unique constraint allowing a new session to be created
    // We add a timestamp to the component to make it unique
    const archivedComponent = `${component}_archived_${Date.now()}`

    await prisma.guidedSession.update({
      where: { id: guidedSession.id },
      data: {
        component: archivedComponent,
        status: 'archived',
        updatedAt: new Date(),
      },
    })

    return successResponse({
      archived: true,
      archivedSessionId: guidedSession.id,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
