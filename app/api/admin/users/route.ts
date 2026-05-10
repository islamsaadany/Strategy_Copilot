import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

// GET /api/admin/users - List all users
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check platform role - allow SUPER_USER and PLATFORM_ADMIN
    const platformRole = session.user.platformRole
    const legacyRole = (session.user as { role?: string }).role
    const isSuperUser = platformRole === 'SUPER_USER' || legacyRole === 'SUPER_USER'
    const isPlatformAdmin = platformRole === 'PLATFORM_ADMIN'

    if (!isSuperUser && !isPlatformAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status') // Filter by status
    const role = searchParams.get('role') // Filter by role

    const where: Record<string, unknown> = {}
    if (status) {
      where.status = status
    }
    if (role) {
      where.platformRole = role
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        name: true,
        company: true,
        jobTitle: true,
        role: true,
        platformRole: true,
        planTier: true,
        status: true,
        emailVerified: true,
        createdAt: true,
        approvedAt: true,
        approvedBy: true,
        defaultWorkspaceId: true,
        image: true,
        _count: {
          select: {
            ownedProjects: true,
            projectMemberships: true,
            workspaceMemberships: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Get counts for each status for dashboard
    const [registeredCount, verifiedCount, activeCount, suspendedCount] = await Promise.all([
      prisma.user.count({ where: { status: 'REGISTERED' } }),
      prisma.user.count({ where: { status: 'VERIFIED' } }),
      prisma.user.count({ where: { status: 'ACTIVE' } }),
      prisma.user.count({ where: { status: 'SUSPENDED' } }),
    ])

    return NextResponse.json({
      users,
      counts: {
        registered: registeredCount,
        verified: verifiedCount,
        active: activeCount,
        suspended: suspendedCount,
        total: users.length,
      },
    })
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    )
  }
}
