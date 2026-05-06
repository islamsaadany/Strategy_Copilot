import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { uploadToBlob } from '@/lib/storage/blob'
import { extractTextFromFile, isValidFileType, isValidFileSize } from '@/lib/files/extractors'
import { auth } from '@/lib/auth/auth'
import { logActivity } from '@/lib/activity/logActivity'

/**
 * POST /api/files/upload
 * Upload file to Vercel Blob and extract text
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const projectId = formData.get('projectId') as string

    // Validation
    if (!file) {
      return errorResponse('No file provided')
    }

    if (!projectId) {
      return errorResponse('Project ID is required')
    }

    if (!isValidFileType(file.type)) {
      return errorResponse(
        'Invalid file type. Supported: PDF, Excel (.xlsx, .xls), Word (.docx, .doc)'
      )
    }

    if (!isValidFileSize(file.size)) {
      return errorResponse('File size exceeds 50MB limit')
    }

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    // Upload to Vercel Blob
    let blobUrl: string
    try {
      blobUrl = await uploadToBlob(file, projectId)
    } catch (uploadError) {
      console.error('Blob upload error:', uploadError)
      return errorResponse(`File storage error: ${uploadError instanceof Error ? uploadError.message : 'Unknown error'}`)
    }

    // Extract text from file
    let extractedText: string | null = null
    try {
      extractedText = await extractTextFromFile(file)
    } catch (error) {
      console.error('Text extraction error:', error)
      // Continue anyway - file is uploaded, just no text extracted
      extractedText = `[Text extraction failed for ${file.name}]`
    }

    // Save file metadata to database
    const uploadedFile = await prisma.uploadedFile.create({
      data: {
        projectId,
        fileName: file.name,
        fileType: file.type,
        fileSize: BigInt(file.size),
        blobUrl,
        extractedText,
      },
    })

    // Log activity
    const session = await auth()
    if (session?.user?.id) {
      await logActivity({
        projectId,
        userId: session.user.id,
        action: 'uploaded',
        targetType: 'file',
        targetId: uploadedFile.id,
        targetName: file.name,
        details: { fileType: file.type, fileSize: file.size },
      })
    }

    // Convert BigInt to string for JSON serialization
    const response = {
      ...uploadedFile,
      fileSize: uploadedFile.fileSize?.toString() || null,
    }

    return successResponse(response, 201)
  } catch (error) {
    return handleApiError(error)
  }
}
