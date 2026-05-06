import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

type ComponentField = 'whoWeAre' | 'purpose' | 'winningAspiration' | 'northStar' | 'coreValues'

const COMPONENT_VERSION_MAP: Record<ComponentField, string> = {
  whoWeAre: 'whoWeAreVersion',
  purpose: 'purposeVersion',
  winningAspiration: 'winningAspirationVersion',
  northStar: 'northStarVersion',
  coreValues: 'coreValuesVersion',
}

/**
 * POST /api/foundation/apply
 * Apply a specific component from a specific iteration to active selection
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, component, version } = body

    if (!projectId || !component || version === undefined) {
      return errorResponse('projectId, component, and version are required')
    }

    // Validate component
    if (!COMPONENT_VERSION_MAP[component as ComponentField]) {
      return errorResponse('Invalid component name')
    }

    // Validate version number
    if (typeof version !== 'number' || version < 0) {
      return errorResponse('Invalid version number')
    }

    // Check if iteration with this version exists
    const iteration = await prisma.foundationIteration.findUnique({
      where: {
        projectId_version: {
          projectId,
          version,
        },
      },
    })

    if (!iteration) {
      return errorResponse(`Iteration ${version} not found`)
    }

    // Update active record
    const versionField = COMPONENT_VERSION_MAP[component as ComponentField]
    const updateData = { [versionField]: version }

    const active = await prisma.foundationActive.upsert({
      where: { projectId },
      create: {
        projectId,
        ...updateData,
      },
      update: updateData,
    })

    return successResponse({
      active,
      message: `Applied ${component} from iteration ${version}`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
