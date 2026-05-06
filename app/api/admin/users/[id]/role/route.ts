import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

// POST /api/admin/users/[id]/role - Change user role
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
    const body = await request.json()
    const { role } = body

    // Validate role - these are platform-level roles
    const validRoles = ['SUPER_USER', 'PLATFORM_ADMIN', 'USER']
    if (!role || !validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be SUPER_USER, PLATFORM_ADMIN, or USER' },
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

    // Prevent changing your own role
    if (user.id === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot change your own role' },
        { status: 400 }
      )
    }

    // If demoting a super user, check if they're the last one
    if ((user.platformRole === 'SUPER_USER' || user.role === 'SUPER_USER') && role !== 'SUPER_USER') {
      const adminCount = await prisma.user.count({
        where: {
          OR: [
            { platformRole: 'SUPER_USER' },
            { role: 'SUPER_USER' }
          ],
          status: 'ACTIVE'
        },
      })

      if (adminCount <= 1) {
        return NextResponse.json(
          { error: 'Cannot demote the last super user' },
          { status: 400 }
        )
      }
    }

    // Update user platformRole (and legacy role field for backward compatibility)
    await prisma.user.update({
      where: { id },
      data: {
        platformRole: role,
        // Also update legacy role field for backward compatibility
        role: role === 'SUPER_USER' ? 'SUPER_USER' : 'PROJECT_LEAD'
      },
    })

    return NextResponse.json({
      success: true,
      message: `User role changed to ${role}`,
    })
  } catch (error) {
    console.error('Error changing user role:', error)
    return NextResponse.json(
      { error: 'Failed to change user role' },
      { status: 500 }
    )
  }
}
