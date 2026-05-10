import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

const VALID_TIERS = ['SELF_SERVE', 'INTERNAL_CONSULTANT'] as const

/**
 * POST /api/admin/users/[id]/plan-tier
 * Change a user's plan tier (super-user only).
 *
 * Body: { planTier: 'SELF_SERVE' | 'INTERNAL_CONSULTANT' }
 *
 * Plan tier is a feature-gating dimension separate from platformRole.
 * Changing it affects which roads the user sees in the unified chat
 * shell across phases (e.g., consultants see upload/template/import
 * roads in Foundation; self-serve only sees answer-questions).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    if (session.user.platformRole !== 'SUPER_USER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const body = await request.json().catch(() => null)
    const planTier = body?.planTier

    if (!planTier || !(VALID_TIERS as readonly string[]).includes(planTier)) {
      return NextResponse.json(
        { error: 'Invalid planTier. Must be SELF_SERVE or INTERNAL_CONSULTANT.' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    await prisma.user.update({
      where: { id },
      data: { planTier },
    })

    return NextResponse.json({
      success: true,
      message: `Plan tier changed to ${planTier}`,
    })
  } catch (error) {
    console.error('Error changing plan tier:', error)
    return NextResponse.json(
      { error: 'Failed to change plan tier' },
      { status: 500 }
    )
  }
}
