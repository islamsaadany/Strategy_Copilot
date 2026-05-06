import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

/**
 * GET /api/comments?projectId=xxx&phase=foundation&component=whoWeAre
 * Get comments for a specific project/phase/component
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')
    const phase = searchParams.get('phase')
    const component = searchParams.get('component')

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    const comments = await prisma.comment.findMany({
      where: {
        projectId,
        ...(phase && { phase }),
        ...(component && { component }),
      },
      orderBy: { createdAt: 'desc' },
    })

    return successResponse(comments)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/comments
 * Create a new comment
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, phase, component, commentText } = body

    if (!projectId || !phase || !commentText) {
      return errorResponse('Project ID, phase, and comment text are required')
    }

    const comment = await prisma.comment.create({
      data: {
        projectId,
        phase,
        component: component || null,
        commentText: commentText.trim(),
      },
    })

    return successResponse(comment, 201)
  } catch (error) {
    return handleApiError(error)
  }
}
