import { NextRequest, NextResponse } from 'next/server'
import prisma, { withRetry } from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

/**
 * Classifies an error for better diagnostics
 */
function classifyError(error: unknown): { message: string; code: string; details: string } {
  if (!(error instanceof Error)) {
    return { message: 'Unknown error', code: 'UNKNOWN', details: String(error) }
  }

  const msg = error.message
  const name = error.name

  // Prisma-specific errors
  if (name === 'PrismaClientInitializationError') {
    return {
      message: 'Database initialization failed. The database may be unavailable.',
      code: 'DB_INIT',
      details: msg,
    }
  }
  if (name === 'PrismaClientKnownRequestError') {
    return {
      message: 'Database query error.',
      code: 'DB_QUERY',
      details: msg,
    }
  }
  if (name === 'PrismaClientValidationError') {
    return {
      message: 'Database query validation error. This may indicate a schema mismatch.',
      code: 'DB_VALIDATION',
      details: msg,
    }
  }

  // Connection errors
  const isConnectionError = msg.includes('connect') ||
    msg.includes('ECONNREFUSED') ||
    msg.includes('timeout') ||
    msg.includes('pool') ||
    msg.includes('ENOTFOUND') ||
    msg.includes('socket') ||
    msg.includes('network')

  if (isConnectionError) {
    return {
      message: 'Database connection error. Please try again in a moment.',
      code: 'DB_CONNECTION',
      details: msg,
    }
  }

  // Auth errors
  if (msg.includes('secret') || msg.includes('AUTH_SECRET') || msg.includes('NEXTAUTH_SECRET')) {
    return {
      message: 'Authentication configuration error.',
      code: 'AUTH_CONFIG',
      details: msg,
    }
  }

  return {
    message: 'Failed to process request',
    code: 'FETCH_ERROR',
    details: msg,
  }
}

/**
 * GET /api/workspaces
 * List all workspaces the user belongs to
 */
export async function GET() {
  // Step 1: Authenticate (separate try-catch for auth vs DB errors)
  let session
  try {
    session = await auth()
  } catch (authError) {
    const classified = classifyError(authError)
    console.error('[Workspaces GET] Auth error:', classified.code, classified.details)
    return NextResponse.json(
      { error: 'Authentication failed. Please try logging in again.', code: classified.code },
      { status: 401 }
    )
  }

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Step 2: Fetch data
  try {
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Super users can see all workspaces (including archived for recovery)
    if (platformRole === 'SUPER_USER') {
      const [activeWorkspaces, archivedWorkspaces] = await withRetry(() => Promise.all([
        prisma.workspace.findMany({
          where: { archivedAt: null },
          include: {
            _count: {
              select: {
                members: true,
                projects: { where: { archivedAt: null } }
              }
            },
            members: {
              where: { userId },
              select: { role: true }
            },
            createdBy: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: { createdAt: 'asc' }
        }),
        prisma.workspace.findMany({
          where: { archivedAt: { not: null } },
          include: {
            _count: {
              select: {
                members: true,
                projects: true // Include all projects for archived workspaces
              }
            },
            createdBy: {
              select: { id: true, name: true, email: true }
            }
          },
          orderBy: { archivedAt: 'desc' }
        })
      ]))

      return NextResponse.json({
        workspaces: activeWorkspaces.map(w => ({
          id: w.id,
          name: w.name,
          description: w.description,
          createdAt: w.createdAt,
          createdBy: w.createdBy,
          memberCount: w._count.members,
          projectCount: w._count.projects,
          userRole: w.members[0]?.role || null, // User's role in this workspace
          isCreator: w.createdById === userId,
          maxProjectsPerUser: w.maxProjectsPerUser,
          allowedPhases: w.allowedPhases,
        })),
        // Include archived workspaces for SUPER_USER recovery
        archivedWorkspaces: archivedWorkspaces.map(w => ({
          id: w.id,
          name: w.name,
          description: w.description,
          createdAt: w.createdAt,
          archivedAt: w.archivedAt,
          createdBy: w.createdBy,
          memberCount: w._count.members,
          projectCount: w._count.projects
        }))
      })
    }

    // Regular users see only their workspaces
    const memberships = await withRetry(() => prisma.workspaceMember.findMany({
      where: { userId },
      include: {
        workspace: {
          include: {
            _count: {
              select: {
                members: true,
                projects: { where: { archivedAt: null } }
              }
            },
            createdBy: {
              select: { id: true, name: true, email: true }
            }
          }
        }
      }
    }))

    // Filter out archived workspaces
    const activeWorkspaces = memberships
      .filter(m => m.workspace.archivedAt === null)
      .map(m => ({
        id: m.workspace.id,
        name: m.workspace.name,
        description: m.workspace.description,
        createdAt: m.workspace.createdAt,
        createdBy: m.workspace.createdBy,
        memberCount: m.workspace._count.members,
        projectCount: m.workspace._count.projects,
        userRole: m.role,
        isCreator: m.workspace.createdById === userId,
        maxProjectsPerUser: m.workspace.maxProjectsPerUser,
        allowedPhases: m.workspace.allowedPhases,
      }))

    return NextResponse.json({ workspaces: activeWorkspaces })
  } catch (error) {
    const classified = classifyError(error)
    console.error('[Workspaces GET] Error:', classified.code, classified.details,
      error instanceof Error ? error.stack : '')
    return NextResponse.json(
      { error: classified.message, code: classified.code },
      { status: 500 }
    )
  }
}

/**
 * POST /api/workspaces
 * Create a new workspace
 */
export async function POST(request: NextRequest) {
  // Step 1: Authenticate
  let session
  try {
    session = await auth()
  } catch (authError) {
    const classified = classifyError(authError)
    console.error('[Workspaces POST] Auth error:', classified.code, classified.details)
    return NextResponse.json(
      { error: 'Authentication failed. Please try logging in again.', code: classified.code },
      { status: 401 }
    )
  }

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Step 2: Create workspace
  try {
    const userId = session.user.id
    const body = await request.json()
    const { name, description } = body

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'Workspace name is required' },
        { status: 400 }
      )
    }

    // Check workspace creation limit
    const platformSettings = await prisma.platformSettings.findUnique({
      where: { id: 'platform' }
    })
    const maxWorkspaces = platformSettings?.maxWorkspacesPerUser || 2

    // Count workspaces created by this user
    const createdCount = await prisma.workspace.count({
      where: {
        createdById: userId,
        archivedAt: null
      }
    })

    if (createdCount >= maxWorkspaces) {
      return NextResponse.json(
        { error: `You can only create up to ${maxWorkspaces} workspaces` },
        { status: 400 }
      )
    }

    // Create workspace and add creator as admin in a transaction
    const workspace = await prisma.$transaction(async (tx) => {
      // Create the workspace
      const newWorkspace = await tx.workspace.create({
        data: {
          name: name.trim(),
          description: description?.trim() || null,
          createdById: userId
        }
      })

      // Add creator as WORKSPACE_ADMIN
      await tx.workspaceMember.create({
        data: {
          workspaceId: newWorkspace.id,
          userId,
          role: 'WORKSPACE_ADMIN'
        }
      })

      // Set as default workspace if user doesn't have one
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { defaultWorkspaceId: true }
      })

      if (!user?.defaultWorkspaceId) {
        await tx.user.update({
          where: { id: userId },
          data: { defaultWorkspaceId: newWorkspace.id }
        })
      }

      return newWorkspace
    })

    return NextResponse.json({
      workspace: {
        id: workspace.id,
        name: workspace.name,
        description: workspace.description,
        createdAt: workspace.createdAt,
        userRole: 'WORKSPACE_ADMIN',
        memberCount: 1,
        projectCount: 0
      }
    }, { status: 201 })
  } catch (error) {
    const classified = classifyError(error)
    console.error('[Workspaces POST] Error:', classified.code, classified.details,
      error instanceof Error ? error.stack : '')
    return NextResponse.json(
      { error: classified.message, code: classified.code },
      { status: 500 }
    )
  }
}
