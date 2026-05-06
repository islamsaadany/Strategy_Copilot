import { NextRequest } from 'next/server'
import prisma from '@/lib/db/client'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'
import { auth } from '@/lib/auth/auth'

const MAX_VERSIONS_PER_COMPONENT = 10
const VALID_COMPONENTS = ['who-we-are', 'purpose', 'winning-aspiration', 'north-star', 'core-values']

/**
 * GET /api/foundation/component-versions?projectId=xxx&component=who-we-are
 * Get all versions for a specific component
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')
    const component = searchParams.get('component')

    if (!projectId) {
      return errorResponse('Project ID is required', 400)
    }

    // If component is specified, get versions for that component only
    const where: { projectId: string; component?: string } = { projectId }
    if (component) {
      if (!VALID_COMPONENTS.includes(component)) {
        return errorResponse(`Invalid component: ${component}`, 400)
      }
      where.component = component
    }

    const versions = await prisma.foundationComponentVersion.findMany({
      where,
      orderBy: [{ component: 'asc' }, { version: 'asc' }],
    })

    return successResponse({ versions })
  } catch (error) {
    return handleApiError(error)
  }
}

/**
 * POST /api/foundation/component-versions
 * Create a new version for a specific component
 *
 * Body: { projectId, component, content, source? }
 *
 * Enforces max 10 versions per component.
 * When limit is reached, returns { limitReached: true } for client to confirm deletion.
 * Pass { force: true } to delete oldest and create new.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return errorResponse('Unauthorized', 401)
    }

    const body = await request.json()
    const { projectId, component, content, source, force } = body

    if (!projectId || !component || !content) {
      return errorResponse('Missing required fields: projectId, component, content', 400)
    }

    if (!VALID_COMPONENTS.includes(component)) {
      return errorResponse(`Invalid component: ${component}`, 400)
    }

    // Verify project access
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          where: { userId: session.user.id },
        },
      },
    })

    if (!project) {
      return errorResponse('Project not found', 404)
    }

    const isOwner = project.ownerId === session.user.id
    const isMember = project.members.length > 0
    if (!isOwner && !isMember) {
      return errorResponse('Access denied', 403)
    }

    // Get existing versions for this component
    const existingVersions = await prisma.foundationComponentVersion.findMany({
      where: { projectId, component },
      orderBy: { version: 'asc' },
    })

    const versionCount = existingVersions.length

    // Check version limit
    if (versionCount >= MAX_VERSIONS_PER_COMPONENT) {
      if (!force) {
        // Return limit reached signal for client to show confirmation
        return successResponse({
          limitReached: true,
          currentCount: versionCount,
          maxVersions: MAX_VERSIONS_PER_COMPONENT,
          oldestVersion: existingVersions[0],
          message: `You've reached the ${MAX_VERSIONS_PER_COMPONENT}-version limit. Creating a new version will delete the oldest (v${existingVersions[0].version}).`,
        })
      }

      // Force mode: delete oldest version
      await prisma.foundationComponentVersion.delete({
        where: { id: existingVersions[0].id },
      })
    }

    // Determine next version number
    const nextVersion = existingVersions.length > 0
      ? existingVersions[existingVersions.length - 1].version + 1
      : 1

    // Create new version
    const newVersion = await prisma.foundationComponentVersion.create({
      data: {
        projectId,
        component,
        version: nextVersion,
        content,
        source: source || null,
      },
    })

    return successResponse({
      version: newVersion,
      message: `Created version ${nextVersion} for ${component}`,
    })
  } catch (error) {
    return handleApiError(error)
  }
}
