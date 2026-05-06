import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

type RouteContext = {
  params: Promise<{ id: string }>
}

/**
 * PATCH /api/comments/[id]
 * Update a comment (edit text or mark as resolved)
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { id } = await context.params
    const body = await request.json()
    const { commentText, resolved } = body

    const updateData: { commentText?: string; resolved?: boolean } = {}

    if (commentText !== undefined) {
      updateData.commentText = commentText.trim()
    }

    if (resolved !== undefined) {
      updateData.resolved = resolved
    }

    if (Object.keys(updateData).length === 0) {
      return errorResponse('No fields to update')
    }

    const comment = await prisma.comment.update({
      where: { id },
      data: updateData,
    })

    return successResponse(comment)
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * DELETE /api/comments/[id]
 * Delete a comment
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { id } = await context.params

    await prisma.comment.delete({
      where: { id },
    })

    return successResponse({ deleted: true })
  } catch (error) {
    return handleApiError(error)
  }
}
