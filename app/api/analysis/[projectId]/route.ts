import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

/**
 * GET /api/analysis/[projectId]
 * Fetch all analysis iterations for a project (Micro and Macro)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { projectId } = await params

    // Fetch all iterations in parallel
    // Note: Types will be available after running `prisma generate`
    const [microIterations, macroIterations] = await Promise.all([
      (prisma as any).microAnalysisIteration.findMany({
        where: { projectId },
        orderBy: { version: 'asc' },
      }),
      (prisma as any).macroAnalysisIteration.findMany({
        where: { projectId },
        orderBy: { version: 'asc' },
      }),
    ])

    return successResponse({
      microIterations,
      macroIterations,
      counts: {
        micro: microIterations.length,
        macro: macroIterations.length,
      },
    })
  } catch (error) {
    return handleApiError(error)
  }
}
