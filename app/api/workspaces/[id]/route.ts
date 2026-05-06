import { NextRequest, NextResponse } from 'next/server'
import prisma, { withRetry } from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * GET /api/workspaces/[id]
 * Get workspace details
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  // Step 1: Authenticate (separate try-catch to distinguish auth vs DB errors)
  let session
  try {
    session = await auth()
  } catch (authError) {
    console.error('[Workspace GET] Auth error:', authError instanceof Error ? authError.message : authError)
    return NextResponse.json(
      { error: 'Authentication failed. Please try logging in again.', code: 'AUTH_ERROR' },
      { status: 401 }
    )
  }

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id: workspaceId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Get workspace with membership info
    const workspace = await withRetry(() => prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true
              }
            }
          }
        },
        projects: {
          where: { archivedAt: null },
          select: {
            id: true,
            name: true,
            description: true,
            isVisibleToLeads: true,
            ownerId: true,
            createdAt: true,
            updatedAt: true,
            owner: {
              select: { id: true, name: true, email: true }
            }
          }
        },
        createdBy: {
          select: { id: true, name: true, email: true }
        },
        _count: {
          select: {
            members: true,
            projects: { where: { archivedAt: null } }
          }
        }
      }
    }))

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace has been archived' }, { status: 404 })
    }

    // Check access
    const userMembership = workspace.members.find(m => m.userId === userId)

    if (platformRole !== 'SUPER_USER' && !userMembership) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    return NextResponse.json({
      workspace: {
        id: workspace.id,
        name: workspace.name,
        description: workspace.description,
        createdAt: workspace.createdAt,
        createdBy: workspace.createdBy,
        memberCount: workspace._count.members,
        projectCount: workspace._count.projects,
        userRole: userMembership?.role || null,
        isCreator: workspace.createdById === userId,
        maxProjectsPerUser: workspace.maxProjectsPerUser,
        allowedPhases: workspace.allowedPhases,
        members: workspace.members.map(m => ({
          id: m.id,
          userId: m.userId,
          user: m.user,
          role: m.role,
          joinedAt: m.joinedAt
        })),
        projects: workspace.projects.map(p => ({
          id: p.id,
          name: p.name,
          description: p.description,
          isVisibleToLeads: p.isVisibleToLeads,
          ownerId: p.ownerId,
          owner: p.owner,
          createdAt: p.createdAt,
          updatedAt: p.updatedAt
        }))
      }
    })
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'Unknown'
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const isConnectionError = errorMessage.includes('connect') ||
      errorMessage.includes('ECONNREFUSED') ||
      errorMessage.includes('timeout') ||
      errorMessage.includes('pool') ||
      errorName === 'PrismaClientInitializationError'
    const isValidationError = errorName === 'PrismaClientValidationError'
    console.error('[Workspace GET] Error:', errorName, errorMessage,
      error instanceof Error ? error.stack : '')
    return NextResponse.json(
      {
        error: isConnectionError
          ? 'Database connection error. Please try again in a moment.'
          : isValidationError
          ? 'Database schema error. Please contact support.'
          : 'Failed to fetch workspace',
        code: isConnectionError ? 'DB_CONNECTION' : isValidationError ? 'DB_VALIDATION' : 'FETCH_ERROR'
      },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/workspaces/[id]
 * Update workspace details (name, description)
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  let session
  try {
    session = await auth()
  } catch (authError) {
    console.error('[Workspace PATCH] Auth error:', authError instanceof Error ? authError.message : authError)
    return NextResponse.json(
      { error: 'Authentication failed. Please try logging in again.', code: 'AUTH_ERROR' },
      { status: 401 }
    )
  }

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id: workspaceId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)
    const body = await request.json()
    const { name, description, maxProjectsPerUser, allowedPhases } = body

    // Check workspace exists
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          where: { userId }
        }
      }
    })

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace has been archived' }, { status: 404 })
    }

    // Check permission - must be WORKSPACE_ADMIN or SUPER_USER
    const userMembership = workspace.members[0]
    if (platformRole !== 'SUPER_USER' && userMembership?.role !== 'WORKSPACE_ADMIN') {
      return NextResponse.json(
        { error: 'Only workspace admins can update workspace settings' },
        { status: 403 }
      )
    }

    // Validate allowedPhases if provided
    const validPhases = ['foundation', 'analysis', 'strategy', 'plans']
    if (allowedPhases !== undefined) {
      if (!Array.isArray(allowedPhases) || !allowedPhases.every((p: string) => validPhases.includes(p))) {
        return NextResponse.json(
          { error: 'Invalid phases. Allowed values: foundation, analysis, strategy, plans' },
          { status: 400 }
        )
      }
    }

    // Validate maxProjectsPerUser if provided
    if (maxProjectsPerUser !== undefined) {
      if (typeof maxProjectsPerUser !== 'number' || maxProjectsPerUser < 0 || !Number.isInteger(maxProjectsPerUser)) {
        return NextResponse.json(
          { error: 'maxProjectsPerUser must be a non-negative integer' },
          { status: 400 }
        )
      }
    }

    // Update workspace
    const updatedWorkspace = await prisma.workspace.update({
      where: { id: workspaceId },
      data: {
        name: name?.trim() || workspace.name,
        description: description !== undefined ? description?.trim() || null : workspace.description,
        ...(maxProjectsPerUser !== undefined && { maxProjectsPerUser }),
        ...(allowedPhases !== undefined && { allowedPhases }),
      }
    })

    return NextResponse.json({
      workspace: {
        id: updatedWorkspace.id,
        name: updatedWorkspace.name,
        description: updatedWorkspace.description,
        maxProjectsPerUser: updatedWorkspace.maxProjectsPerUser,
        allowedPhases: updatedWorkspace.allowedPhases,
      }
    })
  } catch (error) {
    console.error('[Workspace PATCH] Error:', error instanceof Error ? `${error.name}: ${error.message}` : error,
      error instanceof Error ? error.stack : '')
    return NextResponse.json(
      { error: 'Failed to update workspace' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/workspaces/[id]
 * Archive workspace (soft delete)
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  let session
  try {
    session = await auth()
  } catch (authError) {
    console.error('[Workspace DELETE] Auth error:', authError instanceof Error ? authError.message : authError)
    return NextResponse.json(
      { error: 'Authentication failed. Please try logging in again.', code: 'AUTH_ERROR' },
      { status: 401 }
    )
  }

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { id: workspaceId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Check workspace exists
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          where: { userId }
        },
        _count: {
          select: { projects: { where: { archivedAt: null } } }
        }
      }
    })

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace is already archived' }, { status: 400 })
    }

    // Check permission - must be WORKSPACE_ADMIN or SUPER_USER
    const userMembership = workspace.members[0]
    if (platformRole !== 'SUPER_USER' && userMembership?.role !== 'WORKSPACE_ADMIN') {
      return NextResponse.json(
        { error: 'Only workspace admins can archive workspaces' },
        { status: 403 }
      )
    }

    // Archive workspace and all its projects in a transaction
    await prisma.$transaction(async (tx) => {
      // Archive the workspace
      await tx.workspace.update({
        where: { id: workspaceId },
        data: { archivedAt: new Date() }
      })

      // Archive all projects in the workspace
      await tx.project.updateMany({
        where: { workspaceId, archivedAt: null },
        data: { archivedAt: new Date() }
      })

      // Clear default workspace for users who had this as default
      await tx.user.updateMany({
        where: { defaultWorkspaceId: workspaceId },
        data: { defaultWorkspaceId: null }
      })
    })

    return NextResponse.json({ success: true, message: 'Workspace archived successfully' })
  } catch (error) {
    console.error('[Workspace DELETE] Error:', error)
    return NextResponse.json(
      { error: 'Failed to archive workspace' },
      { status: 500 }
    )
  }
}
