import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { deleteFromBlob } from '@/lib/storage/blob'

type RouteContext = {
  params: Promise<{ id: string }>
}

/**
 * DELETE /api/files/[id]
 * Delete file from both database and Vercel Blob
 */
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params

    // Get file to retrieve blob URL
    const file = await prisma.uploadedFile.findUnique({
      where: { id },
    })

    if (!file) {
      return errorResponse('File not found', 404)
    }

    // Delete from Vercel Blob
    try {
      await deleteFromBlob(file.blobUrl)
    } catch (error) {
      console.error('Blob deletion error:', error)
      // Continue with database deletion even if blob deletion fails
    }

    // Delete from database
    await prisma.uploadedFile.delete({
      where: { id },
    })

    return successResponse({ message: 'File deleted successfully' })
  } catch (error) {
    return handleApiError(error)
  }
}
