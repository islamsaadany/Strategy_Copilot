import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

/**
 * PATCH /api/user/default-workspace
 * Update the user's default workspace
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { workspaceId } = body

    if (!workspaceId) {
      return NextResponse.json({ error: 'Workspace ID is required' }, { status: 400 })
    }

    // Verify user has access to this workspace
    const membership = await prisma.workspaceMember.findFirst({
      where: {
        workspaceId,
        userId: session.user.id
      }
    })

    // Also allow SUPER_USER to access any workspace
    const isSuperUser = getEffectivePlatformRole(session.user) === 'SUPER_USER'

    if (!membership && !isSuperUser) {
      return NextResponse.json({ error: 'Access denied to this workspace' }, { status: 403 })
    }

    // Update user's default workspace
    await prisma.user.update({
      where: { id: session.user.id },
      data: { defaultWorkspaceId: workspaceId }
    })

    return NextResponse.json({ success: true, defaultWorkspaceId: workspaceId })
  } catch (error) {
    console.error('[Default Workspace PATCH] Error:', error)
    return NextResponse.json(
      { error: 'Failed to update default workspace' },
      { status: 500 }
    )
  }
}
