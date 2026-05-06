import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

const ADMIN_EMAIL = 'islam.saadany@forefront.consulting'

/**
 * POST /api/admin/migrate-projects
 * One-time migration: Assign all orphaned projects to the admin user
 * Only accessible by admin users
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if current user is admin
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    })

    if (currentUser?.role !== 'SUPER_USER') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    // Find admin user to assign projects to
    const adminUser = await prisma.user.findUnique({
      where: { email: ADMIN_EMAIL },
      select: { id: true, email: true, name: true }
    })

    if (!adminUser) {
      return NextResponse.json({
        error: `Admin user not found: ${ADMIN_EMAIL}`
      }, { status: 404 })
    }

    // Find all projects without an owner
    const orphanedProjects = await prisma.project.findMany({
      where: { ownerId: null },
      select: { id: true, name: true, createdAt: true }
    })

    if (orphanedProjects.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No orphaned projects found. Nothing to migrate.',
        projectsAssigned: 0
      })
    }

    // Update all orphaned projects
    const result = await prisma.project.updateMany({
      where: { ownerId: null },
      data: { ownerId: adminUser.id }
    })

    // Get updated project list
    const adminProjects = await prisma.project.findMany({
      where: { ownerId: adminUser.id },
      select: { id: true, name: true }
    })

    return NextResponse.json({
      success: true,
      message: `Successfully assigned ${result.count} projects to ${adminUser.email}`,
      projectsAssigned: result.count,
      orphanedProjects: orphanedProjects.map(p => p.name),
      totalAdminProjects: adminProjects.length
    })
  } catch (error) {
    console.error('Migration error:', error)
    return NextResponse.json({
      error: 'Migration failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}

/**
 * GET /api/admin/migrate-projects
 * Check status of orphaned projects
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    })

    if (currentUser?.role !== 'SUPER_USER') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const orphanedProjects = await prisma.project.findMany({
      where: { ownerId: null },
      select: { id: true, name: true, createdAt: true }
    })

    const adminUser = await prisma.user.findUnique({
      where: { email: ADMIN_EMAIL },
      select: { id: true, email: true }
    })

    const adminProjects = adminUser ? await prisma.project.findMany({
      where: { ownerId: adminUser.id },
      select: { id: true, name: true }
    }) : []

    return NextResponse.json({
      orphanedCount: orphanedProjects.length,
      orphanedProjects: orphanedProjects.map(p => ({ name: p.name, createdAt: p.createdAt })),
      adminEmail: ADMIN_EMAIL,
      adminProjectCount: adminProjects.length,
      adminProjects: adminProjects.map(p => p.name)
    })
  } catch (error) {
    console.error('Status check error:', error)
    return NextResponse.json({ error: 'Failed to check status' }, { status: 500 })
  }
}
