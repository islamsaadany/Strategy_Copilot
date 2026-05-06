import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'
import { hasPlatformPermission } from '@/lib/auth/permissions'

/**
 * POST /api/feedback
 * Submit new feedback (bug, enhancement, or idea)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { type, title, description, page, browserInfo, screenshots, priority, featureId } = body

    // Validate required fields
    if (!type || !['BUG', 'ENHANCEMENT', 'IDEA'].includes(type)) {
      return NextResponse.json({ success: false, error: 'Invalid feedback type' }, { status: 400 })
    }

    if (!title?.trim()) {
      return NextResponse.json({ success: false, error: 'Title is required' }, { status: 400 })
    }

    if (!description?.trim()) {
      return NextResponse.json({ success: false, error: 'Description is required' }, { status: 400 })
    }

    // Validate priority if provided
    if (priority && !['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(priority)) {
      return NextResponse.json({ success: false, error: 'Invalid priority value' }, { status: 400 })
    }

    // Check if user is allowed to set priority (super users only)
    let allowedPriority = null
    if (priority) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
      })
      if (user && hasPlatformPermission(user.role as any, 'ACTIVE' as any, 'VIEW_ALL_PROJECTS')) {
        allowedPriority = priority
      }
    }

    // Create feedback submission
    const feedback = await prisma.feedbackSubmission.create({
      data: {
        type,
        title: title.trim(),
        description: description.trim(),
        page: page || null,
        browserInfo: browserInfo || null,
        screenshots: Array.isArray(screenshots) ? screenshots : [],
        priority: allowedPriority,
        featureId: featureId || null,
        submittedBy: session.user.id,
      },
    })

    return NextResponse.json({
      success: true,
      data: { id: feedback.id },
      message: 'Feedback submitted successfully',
    })
  } catch (error) {
    console.error('Failed to submit feedback:', error)
    return NextResponse.json({ success: false, error: 'Failed to submit feedback' }, { status: 500 })
  }
}

/**
 * GET /api/feedback
 * Get all feedback (super users only)
 * Query params: type (BUG|ENHANCEMENT|IDEA), status (OPEN|IN_PROGRESS|RESOLVED|DECLINED)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Check permission - only super users can view all feedback
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true, status: true },
    })

    if (!user || !hasPlatformPermission(user.role as any, user.status as any, 'VIEW_ALL_PROJECTS')) {
      return NextResponse.json({ success: false, error: 'Insufficient permissions' }, { status: 403 })
    }

    // Parse query params
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const status = searchParams.get('status')

    // Build where clause
    const where: any = {}
    if (type && ['BUG', 'ENHANCEMENT', 'IDEA'].includes(type)) {
      where.type = type
    }
    if (status && ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'DECLINED'].includes(status)) {
      where.status = status
    }

    // Fetch feedback
    const feedback = await prisma.feedbackSubmission.findMany({
      where,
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
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      success: true,
      data: feedback,
    })
  } catch (error) {
    console.error('Failed to fetch feedback:', error)
    return NextResponse.json({ success: false, error: 'Failed to submit feedback' }, { status: 500 })
  }
}
