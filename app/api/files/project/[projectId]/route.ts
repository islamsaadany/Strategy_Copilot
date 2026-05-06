import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

type RouteContext = {
  params: Promise<{ projectId: string }>
}

/**
 * GET /api/files/[projectId]
 * List all files for a project
 */
export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { projectId } = await context.params

    const files = await prisma.uploadedFile.findMany({
      where: { projectId },
      orderBy: { uploadDate: 'desc' },
      select: {
        id: true,
        fileName: true,
        fileType: true,
        fileSize: true,
        blobUrl: true,
        uploadDate: true,
        // Don't return extractedText by default (can be large)
      },
    })

    // Convert BigInt to string for JSON serialization
    const filesWithStringSize = files.map(file => ({
      ...file,
      fileSize: file.fileSize?.toString() || null,
    }))

    return successResponse(filesWithStringSize)
  } catch (error) {
    return handleApiError(error)
  }
}
