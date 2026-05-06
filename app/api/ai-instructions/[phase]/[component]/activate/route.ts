import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { hasPlatformPermission } from '@/lib/auth/permissions'

/**
 * POST /api/ai-instructions/[phase]/[component]/activate
 * Activate a specific version (marks it as synced to hardcoded file)
 * Super User only
 *
 * Body:
 * - version: The version number to activate
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ phase: string; component: string }> }
) {
  try {
    const { phase, component } = await params
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission - Super User only
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'EDIT_AI_INSTRUCTIONS')) {
      return NextResponse.json({ success: false, error: 'Only Super Users can activate AI instruction versions' }, { status: 403 })
    }

    const body = await request.json()
    const { version } = body

    if (typeof version !== 'number' || version < 1) {
      return NextResponse.json({ success: false, error: 'Valid version number is required' }, { status: 400 })
    }

    // Check if the version exists
    const targetVersion = await prisma.aIInstruction.findFirst({
      where: { phase, component, version },
    })

    if (!targetVersion) {
      return NextResponse.json({
        success: false,
        error: `Version ${version} not found for ${phase}/${component}`,
      }, { status: 404 })
    }

    // Already active?
    if (targetVersion.isActive) {
      return NextResponse.json({
        success: true,
        data: { version: targetVersion },
        message: `Version ${version} is already active`,
      })
    }

    // Deactivate all other versions and activate the target
    await prisma.$transaction([
      prisma.aIInstruction.updateMany({
        where: { phase, component, isActive: true },
        data: { isActive: false },
      }),
      prisma.aIInstruction.update({
        where: { id: targetVersion.id },
        data: { isActive: true },
      }),
    ])

    // Fetch updated version with user info
    const updatedVersion = await prisma.aIInstruction.findUnique({
      where: { id: targetVersion.id },
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: { version: updatedVersion },
      message: `Version ${version} is now active and will be synced to hardcoded file`,
    })
  } catch (error) {
    console.error('Failed to activate AI instruction version:', error)
    return NextResponse.json({ success: false, error: 'Failed to activate AI instruction version' }, { status: 500 })
  }
}
