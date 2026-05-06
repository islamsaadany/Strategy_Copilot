import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

interface RouteParams {
  params: Promise<{ id: string; projectId: string }>
}

/**
 * PATCH /api/workspaces/[id]/projects/[projectId]
 * Update project settings within workspace (visibility toggle)
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: workspaceId, projectId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)
    const body = await request.json()
    const { isVisibleToLeads } = body

    if (typeof isVisibleToLeads !== 'boolean') {
      return NextResponse.json(
        { error: 'isVisibleToLeads must be a boolean' },
        { status: 400 }
      )
    }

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
      return NextResponse.json({ error: 'Workspace has been archived' }, { status: 400 })
    }

    // Check permission - must be WORKSPACE_ADMIN or SUPER_USER
    const userMembership = workspace.members[0]
    if (platformRole !== 'SUPER_USER' && userMembership?.role !== 'WORKSPACE_ADMIN') {
      return NextResponse.json(
        { error: 'Only workspace admins can change project visibility' },
        { status: 403 }
      )
    }

    // Check project exists and belongs to this workspace
    const project = await prisma.project.findUnique({
      where: { id: projectId }
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    if (project.workspaceId !== workspaceId) {
      return NextResponse.json(
        { error: 'Project does not belong to this workspace' },
        { status: 400 }
      )
    }

    // Update visibility
    const updatedProject = await prisma.project.update({
      where: { id: projectId },
      data: { isVisibleToLeads },
      select: {
        id: true,
        name: true,
        isVisibleToLeads: true
      }
    })

    return NextResponse.json({
      project: updatedProject
    })
  } catch (error) {
    console.error('[Workspace Project PATCH] Error:', error)
    return NextResponse.json(
      { error: 'Failed to update project visibility' },
      { status: 500 }
    )
  }
}
