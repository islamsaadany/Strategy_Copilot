import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

type RouteContext = {
  params: Promise<{ projectId: string }>
}

/**
 * GET /api/foundation/drafts/[projectId]
 * Get all draft versions for a project
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params

    // Get all draft versions
    const draftVersions = await prisma.foundationDraftVersion.findMany({
      where: { projectId },
      orderBy: { version: 'asc' },
    })

    // Get active record to know current draft version
    const active = await prisma.foundationActive.findUnique({
      where: { projectId },
    })

    return successResponse({
      draftVersions,
      currentDraftVersion: active?.currentDraftVersion || 1,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
