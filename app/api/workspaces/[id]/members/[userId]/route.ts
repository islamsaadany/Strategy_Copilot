import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'
import type { WorkspaceRole } from '@/lib/auth/auth'

interface RouteParams {
  params: Promise<{ id: string; userId: string }>
}

/**
 * PATCH /api/workspaces/[id]/members/[userId]
 * Update member's role in the workspace
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: workspaceId, userId: targetUserId } = await params
    const currentUserId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)
    const body = await request.json()
    const { role: newRole } = body

    // Validate role
    const validRoles: WorkspaceRole[] = ['WORKSPACE_ADMIN', 'PROJECT_LEAD', 'PROJECT_SUPPORT']
    if (!newRole || !validRoles.includes(newRole)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    // Check workspace exists
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: true
      }
    })

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace has been archived' }, { status: 400 })
    }

    // Check permission - must be WORKSPACE_ADMIN or SUPER_USER
    const currentUserMembership = workspace.members.find(m => m.userId === currentUserId)
    if (platformRole !== 'SUPER_USER' && currentUserMembership?.role !== 'WORKSPACE_ADMIN') {
      return NextResponse.json(
        { error: 'Only workspace admins can change member roles' },
        { status: 403 }
      )
    }

    // Find target member
    const targetMembership = workspace.members.find(m => m.userId === targetUserId)
    if (!targetMembership) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Prevent demoting self if last admin
    if (targetUserId === currentUserId && newRole !== 'WORKSPACE_ADMIN') {
      const adminCount = workspace.members.filter(m => m.role === 'WORKSPACE_ADMIN').length
      if (adminCount === 1) {
        return NextResponse.json(
          { error: 'Cannot demote yourself - you are the only workspace admin' },
          { status: 400 }
        )
      }
    }

    // Update role
    const updatedMembership = await prisma.workspaceMember.update({
      where: { id: targetMembership.id },
      data: { role: newRole },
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
    })

    return NextResponse.json({
      member: {
        id: updatedMembership.id,
        userId: updatedMembership.userId,
        user: updatedMembership.user,
        role: updatedMembership.role,
        joinedAt: updatedMembership.joinedAt
      }
    })
  } catch (error) {
    console.error('[Workspace Member PATCH] Error:', error)
    return NextResponse.json(
      { error: 'Failed to update member role' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/workspaces/[id]/members/[userId]
 * Remove a member from the workspace
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: workspaceId, userId: targetUserId } = await params
    const currentUserId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Check workspace exists
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: true
      }
    })

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace has been archived' }, { status: 400 })
    }

    // Check permission - must be WORKSPACE_ADMIN or SUPER_USER
    const currentUserMembership = workspace.members.find(m => m.userId === currentUserId)
    if (platformRole !== 'SUPER_USER' && currentUserMembership?.role !== 'WORKSPACE_ADMIN') {
      return NextResponse.json(
        { error: 'Only workspace admins can remove members' },
        { status: 403 }
      )
    }

    // Find target member
    const targetMembership = workspace.members.find(m => m.userId === targetUserId)
    if (!targetMembership) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 })
    }

    // Prevent removing self if last admin
    if (targetUserId === currentUserId) {
      const adminCount = workspace.members.filter(m => m.role === 'WORKSPACE_ADMIN').length
      if (adminCount === 1 && targetMembership.role === 'WORKSPACE_ADMIN') {
        return NextResponse.json(
          { error: 'Cannot remove yourself - you are the only workspace admin' },
          { status: 400 }
        )
      }
    }

    // Remove member and update default workspace in transaction
    await prisma.$transaction(async (tx) => {
      // Remove membership
      await tx.workspaceMember.delete({
        where: { id: targetMembership.id }
      })

      // Clear default workspace if this was their default
      await tx.user.updateMany({
        where: {
          id: targetUserId,
          defaultWorkspaceId: workspaceId
        },
        data: { defaultWorkspaceId: null }
      })
    })

    return NextResponse.json({ success: true, message: 'Member removed successfully' })
  } catch (error) {
    console.error('[Workspace Member DELETE] Error:', error)
    return NextResponse.json(
      { error: 'Failed to remove member' },
      { status: 500 }
    )
  }
}
