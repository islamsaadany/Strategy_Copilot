import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

type PatchBody = {
  competitiveResult?: object
  pillars?: object
  coherenceResult?: object
  currentStep?: string
  confirmedAt?: string
}

type RouteContext = {
  params: Promise<{ projectId: string }>
}

/**
 * GET /api/strategies/pillars/[projectId]
 * Get all strategic pillars iterations for a project
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    const iterations = await prisma.strategicPillarsIteration.findMany({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    return successResponse({
      iterations,
      latest: iterations[0] || null,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * PATCH /api/strategies/pillars/[projectId]
 * Upsert (create or update) the latest strategic pillars iteration with partial data.
 * Used for silent background saves after each copilot step.
 */
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const { projectId } = await context.params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    const body: PatchBody = await request.json()

    // Build update payload — only include defined fields
    const updateData: Record<string, any> = {}
    if (body.competitiveResult !== undefined) updateData.competitiveResult = body.competitiveResult
    if (body.pillars !== undefined) updateData.pillars = body.pillars
    if (body.coherenceResult !== undefined) updateData.coherenceResult = body.coherenceResult
    if (body.currentStep !== undefined) updateData.currentStep = body.currentStep
    if (body.confirmedAt !== undefined) updateData.confirmedAt = new Date(body.confirmedAt)

    if (Object.keys(updateData).length === 0) {
      return errorResponse('No data provided to save')
    }

    // Find the latest iteration or create one
    const latest = await prisma.strategicPillarsIteration.findFirst({
      where: { projectId },
      orderBy: { version: 'desc' },
    })

    if (latest) {
      // Update existing latest iteration
      const updated = await prisma.strategicPillarsIteration.update({
        where: { id: latest.id },
        data: updateData,
      })
      return successResponse(updated)
    } else {
      // Create first iteration
      const created = await prisma.strategicPillarsIteration.create({
        data: {
          projectId,
          version: 1,
          ...updateData,
        },
      })
      return successResponse(created)
    }
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/strategies/pillars/[projectId]
 * Delete all strategic pillars iterations for a project
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Authentication required', 401)
    }

    const { projectId } = await context.params

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    const result = await prisma.strategicPillarsIteration.deleteMany({
      where: { projectId },
    })

    return successResponse({
      deleted: result.count,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
