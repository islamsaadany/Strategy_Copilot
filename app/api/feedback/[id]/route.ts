import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { hasPlatformPermission } from '@/lib/auth/permissions'

/**
 * GET /api/feedback/[id]
 * Get a specific feedback item
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'VIEW_ALL_PROJECTS')) {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
    }

    const feedback = await prisma.feedbackSubmission.findUnique({
      where: { id },
      include: {
        submitter: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    if (!feedback) {
      return NextResponse.json({ success: false, error: 'Feedback not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: feedback })
  } catch (error) {
    console.error('Failed to fetch feedback:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch feedback' }, { status: 500 })
  }
}

/**
 * PATCH /api/feedback/[id]
 * Update feedback status, priority, assignment, or resolution
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission - only super users can update feedback
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'VIEW_ALL_PROJECTS')) {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
    }

    const body = await request.json()
    const { status, priority, assignedTo, resolutionNote } = body

    // Build update data
    const updateData: any = {}

    if (status && ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'DECLINED'].includes(status)) {
      updateData.status = status
      if (status === 'RESOLVED' || status === 'DECLINED') {
        updateData.resolvedAt = new Date()
      } else {
        updateData.resolvedAt = null
      }
    }

    if (priority !== undefined) {
      if (priority === null || ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(priority)) {
        updateData.priority = priority
      }
    }

    if (assignedTo !== undefined) {
      updateData.assignedTo = assignedTo || null
    }

    if (resolutionNote !== undefined) {
      updateData.resolutionNote = resolutionNote || null
    }

    const feedback = await prisma.feedbackSubmission.update({
      where: { id },
      data: updateData,
      include: {
        submitter: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: feedback,
      message: 'Feedback updated successfully',
    })
  } catch (error) {
    console.error('Failed to update feedback:', error)
    return NextResponse.json({ success: false, error: 'Failed to update feedback' }, { status: 500 })
  }
}

/**
 * DELETE /api/feedback/[id]
 * Delete a feedback item
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    const { id } = await params

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'VIEW_ALL_PROJECTS')) {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
    }

    await prisma.feedbackSubmission.delete({
      where: { id },
    })

    return NextResponse.json({
      success: true,
      message: 'Feedback deleted successfully',
    })
  } catch (error) {
    console.error('Failed to delete feedback:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete feedback' }, { status: 500 })
  }
}
