import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

/**
 * DELETE /api/foundation/drafts/delete-version
 * Delete a specific draft version by ID
 *
 * Body: { projectId, versionId }
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, versionId } = body

    if (!projectId || !versionId) {
      return errorResponse('Missing required fields: projectId, versionId', 400)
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

    // Get the version to delete
    const versionToDelete = await prisma.foundationDraftVersion.findUnique({
      where: { id: versionId },
    })

    if (!versionToDelete || versionToDelete.projectId !== projectId) {
      return errorResponse('Version not found', 404)
    }

    // Count remaining versions - don't allow deleting the last one
    const versionCount = await prisma.foundationDraftVersion.count({
      where: { projectId },
    })

    if (versionCount <= 1) {
      return errorResponse('Cannot delete the last remaining version', 400)
    }

    // Delete the version
    await prisma.foundationDraftVersion.delete({
      where: { id: versionId },
    })

    // If the deleted version was the current draft version, update to the latest remaining
    const active = await prisma.foundationActive.findUnique({
      where: { projectId },
    })

    if (active && active.currentDraftVersion === versionToDelete.version) {
      const latestRemaining = await prisma.foundationDraftVersion.findFirst({
        where: { projectId },
        orderBy: { version: 'desc' },
      })
      if (latestRemaining) {
        await prisma.foundationActive.update({
          where: { projectId },
          data: { currentDraftVersion: latestRemaining.version },
        })
      }
    }

    return successResponse({
      deleted: true,
      deletedVersionId: versionId,
      deletedVersion: versionToDelete.version,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
