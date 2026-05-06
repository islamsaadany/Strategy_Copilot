import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/strategies/capabilities/[projectId]
 * Get all core capabilities iterations for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    // Get all capabilities iterations
    const iterations = await prisma.coreCapabilitiesIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    // Get the latest iteration
    const latestIteration = iterations[0] || null

    return successResponse({
      iterations,
      latestIteration,
      message: latestIteration
        ? `Found ${iterations.length} capability iteration(s)`
        : 'No capabilities generated yet',
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/strategies/capabilities/[projectId]
 * Save/update capabilities (for user edits)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params
    const body = await request.json()
    const { capabilities, version } = body

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (version === undefined) {
      return errorResponse('Version is required')
    }

    // Update existing iteration
    const updated = await prisma.coreCapabilitiesIteration.update({
      where: {
        projectId_version: {
          projectId,
          version,
        },
      },
      data: {
        capabilities,
      },
    })

    return successResponse({
      iteration: updated,
      message: 'Capabilities saved successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
