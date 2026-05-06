import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/objectives/corporate/[projectId]
 * Fetch all corporate objectives iterations for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    const iterations = await prisma.corporateObjectivesIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    const latestIteration = iterations[0] || null

    return successResponse({
      iterations,
      latestIteration,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/objectives/corporate/[projectId]
 * Save/update corporate objectives for a specific version
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params
    const body = await request.json()
    const { version, objectives } = body

    if (version === undefined) {
      return errorResponse('Version is required')
    }

    // Find existing iteration
    const existingIteration = await prisma.corporateObjectivesIteration.findFirst({
      where: { projectId, version },
    })

    if (!existingIteration) {
      return errorResponse('Iteration not found')
    }

    // Update the iteration
    const updatedIteration = await prisma.corporateObjectivesIteration.update({
      where: { id: existingIteration.id },
      data: { objectives },
    })

    return successResponse({
      iteration: updatedIteration,
      message: 'Corporate objectives saved successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
