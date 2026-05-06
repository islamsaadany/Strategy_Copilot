import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'

/**
 * POST /api/foundation/save
 * Save or update iteration 0 (original draft)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, whoWeAre, purpose, winningAspiration, northStar, coreValues } = body

    if (!projectId) {
      return errorResponse('Project ID is required', 400)
    }

    // Issue #16: Verify project access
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

    // Issue #17: Use upsert to avoid race condition on concurrent requests
    const iteration = await prisma.foundationIteration.upsert({
      where: {
        projectId_version: {
          projectId,
          version: 0,
        },
      },
      create: {
        projectId,
        version: 0,
        whoWeAre: whoWeAre || null,
        purpose: purpose || null,
        winningAspiration: winningAspiration || null,
        northStar: northStar || null,
        coreValues: coreValues || null,
      },
      update: {
        whoWeAre: whoWeAre || null,
        purpose: purpose || null,
        winningAspiration: winningAspiration || null,
        northStar: northStar || null,
        coreValues: coreValues || null,
      },
    })

    // Ensure active record exists and points to version 0
    await prisma.foundationActive.upsert({
      where: { projectId },
      create: {
        projectId,
        whoWeAreVersion: 0,
        purposeVersion: 0,
        winningAspirationVersion: 0,
        northStarVersion: 0,
        coreValuesVersion: 0,
      },
      update: {}, // Don't change active versions when saving draft
    })

    // Log activity
    await logActivity({
      projectId,
      userId: session.user.id,
      action: 'updated',
      targetType: 'foundation',
      targetName: 'Strategic Foundation Draft',
    })

    return successResponse(iteration)
  } catch (error) {
    return handleApiError(error)
  }
}
