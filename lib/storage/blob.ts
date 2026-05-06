import { put, del, list } from '@vercel/blob'
import { writeFile, mkdir, unlink, readdir, stat } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

// Check if Vercel Blob is configured (runtime check)
function isBlobConfigured(): boolean {
  const token = process.env.BLOB_READ_WRITE_TOKEN
  console.log(`[Storage] BLOB_READ_WRITE_TOKEN configured: ${!!token}`)
  return !!token
}

// Check if we're in a serverless/read-only environment
function isServerlessEnvironment(): boolean {
  return process.cwd().startsWith('/var/task') || !!process.env.VERCEL
}

// Local storage directory for development
const LOCAL_UPLOAD_DIR = join(process.cwd(), 'uploads')

/**
 * Ensure local upload directory exists
 */
async function ensureLocalDir(projectId: string): Promise<string> {
  const projectDir = join(LOCAL_UPLOAD_DIR, projectId)
  if (!existsSync(projectDir)) {
    await mkdir(projectDir, { recursive: true })
  }
  return projectDir
}

/**
 * Upload file to Vercel Blob Storage (or local storage in development)
 */
export async function uploadToBlob(
  file: File,
  projectId: string
): Promise<string> {
  const timestamp = Date.now()
  const safeFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_')
  const fileName = `${timestamp}-${safeFileName}`

  // Use Vercel Blob if configured, otherwise use local storage
  const useBlob = isBlobConfigured()
  const isServerless = isServerlessEnvironment()
  console.log(`[Storage] Using ${useBlob ? 'Vercel Blob' : 'Local Storage'} for file: ${fileName}`)
  console.log(`[Storage] Serverless environment: ${isServerless}`)

  // If in serverless environment without Blob configured, throw helpful error
  if (!useBlob && isServerless) {
    throw new Error('BLOB_READ_WRITE_TOKEN environment variable is required for file uploads. Please configure Vercel Blob storage.')
  }

  if (useBlob) {
    const blobPath = `${projectId}/${fileName}`
    console.log(`[Storage] Uploading to Vercel Blob: ${blobPath}`)
    const blob = await put(blobPath, file, {
      access: 'public',
      addRandomSuffix: false,
    })
    console.log(`[Storage] Upload successful: ${blob.url}`)
    return blob.url
  } else {
    // Local storage fallback for development
    const projectDir = await ensureLocalDir(projectId)
    const filePath = join(projectDir, fileName)

    // Convert File to Buffer and write
    const buffer = Buffer.from(await file.arrayBuffer())
    await writeFile(filePath, buffer)

    // Return a local URL that can be served
    return `/api/files/local/${projectId}/${fileName}`
  }
}

/**
 * Delete file from Vercel Blob Storage (or local storage)
 */
export async function deleteFromBlob(url: string): Promise<void> {
  if (isBlobConfigured() && url.includes('blob.vercel-storage.com')) {
    await del(url)
  } else if (url.startsWith('/api/files/local/')) {
    // Parse local URL and delete file
    const parts = url.replace('/api/files/local/', '').split('/')
    const projectId = parts[0]
    const fileName = parts.slice(1).join('/')
    const filePath = join(LOCAL_UPLOAD_DIR, projectId, fileName)

    try {
      await unlink(filePath)
    } catch (error) {
      console.error('Failed to delete local file:', error)
    }
  }
}

/**
 * List all files for a project in Vercel Blob (or local storage)
 */
export async function listBlobFiles(projectId: string) {
  if (isBlobConfigured()) {
    const { blobs } = await list({
      prefix: `${projectId}/`,
    })
    return blobs
  } else {
    // List local files
    const projectDir = join(LOCAL_UPLOAD_DIR, projectId)

    if (!existsSync(projectDir)) {
      return []
    }

    const files = await readdir(projectDir)
    const blobs = await Promise.all(
      files.map(async (fileName) => {
        const filePath = join(projectDir, fileName)
        const stats = await stat(filePath)
        return {
          url: `/api/files/local/${projectId}/${fileName}`,
          pathname: `${projectId}/${fileName}`,
          size: stats.size,
          uploadedAt: stats.mtime,
        }
      })
    )

    return blobs
  }
}
