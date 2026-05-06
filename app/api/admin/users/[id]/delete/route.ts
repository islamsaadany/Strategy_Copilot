import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

// DELETE /api/admin/users/[id]/delete - Permanently delete a user
export async function DELETE(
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
      include: {
        _count: {
          select: {
            ownedProjects: true,
            projectMemberships: true,
            sentInvitations: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Prevent admins from deleting themselves
    if (user.id === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot delete your own account' },
        { status: 400 }
      )
    }

    // Prevent deleting other admins (safety measure)
    if (user.role === 'SUPER_USER') {
      return NextResponse.json(
        { error: 'Cannot delete admin accounts' },
        { status: 400 }
      )
    }

    // Use a transaction to handle all related records
    await prisma.$transaction(async (tx) => {
      // 1. Delete invitations sent by this user
      await tx.projectInvitation.deleteMany({
        where: { senderId: user.id },
      })

      // 2. Clear recipientId for invitations received (since it's optional)
      await tx.projectInvitation.updateMany({
        where: { recipientId: user.id },
        data: { recipientId: null },
      })

      // 3. Set ownerId to null for projects owned by this user
      // (keeps projects but removes ownership)
      await tx.project.updateMany({
        where: { ownerId: user.id },
        data: { ownerId: null },
      })

      // 4. Delete the user (cascades to: accounts, sessions, projectMemberships)
      await tx.user.delete({
        where: { id: user.id },
      })
    })

    return NextResponse.json({
      success: true,
      message: 'User permanently deleted',
    })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    )
  }
}
