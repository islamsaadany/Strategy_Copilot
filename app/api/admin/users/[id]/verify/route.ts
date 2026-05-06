import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'
import { UserStatus } from '@/generated/client'

// POST /api/admin/users/[id]/verify - Manually verify user email (admin bypass)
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

    // Check if already verified
    if (user.emailVerified) {
      return NextResponse.json(
        { error: 'User email is already verified' },
        { status: 400 }
      )
    }

    // Manually verify the user's email and update status from REGISTERED to VERIFIED
    const updateData: { emailVerified: Date; status?: UserStatus } = {
      emailVerified: new Date()
    }

    // If user is in REGISTERED status, move to VERIFIED
    if (user.status === UserStatus.REGISTERED) {
      updateData.status = UserStatus.VERIFIED
    }

    await prisma.user.update({
      where: { id },
      data: updateData,
    })

    // Clean up any pending verification tokens
    await prisma.verificationToken.deleteMany({
      where: { identifier: user.email },
    })

    return NextResponse.json({
      success: true,
      message: 'User email verified successfully',
    })
  } catch (error) {
    console.error('Error manually verifying user:', error)
    return NextResponse.json(
      { error: 'Failed to verify user email' },
      { status: 500 }
    )
  }
}
