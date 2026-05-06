import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { sendApprovalEmail } from '@/lib/auth/email'

// POST /api/admin/users/[id]/approve - Approve a user
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPER_USER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params

    // Find the user
    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Only VERIFIED users can be approved
    if (user.status !== 'VERIFIED') {
      return NextResponse.json(
        { error: 'User is not pending approval' },
        { status: 400 }
      )
    }

    // Build update data - approve the user
    const updateData: {
      status: 'ACTIVE'
      approvedAt: Date
      approvedBy: string
      emailVerified?: Date
    } = {
      status: 'ACTIVE',
      approvedAt: new Date(),
      approvedBy: session.user.id,
    }

    // If emailVerified is not set (e.g., from migration), set it now
    // since the user is in VERIFIED status, they completed email verification
    if (!user.emailVerified) {
      updateData.emailVerified = new Date()
    }

    // Approve the user
    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
    })

    // Check if user was invited to any projects
    const pendingInvitations = await prisma.projectInvitation.findMany({
      where: {
        recipientId: user.id,
        status: 'PENDING',
      },
      include: {
        project: true,
      },
    })

    // Add user to projects they were invited to
    for (const invitation of pendingInvitations) {
      await prisma.projectMember.create({
        data: {
          projectId: invitation.projectId,
          userId: user.id,
          role: 'SUPPORT',
          addedBy: invitation.senderId,
        },
      })

      await prisma.projectInvitation.update({
        where: { id: invitation.id },
        data: {
          status: 'ACCEPTED',
          respondedAt: new Date(),
        },
      })
    }

    // Ensure user has a workspace membership and default workspace
    let workspaceAssigned = false
    try {
      // Check if user already has a workspace
      const existingMembership = await prisma.workspaceMember.findFirst({
        where: { userId: user.id },
        include: { workspace: { select: { id: true, archivedAt: true } } }
      })

      if (existingMembership && !existingMembership.workspace.archivedAt) {
        // Already in a workspace, just set default if not set
        if (!user.defaultWorkspaceId) {
          await prisma.user.update({
            where: { id },
            data: { defaultWorkspaceId: existingMembership.workspaceId }
          })
        }
        workspaceAssigned = true
      } else {
        // Find an active workspace to add the user to
        const defaultWorkspace = await prisma.workspace.findFirst({
          where: { archivedAt: null },
          orderBy: { createdAt: 'asc' }
        })

        if (defaultWorkspace) {
          await prisma.workspaceMember.create({
            data: {
              workspaceId: defaultWorkspace.id,
              userId: user.id,
              role: 'PROJECT_LEAD'
            }
          })
          await prisma.user.update({
            where: { id },
            data: { defaultWorkspaceId: defaultWorkspace.id }
          })
          workspaceAssigned = true
        }
      }
    } catch (wsErr) {
      console.error('Error assigning workspace during approval:', wsErr)
    }

    // Send approval email
    await sendApprovalEmail(user.email, user.name || undefined)

    return NextResponse.json({
      success: true,
      message: 'User approved successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        status: updatedUser.status,
      },
      projectsJoined: pendingInvitations.length,
      workspaceAssigned,
    })
  } catch (error) {
    console.error('Error approving user:', error)
    return NextResponse.json(
      { error: 'Failed to approve user' },
      { status: 500 }
    )
  }
}
