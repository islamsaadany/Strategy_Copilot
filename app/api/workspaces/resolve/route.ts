import { NextResponse } from 'next/server'
import prisma, { withRetry } from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * GET /api/workspaces/resolve
 *
 * Atomically resolves a valid workspace for the current user.
 * Logic:
 *  1. Check if user has a valid defaultWorkspaceId → return it
 *  2. Find first active workspace user belongs to → set as default, return it
 *  3. Find any active workspace and add user → set as default, return it
 *  4. Create a new "My Workspace" → set as default, return it
 *
 * This endpoint guarantees a workspace ID in the response (or an error).
 */
export async function GET() {
  // Step 1: Authenticate (separate try-catch to distinguish auth vs DB errors)
  let session
  try {
    session = await auth()
  } catch (authError) {
    console.error('[Workspace Resolve] Auth error:', authError instanceof Error ? `${authError.name}: ${authError.message}` : authError)
    return NextResponse.json(
      { error: 'Authentication failed. Please try logging in again.', code: 'AUTH_ERROR' },
      { status: 401 }
    )
  }

  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const userId = session.user.id

    // Step 1: Check if the user already has a valid default workspace
    // withRetry handles Neon cold start failures on the first DB hit
    const user = await withRetry(() => prisma.user.findUnique({
      where: { id: userId },
      select: { defaultWorkspaceId: true }
    }))

    if (user?.defaultWorkspaceId) {
      const ws = await prisma.workspace.findUnique({
        where: { id: user.defaultWorkspaceId },
        select: { id: true, name: true, archivedAt: true }
      })
      if (ws && !ws.archivedAt) {
        return NextResponse.json({
          workspaceId: ws.id,
          name: ws.name,
          source: 'default'
        })
      }
    }

    // Step 2: Find any active workspace the user is a member of
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        userId,
        workspace: { archivedAt: null }
      },
      include: { workspace: { select: { id: true, name: true } } },
      orderBy: { joinedAt: 'asc' }
    })

    if (membership) {
      await prisma.user.update({
        where: { id: userId },
        data: { defaultWorkspaceId: membership.workspace.id }
      })
      return NextResponse.json({
        workspaceId: membership.workspace.id,
        name: membership.workspace.name,
        source: 'membership'
      })
    }

    // Step 3: Find any active workspace and add user as PROJECT_LEAD
    const anyWorkspace = await prisma.workspace.findFirst({
      where: { archivedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true }
    })

    if (anyWorkspace) {
      await prisma.$transaction(async (tx) => {
        const existing = await tx.workspaceMember.findUnique({
          where: { workspaceId_userId: { workspaceId: anyWorkspace.id, userId } }
        })
        if (!existing) {
          await tx.workspaceMember.create({
            data: {
              workspaceId: anyWorkspace.id,
              userId,
              role: 'PROJECT_LEAD'
            }
          })
        }
        await tx.user.update({
          where: { id: userId },
          data: { defaultWorkspaceId: anyWorkspace.id }
        })
      })
      return NextResponse.json({
        workspaceId: anyWorkspace.id,
        name: anyWorkspace.name,
        source: 'joined'
      })
    }

    // Step 4: No workspaces exist at all - create one
    const newWorkspace = await prisma.$transaction(async (tx) => {
      const ws = await tx.workspace.create({
        data: {
          name: 'My Workspace',
          description: 'Default workspace',
          createdById: userId
        }
      })
      await tx.workspaceMember.create({
        data: {
          workspaceId: ws.id,
          userId,
          role: 'WORKSPACE_ADMIN'
        }
      })
      await tx.user.update({
        where: { id: userId },
        data: { defaultWorkspaceId: ws.id }
      })
      return ws
    })

    return NextResponse.json({
      workspaceId: newWorkspace.id,
      name: newWorkspace.name,
      source: 'created'
    }, { status: 201 })
  } catch (error) {
    const errorName = error instanceof Error ? error.name : 'Unknown'
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const isConnectionError = errorMessage.includes('connect') ||
      errorMessage.includes('ECONNREFUSED') ||
      errorMessage.includes('timeout') ||
      errorMessage.includes('pool') ||
      errorName === 'PrismaClientInitializationError'
    const isValidationError = errorName === 'PrismaClientValidationError'
    console.error('[Workspace Resolve] Error:', errorName, errorMessage,
      error instanceof Error ? error.stack : '')
    return NextResponse.json(
      {
        error: isConnectionError
          ? 'Database connection error. Please try again in a moment.'
          : isValidationError
          ? 'Database schema error. Please contact support.'
          : 'Failed to resolve workspace',
        code: isConnectionError ? 'DB_CONNECTION' : isValidationError ? 'DB_VALIDATION' : 'FETCH_ERROR'
      },
      { status: 500 }
    )
  }
}
