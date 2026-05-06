import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/objectives/[projectId]
 * Get all corporate objectives iterations for a project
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

    // Get all Corporate Objectives iterations
    const objectivesIterations = await prisma.corporateObjectivesIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    return successResponse({
      iterations: objectivesIterations,
      count: objectivesIterations.length,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
