import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { sendRejectionEmail } from '@/lib/auth/email'

// POST /api/admin/users/[id]/reject - Reject a user registration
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
    const body = await request.json().catch(() => ({}))
    const reason = body.reason as string | undefined

    // Find the user
    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    if (user.status !== 'VERIFIED') {
      return NextResponse.json(
        { error: 'User is not pending approval' },
        { status: 400 }
      )
    }

    // Update user status to deactivated
    await prisma.user.update({
      where: { id },
      data: {
        status: 'DEACTIVATED',
      },
    })

    // Cancel any pending invitations
    await prisma.projectInvitation.updateMany({
      where: {
        recipientId: user.id,
        status: 'PENDING',
      },
      data: {
        status: 'CANCELLED',
      },
    })

    // Send rejection email
    await sendRejectionEmail(user.email, user.name || undefined, reason)

    return NextResponse.json({
      success: true,
      message: 'User registration rejected',
    })
  } catch (error) {
    console.error('Error rejecting user:', error)
    return NextResponse.json(
      { error: 'Failed to reject user' },
      { status: 500 }
    )
  }
}
