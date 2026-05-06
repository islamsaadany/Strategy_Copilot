import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'
import type { WorkspaceRole } from '@/lib/auth/auth'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * GET /api/workspaces/[id]/members
 * List all members of a workspace
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: workspaceId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Check workspace exists and user has access
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
                platformRole: true
              }
            }
          }
        }
      }
    })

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
      members: workspace.members.map(m => ({
        id: m.id,
        userId: m.userId,
        user: m.user,
        role: m.role,
        joinedAt: m.joinedAt,
        addedBy: m.addedBy
      }))
    })
  } catch (error) {
    console.error('[Workspace Members GET] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch members' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/workspaces/[id]/members
 * Invite a user to the workspace
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: workspaceId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)
    const body = await request.json()
    const { email, role } = body

    if (!email || typeof email !== 'string') {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    // Validate role
    const validRoles: WorkspaceRole[] = ['WORKSPACE_ADMIN', 'PROJECT_LEAD', 'PROJECT_SUPPORT']
    if (role && !validRoles.includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    // Check workspace exists
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: {
          where: { userId }
        },
        _count: { select: { members: true } }
      }
    })

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace has been archived' }, { status: 400 })
    }

    // Check permission - must be WORKSPACE_ADMIN or SUPER_USER
    const userMembership = workspace.members[0]
    if (platformRole !== 'SUPER_USER' && userMembership?.role !== 'WORKSPACE_ADMIN') {
      return NextResponse.json(
        { error: 'Only workspace admins can invite members' },
        { status: 403 }
      )
    }

    // Check member limit
    const platformSettings = await prisma.platformSettings.findUnique({
      where: { id: 'platform' }
    })
    const maxMembers = platformSettings?.maxMembersPerWorkspace || 0
    if (maxMembers > 0 && workspace._count.members >= maxMembers) {
      return NextResponse.json(
        { error: `Workspace has reached the maximum member limit of ${maxMembers}` },
        { status: 400 }
      )
    }

    // Find the user to invite
    const invitee = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, name: true, email: true, status: true }
    })

    if (!invitee) {
      // User doesn't exist - create an invitation for future registration
      // For now, just return an error. TODO: Implement invitation system
      return NextResponse.json(
        { error: 'User not found. They need to register first.' },
        { status: 404 }
      )
    }

    if (invitee.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'User account is not active' },
        { status: 400 }
      )
    }

    // Check if already a member
    const existingMembership = await prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId,
          userId: invitee.id
        }
      }
    })

    if (existingMembership) {
      return NextResponse.json(
        { error: 'User is already a member of this workspace' },
        { status: 400 }
      )
    }

    // Add member
    const membership = await prisma.workspaceMember.create({
      data: {
        workspaceId,
        userId: invitee.id,
        role: role || 'PROJECT_LEAD',
        addedBy: userId
      },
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

    // Set as default workspace for the invitee if they don't have one
    const inviteeUser = await prisma.user.findUnique({
      where: { id: invitee.id },
      select: { defaultWorkspaceId: true }
    })
    if (!inviteeUser?.defaultWorkspaceId) {
      await prisma.user.update({
        where: { id: invitee.id },
        data: { defaultWorkspaceId: workspaceId }
      })
    }

    return NextResponse.json({
      member: {
        id: membership.id,
        userId: membership.userId,
        user: membership.user,
        role: membership.role,
        joinedAt: membership.joinedAt
      }
    }, { status: 201 })
  } catch (error) {
    console.error('[Workspace Members POST] Error:', error)
    return NextResponse.json(
      { error: 'Failed to add member' },
      { status: 500 }
    )
  }
}
