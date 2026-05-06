import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

/**
 * GET /api/plans/tactical/[projectId]
 * Fetch all tactical plan iterations for a project
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params

    const iterations = await prisma.tacticalPlansIteration.findMany({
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
 * POST /api/plans/tactical/[projectId]
 * Save/update tactical plans for a specific version
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params
    const body = await request.json()
    const { version, plans } = body

    if (version === undefined) {
      return errorResponse('Version is required')
    }

    // Find existing iteration
    const existingIteration = await prisma.tacticalPlansIteration.findFirst({
      where: { projectId, version },
    })

    if (!existingIteration) {
      return errorResponse('Iteration not found')
    }

    // Update the iteration
    const updatedIteration = await prisma.tacticalPlansIteration.update({
      where: { id: existingIteration.id },
      data: { plans },
    })

    return successResponse({
      iteration: updatedIteration,
      message: 'Tactical plans saved successfully',
    })
  } catch (error) {
    return handleApiError(error)
  }
}
