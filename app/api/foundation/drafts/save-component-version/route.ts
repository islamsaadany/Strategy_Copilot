import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

// Valid component field names
const validComponents = ['whoWeAre', 'purpose', 'winningAspiration', 'northStar', 'coreValues'] as const
type ComponentField = typeof validComponents[number]

/**
 * POST /api/foundation/drafts/save-component-version
 * Save a single component's version (component-based versioning)
 * Used when:
 * - Inline editing a card and saving
 * - Mode switch (only save changed components)
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, component, content } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!component) {
      return errorResponse('Component name is required')
    }

    // Validate component name
    if (!validComponents.includes(component as ComponentField)) {
      return errorResponse(`Invalid component: ${component}. Must be one of: ${validComponents.join(', ')}`)
    }

    const componentField = component as ComponentField

    // Get the latest draft version number
    const latestDraft = await prisma.foundationDraftVersion.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const nextVersion = (latestDraft?.version ?? 0) + 1

    // Create new draft version with only this component filled in
    // Other components stay null (partial save for component-based versioning)
    const newDraftVersion = await prisma.foundationDraftVersion.create({
      data: {
        projectId,
        version: nextVersion,
        [componentField]: content || null,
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

    // Also update the working draft (version 0 in FoundationIteration) for just this component
    const existingIteration = await prisma.foundationIteration.findUnique({
      where: {
        projectId_version: {
          projectId,
          version: 0,
        },
      },
    })

    if (existingIteration) {
      await prisma.foundationIteration.update({
        where: { id: existingIteration.id },
        data: {
          [componentField]: content || null,
        },
      })
    } else {
      await prisma.foundationIteration.create({
        data: {
          projectId,
          version: 0,
          [componentField]: content || null,
        },
      })
    }

    return successResponse({
      draftVersion: newDraftVersion,
      component: componentField,
      message: `Saved ${componentField} as version ${nextVersion}`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
