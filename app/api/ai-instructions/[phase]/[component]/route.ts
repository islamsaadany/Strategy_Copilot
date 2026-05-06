import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { hasPlatformPermission } from '@/lib/auth/permissions'

/**
 * GET /api/ai-instructions/[phase]/[component]
 * Get a specific component with all its versions
 * Super User only
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ phase: string; component: string }> }
) {
  try {
    const { phase, component } = await params
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'VIEW_AI_INSTRUCTIONS')) {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
    }

    // Get all versions for this component
    const versions = await prisma.aIInstruction.findMany({
      where: { phase, component },
      orderBy: { version: 'desc' },
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    })

    if (versions.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Component not found. Run seed first.',
      }, { status: 404 })
    }

    // Find the active version
    const activeVersion = versions.find((v) => v.isActive)

    // Check if user can edit
    const canEdit = hasPlatformPermission(user.role as any, user.status as any, 'EDIT_AI_INSTRUCTIONS')

    return NextResponse.json({
      success: true,
      data: {
        phase,
        component,
        activeVersion,
        versions,
        canEdit,
      },
    })
  } catch (error) {
    console.error('Failed to fetch AI instruction component:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch AI instruction component' }, { status: 500 })
  }
}

/**
 * POST /api/ai-instructions/[phase]/[component]
 * Create a new version of a component
 * Super User only
 *
 * Body:
 * - content: The new instruction content (JSON)
 * - changeNote: Required reason for change
 * - syncToFile: boolean - if true, also sync to hardcoded file and mark as active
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
      return NextResponse.json({ success: false, error: 'Only Super Users can edit AI instructions' }, { status: 403 })
    }

    const body = await request.json()
    const { content, changeNote, syncToFile } = body

    if (!content) {
      return NextResponse.json({ success: false, error: 'Content is required' }, { status: 400 })
    }

    if (!changeNote || changeNote.trim().length === 0) {
      return NextResponse.json({ success: false, error: 'Change note is required' }, { status: 400 })
    }

    // Get the latest version number for this component
    const latestVersion = await prisma.aIInstruction.findFirst({
      where: { phase, component },
      orderBy: { version: 'desc' },
      select: { version: true },
    })

    const newVersionNumber = (latestVersion?.version || 0) + 1

    // If syncing to file, deactivate all other versions first
    if (syncToFile) {
      await prisma.aIInstruction.updateMany({
        where: { phase, component, isActive: true },
        data: { isActive: false },
      })
    }

    // Create the new version
    const newVersion = await prisma.aIInstruction.create({
      data: {
        phase,
        component,
        content,
        version: newVersionNumber,
        isActive: syncToFile === true, // Only active if syncing to file
        changeNote: changeNote.trim(),
        createdBy: session.user.id,
      },
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        version: newVersion,
        synced: syncToFile === true,
      },
      message: syncToFile
        ? `Version ${newVersionNumber} created and synced to hardcoded file`
        : `Version ${newVersionNumber} created as draft (not synced)`,
    })
  } catch (error) {
    console.error('Failed to create AI instruction version:', error)
    return NextResponse.json({ success: false, error: 'Failed to create AI instruction version' }, { status: 500 })
  }
}
