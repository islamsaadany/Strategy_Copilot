import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

/**
 * POST /api/admin/migrate-legacy-status
 * One-time migration to convert PENDING_APPROVAL users to VERIFIED
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPER_USER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Find all users with PENDING_APPROVAL status using raw SQL
    // (since PENDING_APPROVAL has been removed from the enum)
    const pendingUsers = await prisma.$queryRaw<{ id: string; email: string; emailVerified: Date | null }[]>`
      SELECT id, email, "emailVerified" FROM "User" WHERE status = 'PENDING_APPROVAL'
    `

    if (pendingUsers.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No legacy users to migrate',
        migrated: 0,
      })
    }

    // Update all PENDING_APPROVAL users to VERIFIED and set emailVerified if not set
    const results = await Promise.all(
      pendingUsers.map(async (user) => {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              status: 'VERIFIED',
              // Set emailVerified if not already set (legacy users were in approval queue)
              emailVerified: user.emailVerified || new Date(),
            },
          })
          return { id: user.id, email: user.email, success: true }
        } catch (error) {
          return { id: user.id, email: user.email, success: false, error: String(error) }
        }
      })
    )

    const successful = results.filter((r) => r.success).length
    const failed = results.filter((r) => !r.success)

    return NextResponse.json({
      success: true,
      message: `Migrated ${successful} of ${pendingUsers.length} users from PENDING_APPROVAL to VERIFIED`,
      migrated: successful,
      failed: failed.length > 0 ? failed : undefined,
    })
  } catch (error) {
    console.error('Migration error:', error)
    return NextResponse.json({ error: 'Migration failed' }, { status: 500 })
  }
}

/**
 * GET /api/admin/migrate-legacy-status
 * Check how many users have PENDING_APPROVAL status
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (session.user.role !== 'SUPER_USER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Use raw SQL since PENDING_APPROVAL is no longer in the enum
    const result = await prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*) as count FROM "User" WHERE status = 'PENDING_APPROVAL'
    `
    const count = Number(result[0]?.count || 0)

    return NextResponse.json({
      pendingApprovalCount: count,
      message: count > 0
        ? `Found ${count} users with legacy PENDING_APPROVAL status. Run POST to migrate them.`
        : 'No legacy users found. Migration complete.',
    })
  } catch (error) {
    console.error('Check error:', error)
    return NextResponse.json({ error: 'Check failed' }, { status: 500 })
  }
}
