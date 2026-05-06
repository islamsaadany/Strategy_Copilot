import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/projects/[id]/archive
 * Archive a project (soft delete)
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: projectId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Get the project with workspace info
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        workspace: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    // Check permission: must be owner, workspace admin, or super user
    const isOwner = project.ownerId === userId
    const isWorkspaceAdmin = project.workspace?.members[0]?.role === 'WORKSPACE_ADMIN'
    const isSuperUser = platformRole === 'SUPER_USER'

    if (!isOwner && !isWorkspaceAdmin && !isSuperUser) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    // Archive the project
    const archivedProject = await prisma.project.update({
      where: { id: projectId },
      data: { archivedAt: new Date() }
    })

    return NextResponse.json({
      success: true,
      project: archivedProject
    })
  } catch (error) {
    console.error('[Project Archive] Error:', error)
    return NextResponse.json(
      { error: 'Failed to archive project' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/projects/[id]/archive
 * Restore an archived project
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: projectId } = await params
    const userId = session.user.id
    const platformRole = getEffectivePlatformRole(session.user)

    // Get the project
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        workspace: {
          include: {
            members: {
              where: { userId }
            }
          }
        }
      }
    })

    if (!project) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 })
    }

    // Check permission: must be owner, workspace admin, or super user
    const isOwner = project.ownerId === userId
    const isWorkspaceAdmin = project.workspace?.members[0]?.role === 'WORKSPACE_ADMIN'
    const isSuperUser = platformRole === 'SUPER_USER'

    if (!isOwner && !isWorkspaceAdmin && !isSuperUser) {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 })
    }

    // Restore the project
    const restoredProject = await prisma.project.update({
      where: { id: projectId },
      data: { archivedAt: null }
    })

    return NextResponse.json({
      success: true,
      project: restoredProject
    })
  } catch (error) {
    console.error('[Project Restore] Error:', error)
    return NextResponse.json(
      { error: 'Failed to restore project' },
      { status: 500 }
    )
  }
}
