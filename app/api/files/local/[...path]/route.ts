import { NextRequest, NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

const LOCAL_UPLOAD_DIR = join(process.cwd(), 'uploads')

// MIME type mapping
const MIME_TYPES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
}

/**
 * GET /api/files/local/[...path]
 * Serve locally stored files during development
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params

    if (!path || path.length < 2) {
      return NextResponse.json({ error: 'Invalid file path' }, { status: 400 })
    }

    const filePath = join(LOCAL_UPLOAD_DIR, ...path)

    // Security check: ensure path is within uploads directory
    if (!filePath.startsWith(LOCAL_UPLOAD_DIR)) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    if (!existsSync(filePath)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 })
    }

    const fileBuffer = await readFile(filePath)

    // Determine MIME type from file extension
    const ext = '.' + path[path.length - 1].split('.').pop()?.toLowerCase()
    const contentType = MIME_TYPES[ext] || 'application/octet-stream'

    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${path[path.length - 1]}"`,
      },
    })
  } catch (error) {
    console.error('Error serving local file:', error)
    return NextResponse.json({ error: 'Failed to serve file' }, { status: 500 })
  }
}
