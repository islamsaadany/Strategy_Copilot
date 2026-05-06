import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

type RouteContext = {
  params: Promise<{ id: string }>
}

/**
 * Check if user can access a project
 * Returns: { canAccess: boolean, canEdit: boolean, canDelete: boolean }
 */
async function checkProjectAccess(userId: string, projectId: string, platformRole: string | undefined) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      workspace: {
        include: {
          members: {
            where: { userId }
          }
        }
      },
      members: {
        where: { userId }
      }
    }
  })

  if (!project) {
    return { project: null, canAccess: false, canEdit: false, canDelete: false }
  }

  const isSuperUser = platformRole === 'SUPER_USER'
  const isOwner = project.ownerId === userId
  const isProjectMember = project.members.length > 0

  // Check workspace-based access
  const workspaceMembership = project.workspace?.members[0]
  const isWorkspaceAdmin = workspaceMembership?.role === 'WORKSPACE_ADMIN'
  const isWorkspaceMember = !!workspaceMembership

  // Visibility check for PROJECT_LEADs
  const canViewAsLead = project.isVisibleToLeads && workspaceMembership?.role === 'PROJECT_LEAD'

  // Access rules
  const canAccess = isSuperUser || isOwner || isProjectMember || isWorkspaceAdmin || canViewAsLead
  const canEdit = isSuperUser || isOwner || isProjectMember || isWorkspaceAdmin
  const canDelete = isSuperUser || isOwner || isWorkspaceAdmin

  return { project, canAccess, canEdit, canDelete }
}

/**
 * GET /api/projects/[id]
 * Get project by ID with all related data
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { id } = await context.params
    const { canAccess, project } = await checkProjectAccess(
      session.user.id,
      id,
      getEffectivePlatformRole(session.user)
    )

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    if (!canAccess) {
      return errorResponse('Access denied', 403)
    }

    // Fetch full project data
    const projectData = await prisma.project.findUnique({
      where: { id },
      include: {
        foundationActive: true,
        workspace: {
          select: {
            id: true,
            name: true,
            allowedPhases: true,
            maxProjectsPerUser: true,
          }
        },
        owner: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        _count: {
          select: {
            foundationIterations: true,
            uploadedFiles: true,
            swotIterations: true,
            corporateStrategyIterations: true,
            competitiveStrategyIterations: true,
            directionalStrategyIterations: true,
            coreCapabilitiesIterations: true,
          },
        },
      },
    })

    return successResponse(projectData)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PATCH /api/projects/[id]
 * Update project
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { id } = await context.params
    const { canEdit, project } = await checkProjectAccess(
      session.user.id,
      id,
      getEffectivePlatformRole(session.user)
    )

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    if (!canEdit) {
      return errorResponse('You do not have permission to edit this project', 403)
    }

    const body = await request.json()
    const { name, description, status, onboardingCompleted, targetYear } = body

    const updateData: Record<string, string | boolean | null> = {}
    if (name) updateData.name = name.trim()
    if (description !== undefined) updateData.description = description?.trim() || null
    if (status && ['active', 'archived', 'completed'].includes(status)) {
      updateData.status = status
    }
    if (typeof onboardingCompleted === 'boolean') {
      updateData.onboardingCompleted = onboardingCompleted
    }
    if (targetYear !== undefined) {
      updateData.targetYear = targetYear?.trim() || null
    }

    const updatedProject = await prisma.project.update({
      where: { id },
      data: updateData,
    })

    return successResponse(updatedProject)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/projects/[id]
 * Delete project and all related data (cascades)
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { id } = await context.params
    const { canDelete, project } = await checkProjectAccess(
      session.user.id,
      id,
      getEffectivePlatformRole(session.user)
    )

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    if (!canDelete) {
      return errorResponse('You do not have permission to delete this project', 403)
    }

    await prisma.project.delete({
      where: { id },
    })

    return successResponse({ message: 'Project deleted successfully' })
  } catch (error) {
    return handleApiError(error)
  }
}
