import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

/**
 * POST - Create a bug from a failed test
 *
 * Body: {
 *   featureId: string,
 *   status: string,
 *   notes?: string,
 *   bugDescription: string,
 *   screenshots?: string[]  // Base64 encoded images (multiple allowed)
 * }
 *
 * This endpoint:
 * 1. Updates the feature testing state to "Bug Found"
 * 2. Creates a FeedbackSubmission with type=BUG linked to the feature
 * 3. Adds history entries for both actions
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is super user
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (user?.role !== 'SUPER_USER') {
      return NextResponse.json(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { featureId, status, notes, bugDescription, screenshots } = body

    if (!featureId) {
      return NextResponse.json(
        { success: false, error: 'featureId is required' },
        { status: 400 }
      )
    }

    if (!bugDescription) {
      return NextResponse.json(
        { success: false, error: 'bugDescription is required' },
        { status: 400 }
      )
    }

    // Get current feature state
    const currentFeature = await prisma.featureTestingState.findUnique({
      where: { id: featureId }
    })

    const previousStatus = currentFeature?.status || 'Not Tested'

    // Update the feature testing state
    const updatedFeature = await prisma.featureTestingState.upsert({
      where: { id: featureId },
      update: {
        status: status || 'Bug Found',
        tested: true,
        notes: notes || null
      },
      create: {
        id: featureId,
        status: status || 'Bug Found',
        tested: true,
        notes: notes || null
      }
    })

    // Create the bug (FeedbackSubmission)
    const bug = await prisma.feedbackSubmission.create({
      data: {
        type: 'BUG',
        title: `Bug in: ${featureId}`,
        description: bugDescription,
        featureId: featureId,
        submittedBy: session.user.id,
        status: 'OPEN',
        priority: 'MEDIUM',
        screenshots: Array.isArray(screenshots) ? screenshots : [],
        page: '/admin/features-log'
      }
    })

    // Add history entry for status change
    await prisma.featureHistory.create({
      data: {
        featureId,
        action: 'status_changed',
        fromStatus: previousStatus,
        toStatus: status || 'Bug Found',
        details: notes || `Status changed from ${previousStatus} to ${status || 'Bug Found'}`,
        changedBy: session.user.id
      }
    })

    // Add history entry for bug creation
    await prisma.featureHistory.create({
      data: {
        featureId,
        action: 'bug_created',
        fromStatus: previousStatus,
        toStatus: status || 'Bug Found',
        details: bugDescription,
        bugId: bug.id,
        changedBy: session.user.id
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        feature: updatedFeature,
        bug: bug
      },
      message: 'Bug created and linked to feature'
    })
  } catch (error) {
    console.error('Error creating bug from test:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create bug' },
      { status: 500 }
    )
  }
}
