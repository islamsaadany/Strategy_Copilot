import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/plans/[projectId]
 * Get all tactical plans iterations for a project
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

    // Get all Tactical Plans iterations
    const plansIterations = await prisma.tacticalPlansIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    return successResponse({
      iterations: plansIterations,
      count: plansIterations.length,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
