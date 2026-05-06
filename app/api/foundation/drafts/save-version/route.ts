import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

/**
 * POST /api/foundation/drafts/save-version
 * Create a new draft version checkpoint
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

    // Get the latest draft version number
    const latestDraft = await prisma.foundationDraftVersion.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestDraft?.version ?? 0) + 1

    // Create new draft version
    const newDraftVersion = await prisma.foundationDraftVersion.create({
      data: {
        projectId,
        version: nextVersion,
        whoWeAre: whoWeAre || null,
        purpose: purpose || null,
        winningAspiration: winningAspiration || null,
        northStar: northStar || null,
        coreValues: coreValues || null,
      },
    })

    // Update the current draft version in active record
    await prisma.foundationActive.upsert({
      where: { projectId },
      create: {
        projectId,
        whoWeAreVersion: 0,
        purposeVersion: 0,
        winningAspirationVersion: 0,
        northStarVersion: 0,
        coreValuesVersion: 0,
        currentDraftVersion: nextVersion,
      },
      update: {
        currentDraftVersion: nextVersion,
      },
    })

    // Issue #17: Use upsert for working draft (version 0 in FoundationIteration)
    await prisma.foundationIteration.upsert({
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

    return successResponse({
      draftVersion: newDraftVersion,
      message: `Created draft version ${nextVersion}`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
