import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * POST /api/foundation/drafts/load
 * Load a specific draft version
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, version } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (version === undefined || version === null) {
      return errorResponse('Version is required')
    }

    // Get the requested draft version
    const draftVersion = await prisma.foundationDraftVersion.findUnique({
      where: {
        projectId_version: {
          projectId,
          version,
        },
      },
    })

    if (!draftVersion) {
      return errorResponse(`Draft version ${version} not found`)
    }

    return successResponse({
      draftVersion,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
