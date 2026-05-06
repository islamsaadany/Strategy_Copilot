import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * PATCH /api/admin/users/[id]
 * Update user platform role (SUPER_USER only)
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Only SUPER_USER can change platform roles
    const platformRole = session.user.platformRole
    const legacyRole = (session.user as { role?: string }).role
    const isSuperUser = platformRole === 'SUPER_USER' || legacyRole === 'SUPER_USER'

    if (!isSuperUser) {
      return NextResponse.json({ error: 'Only Super Users can change platform roles' }, { status: 403 })
    }

    const { id: userId } = await params
    const body = await request.json()
    const { platformRole: newPlatformRole, status } = body

    // Cannot change your own role
    if (userId === session.user.id && newPlatformRole) {
      return NextResponse.json({ error: 'Cannot change your own platform role' }, { status: 400 })
    }

    // Validate the user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Build update data
    const updateData: {
      platformRole?: 'SUPER_USER' | 'PLATFORM_ADMIN' | 'USER'
      status?: 'REGISTERED' | 'VERIFIED' | 'ACTIVE' | 'SUSPENDED'
    } = {}

    if (newPlatformRole) {
      // Validate platform role
      if (!['SUPER_USER', 'PLATFORM_ADMIN', 'USER'].includes(newPlatformRole)) {
        return NextResponse.json({ error: 'Invalid platform role' }, { status: 400 })
      }
      updateData.platformRole = newPlatformRole
    }

    if (status) {
      // Validate status
      const validStatuses = ['REGISTERED', 'VERIFIED', 'ACTIVE', 'SUSPENDED'] as const
      if (!validStatuses.includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      updateData.status = status as typeof validStatuses[number]
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        platformRole: true,
        status: true
      }
    })

    return NextResponse.json({ user: updatedUser })
  } catch (error) {
    console.error('[Admin Users PATCH] Error:', error)
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    )
  }
}

/**
 * GET /api/admin/users/[id]
 * Get user details (SUPER_USER or PLATFORM_ADMIN)
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const platformRole = session.user.platformRole
    const legacyRole = (session.user as { role?: string }).role
    const isSuperUser = platformRole === 'SUPER_USER' || legacyRole === 'SUPER_USER'
    const isPlatformAdmin = platformRole === 'PLATFORM_ADMIN'

    if (!isSuperUser && !isPlatformAdmin) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const { id: userId } = await params

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        firstName: true,
        lastName: true,
        company: true,
        jobTitle: true,
        platformRole: true,
        status: true,
        createdAt: true,
        emailVerified: true,
        image: true,
        defaultWorkspaceId: true,
        workspaceMemberships: {
          select: {
            id: true,
            role: true,
            workspace: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        _count: {
          select: {
            ownedProjects: true,
            workspaceMemberships: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error('[Admin Users GET] Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    )
  }
}
