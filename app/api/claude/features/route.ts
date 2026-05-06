import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/db/client'

/**
 * Claude API - Full access to feature tracking and workflow data
 *
 * This endpoint allows Claude to:
 * 1. Read testing states, bugs, enhancements, and ideas
 * 2. Update feedback status (bugs, enhancements, ideas)
 * 3. Update testing status (auto-creates bugs when Bug Found)
 * 4. View feature history/audit trail
 * 5. Auto-create DynamicFeatures when resolving standalone items
 *
 * Authentication: API key via X-Claude-Key header or ?key= query param
 *
 * Usage:
 *   GET /api/claude/features?type=testing       - Get testing log data
 *   GET /api/claude/features?type=bugs          - Get bug reports (with linked features)
 *   GET /api/claude/features?type=enhancements  - Get enhancement requests
 *   GET /api/claude/features?type=ideas         - Get new feature ideas
 *   GET /api/claude/features?type=dynamicFeatures - Get auto-created features from resolved items
 *   GET /api/claude/features?type=history       - Get full feature history
 *   GET /api/claude/features?type=history&featureId=xxx - Get history for specific feature
 *   GET /api/claude/features?type=all           - Get everything
 *
 *   PATCH /api/claude/features - Update feedback item (auto-creates DynamicFeature if standalone & resolved)
 *   PUT /api/claude/features   - Update testing status (auto-creates bug if Bug Found)
 */

const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY || 'claude-dev-key-2026'

function validateApiKey(request: NextRequest): boolean {
  const headerKey = request.headers.get('X-Claude-Key')
  const urlKey = request.nextUrl.searchParams.get('key')
  return headerKey === CLAUDE_API_KEY || urlKey === CLAUDE_API_KEY
}

export async function GET(request: NextRequest) {
  // Validate API key
  if (!validateApiKey(request)) {
    return NextResponse.json(
      { success: false, error: 'Invalid API key' },
      { status: 401 }
    )
  }

  const { searchParams } = request.nextUrl
  const type = searchParams.get('type') || 'all'
  const featureId = searchParams.get('featureId')

  try {
    const response: {
      success: boolean
      timestamp: string
      data: {
        testing?: any[]
        bugs?: any[]
        enhancements?: any[]
        ideas?: any[]
        history?: any[]
        dynamicFeatures?: any[]
      }
      summary?: {
        testing?: { total: number; tested: number; working: number; bugFound: number; needsRefinement: number }
        bugs?: { total: number; open: number; inProgress: number; resolved: number }
        enhancements?: { total: number; open: number; inProgress: number; resolved: number }
        ideas?: { total: number; open: number; inProgress: number; resolved: number }
        dynamicFeatures?: { total: number; tested: number; notTested: number }
      }
    } = {
      success: true,
      timestamp: new Date().toISOString(),
      data: {},
      summary: {}
    }

    // Fetch Testing Log data
    if (type === 'testing' || type === 'all') {
      const testingStates = await prisma.featureTestingState.findMany({
        include: {
          bugs: {
            select: { id: true, title: true, status: true, createdAt: true }
          },
          history: {
            orderBy: { createdAt: 'desc' },
            take: 5 // Last 5 history entries per feature
          }
        },
        orderBy: { updatedAt: 'desc' }
      })
      response.data.testing = testingStates
      response.summary!.testing = {
        total: testingStates.length,
        tested: testingStates.filter(t => t.tested).length,
        working: testingStates.filter(t => t.status === 'Working').length,
        bugFound: testingStates.filter(t => t.status === 'Bug Found').length,
        needsRefinement: testingStates.filter(t => t.status === 'Needs Refinement').length
      }
    }

    // Fetch Bugs (with linked feature data)
    if (type === 'bugs' || type === 'all') {
      const bugs = await prisma.feedbackSubmission.findMany({
        where: { type: 'BUG' },
        include: {
          submitter: {
            select: { id: true, firstName: true, lastName: true, email: true }
          },
          feature: {
            select: { id: true, status: true, notes: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
      response.data.bugs = bugs
      response.summary!.bugs = {
        total: bugs.length,
        open: bugs.filter(b => b.status === 'OPEN').length,
        inProgress: bugs.filter(b => b.status === 'IN_PROGRESS').length,
        resolved: bugs.filter(b => b.status === 'RESOLVED').length
      }
    }

    // Fetch Enhancements
    if (type === 'enhancements' || type === 'all') {
      const enhancements = await prisma.feedbackSubmission.findMany({
        where: { type: 'ENHANCEMENT' },
        include: {
          submitter: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
      response.data.enhancements = enhancements
      response.summary!.enhancements = {
        total: enhancements.length,
        open: enhancements.filter(e => e.status === 'OPEN').length,
        inProgress: enhancements.filter(e => e.status === 'IN_PROGRESS').length,
        resolved: enhancements.filter(e => e.status === 'RESOLVED').length
      }
    }

    // Fetch Ideas
    if (type === 'ideas' || type === 'all') {
      const ideas = await prisma.feedbackSubmission.findMany({
        where: { type: 'IDEA' },
        include: {
          submitter: {
            select: { id: true, firstName: true, lastName: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
      response.data.ideas = ideas
      response.summary!.ideas = {
        total: ideas.length,
        open: ideas.filter(i => i.status === 'OPEN').length,
        inProgress: ideas.filter(i => i.status === 'IN_PROGRESS').length,
        resolved: ideas.filter(i => i.status === 'RESOLVED').length
      }
    }

    // Fetch Dynamic Features (features auto-created from resolved standalone items)
    if (type === 'dynamicFeatures' || type === 'testing' || type === 'all') {
      const dynamicFeatures = await prisma.dynamicFeature.findMany({
        include: {
          source: {
            select: { id: true, type: true, title: true, status: true, priority: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
      response.data.dynamicFeatures = dynamicFeatures
      response.summary!.dynamicFeatures = {
        total: dynamicFeatures.length,
        tested: dynamicFeatures.filter(f => f.tested).length,
        notTested: dynamicFeatures.filter(f => !f.tested).length
      }
    }

    // Fetch Feature History
    if (type === 'history') {
      const historyQuery: any = {
        orderBy: { createdAt: 'desc' },
        include: {
          feature: {
            select: { id: true, status: true }
          }
        }
      }

      // Filter by featureId if provided
      if (featureId) {
        historyQuery.where = { featureId }
      }

      const history = await prisma.featureHistory.findMany(historyQuery)
      response.data.history = history
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Claude API error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch data' },
      { status: 500 }
    )
  }
}

/**
 * PATCH - Update feedback status (for Claude to mark items as in_progress, resolved, etc.)
 *
 * Body: { id: string, status?: string, resolutionNote?: string, priority?: string }
 */
export async function PATCH(request: NextRequest) {
  // Validate API key
  if (!validateApiKey(request)) {
    return NextResponse.json(
      { success: false, error: 'Invalid API key' },
      { status: 401 }
    )
  }

  try {
    const body = await request.json()
    const { id, status, resolutionNote, priority } = body

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      )
    }

    // Get current feedback to track changes
    const currentFeedback = await prisma.feedbackSubmission.findUnique({
      where: { id }
    })

    if (!currentFeedback) {
      return NextResponse.json(
        { success: false, error: 'Feedback not found' },
        { status: 404 }
      )
    }

    const updateData: any = {}
    if (status) updateData.status = status
    if (resolutionNote !== undefined) updateData.resolutionNote = resolutionNote
    if (priority !== undefined) updateData.priority = priority
    if (status === 'RESOLVED') updateData.resolvedAt = new Date()

    const updated = await prisma.feedbackSubmission.update({
      where: { id },
      data: updateData
    })

    let dynamicFeatureCreated = null

    // If this item is linked to a feature, add history entry
    if (currentFeedback.featureId && status) {
      await prisma.featureHistory.create({
        data: {
          featureId: currentFeedback.featureId,
          action: status === 'RESOLVED' ? 'bug_resolved' : 'status_changed',
          fromStatus: currentFeedback.status,
          toStatus: status,
          details: resolutionNote || `Bug status changed to ${status}`,
          bugId: id,
          changedBy: 'claude'
        }
      })

      // If bug is resolved, update feature status back to "Not Tested" for re-testing
      if (status === 'RESOLVED') {
        await prisma.featureTestingState.update({
          where: { id: currentFeedback.featureId },
          data: {
            status: 'Not Tested',
            tested: false
          }
        })

        await prisma.featureHistory.create({
          data: {
            featureId: currentFeedback.featureId,
            action: 'status_changed',
            fromStatus: 'Bug Found',
            toStatus: 'Not Tested',
            details: 'Bug resolved by Claude - ready for re-testing',
            bugId: id,
            changedBy: 'claude'
          }
        })
      }
    }

    // WORKFLOW: Auto-create DynamicFeature for standalone items being resolved
    // This ensures all resolved bugs/enhancements/ideas appear in the Testing Log
    if (!currentFeedback.featureId && status === 'RESOLVED') {
      // Determine category based on type
      const categoryMap: Record<string, string> = {
        'BUG': 'Admin',
        'ENHANCEMENT': 'UI',
        'IDEA': 'UI'
      }

      // Create a DynamicFeature so this appears in Testing Log
      dynamicFeatureCreated = await prisma.dynamicFeature.create({
        data: {
          name: currentFeedback.title,
          description: currentFeedback.description,
          category: categoryMap[currentFeedback.type] || 'Admin',
          dateCreated: new Date().toISOString().split('T')[0],
          filesModified: [],
          tested: false,
          status: 'Not Tested',
          notes: resolutionNote || null,
          sourceType: currentFeedback.type,
          sourceId: id
        }
      })
    }

    return NextResponse.json({
      success: true,
      data: updated,
      dynamicFeature: dynamicFeatureCreated,
      message: status === 'RESOLVED'
        ? currentFeedback.featureId
          ? 'Bug resolved. Feature moved back to Testing Log for re-testing.'
          : `${currentFeedback.type} resolved. New feature created in Testing Log for verification.`
        : 'Feedback updated successfully'
    })
  } catch (error) {
    console.error('Claude API PATCH error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update' },
      { status: 500 }
    )
  }
}

/**
 * PUT - Update testing status (auto-creates bug when Bug Found)
 *
 * Body: {
 *   featureId: string,
 *   status: string,      // 'Working', 'Bug Found', 'Needs Refinement', 'Not Tested'
 *   notes?: string,
 *   bugDescription?: string  // Required if status is 'Bug Found' - describes the bug
 * }
 */
export async function PUT(request: NextRequest) {
  // Validate API key
  if (!validateApiKey(request)) {
    return NextResponse.json(
      { success: false, error: 'Invalid API key' },
      { status: 401 }
    )
  }

  try {
    const body = await request.json()
    const { featureId, status, notes, bugDescription } = body

    if (!featureId) {
      return NextResponse.json(
        { success: false, error: 'featureId is required' },
        { status: 400 }
      )
    }

    if (!status) {
      return NextResponse.json(
        { success: false, error: 'status is required' },
        { status: 400 }
      )
    }

    // Get current feature state
    const currentFeature = await prisma.featureTestingState.findUnique({
      where: { id: featureId }
    })

    if (!currentFeature) {
      return NextResponse.json(
        { success: false, error: 'Feature not found' },
        { status: 404 }
      )
    }

    const previousStatus = currentFeature.status

    // Update the feature testing state
    const updateData: any = {
      status,
      tested: status !== 'Not Tested'
    }
    if (notes !== undefined) {
      updateData.notes = notes
    }

    const updated = await prisma.featureTestingState.update({
      where: { id: featureId },
      data: updateData
    })

    // Add history entry for status change
    await prisma.featureHistory.create({
      data: {
        featureId,
        action: 'status_changed',
        fromStatus: previousStatus,
        toStatus: status,
        details: notes || `Status changed from ${previousStatus} to ${status}`,
        changedBy: 'user'
      }
    })

    let createdBug = null

    // Auto-create bug if status is "Bug Found"
    if (status === 'Bug Found' && bugDescription) {
      // Find a system user or use a placeholder for submittedBy
      // In a real scenario, you'd get the current user from session
      // For now, we'll get the first super user
      const systemUser = await prisma.user.findFirst({
        where: { role: 'SUPER_USER' }
      })

      if (systemUser) {
        createdBug = await prisma.feedbackSubmission.create({
          data: {
            type: 'BUG',
            title: `Bug in: ${featureId}`,
            description: bugDescription,
            featureId: featureId,
            submittedBy: systemUser.id,
            status: 'OPEN',
            priority: 'MEDIUM'
          }
        })

        // Add history entry for bug creation
        await prisma.featureHistory.create({
          data: {
            featureId,
            action: 'bug_created',
            fromStatus: previousStatus,
            toStatus: status,
            details: bugDescription,
            bugId: createdBug.id,
            changedBy: 'user'
          }
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        feature: updated,
        bug: createdBug
      },
      message: createdBug
        ? `Feature status updated to "${status}". Bug created and moved to Bugs tab.`
        : `Feature status updated to "${status}".`
    })
  } catch (error) {
    console.error('Claude API PUT error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update testing status' },
      { status: 500 }
    )
  }
}
