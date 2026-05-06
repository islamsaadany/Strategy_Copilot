import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { getEffectivePlatformRole } from '@/lib/auth/permissions'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/workspaces/[id]/restore
 * Restore an archived workspace (SUPER_USER only)
 */
export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const platformRole = getEffectivePlatformRole(session.user)
    const userId = session.user.id

    // Only SUPER_USER can restore workspaces
    if (platformRole !== 'SUPER_USER') {
      return NextResponse.json(
        { error: 'Only super users can restore archived workspaces' },
        { status: 403 }
      )
    }

    const { id: workspaceId } = await params

    // Find the archived workspace
    const workspace = await prisma.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        _count: {
          select: { projects: true, members: true }
        }
      }
    })

    if (!workspace) {
      return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
    }

    if (!workspace.archivedAt) {
      return NextResponse.json({ error: 'Workspace is not archived' }, { status: 400 })
    }

    // Restore workspace and all its projects in a transaction
    await prisma.$transaction(async (tx) => {
      // Restore the workspace
      await tx.workspace.update({
        where: { id: workspaceId },
        data: { archivedAt: null }
      })

      // Restore all projects that were archived at the same time as the workspace
      // (within 1 minute of workspace archive time to catch batch-archived projects)
      const archiveWindow = new Date(workspace.archivedAt!.getTime() - 60000) // 1 minute before
      await tx.project.updateMany({
        where: {
          workspaceId,
          archivedAt: {
            gte: archiveWindow
          }
        },
        data: { archivedAt: null }
      })

      // Set this as the user's default workspace if they don't have one
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { defaultWorkspaceId: true }
      })

      if (!user?.defaultWorkspaceId) {
        await tx.user.update({
          where: { id: userId },
          data: { defaultWorkspaceId: workspaceId }
        })
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Workspace restored successfully',
      workspace: {
        id: workspace.id,
        name: workspace.name,
        projectCount: workspace._count.projects,
        memberCount: workspace._count.members
      }
    })
  } catch (error) {
    console.error('[Workspace Restore] Error:', error)
    return NextResponse.json(
      { error: 'Failed to restore workspace' },
      { status: 500 }
    )
  }
}
