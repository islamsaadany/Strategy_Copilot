import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

// POST /api/admin/users/[id]/suspend - Suspend or unsuspend a user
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
    const action = body.action as 'suspend' | 'unsuspend'

    if (!action || !['suspend', 'unsuspend'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "suspend" or "unsuspend"' },
        { status: 400 }
      )
    }

    // Find the user
    const user = await prisma.user.findUnique({
      where: { id },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Prevent self-suspension
    if (user.id === session.user.id) {
      return NextResponse.json(
        { error: 'You cannot suspend yourself' },
        { status: 400 }
      )
    }

    // Prevent suspending other admins
    if (user.role === 'SUPER_USER') {
      return NextResponse.json(
        { error: 'Cannot suspend other administrators' },
        { status: 400 }
      )
    }

    if (action === 'suspend') {
      if (user.status !== 'ACTIVE') {
        return NextResponse.json(
          { error: 'Only active users can be suspended' },
          { status: 400 }
        )
      }

      await prisma.user.update({
        where: { id },
        data: { status: 'SUSPENDED' },
      })

      return NextResponse.json({
        success: true,
        message: 'User suspended successfully',
      })
    } else {
      if (user.status !== 'SUSPENDED') {
        return NextResponse.json(
          { error: 'Only suspended users can be unsuspended' },
          { status: 400 }
        )
      }

      await prisma.user.update({
        where: { id },
        data: { status: 'ACTIVE' },
      })

      return NextResponse.json({
        success: true,
        message: 'User unsuspended successfully',
      })
    }
  } catch (error) {
    console.error('Error suspending/unsuspending user:', error)
    return NextResponse.json(
      { error: 'Failed to update user status' },
      { status: 500 }
    )
  }
}
