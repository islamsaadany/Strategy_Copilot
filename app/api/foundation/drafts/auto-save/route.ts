import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

/**
 * POST /api/foundation/drafts/auto-save
 * Auto-save current draft (updates version 0 without creating new checkpoint)
 */
export async function POST(request: NextRequest) {
  try {
    // Issue #16: Add auth check
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, whoWeAre, purpose, winningAspiration, northStar, coreValues } = body

    if (!projectId) {
      return errorResponse('Project ID is required', 400)
    }

    // Issue #17: Use upsert to avoid race condition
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

    // Ensure active record exists
    await prisma.foundationActive.upsert({
      where: { projectId },
      create: {
        projectId,
        whoWeAreVersion: 0,
        purposeVersion: 0,
        winningAspirationVersion: 0,
        northStarVersion: 0,
        coreValuesVersion: 0,
        currentDraftVersion: 1,
      },
      update: {}, // Don't change anything on auto-save
    })

    return successResponse({
      iteration,
      message: 'Auto-saved successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
