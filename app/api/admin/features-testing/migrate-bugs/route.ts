import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth/auth'
import prisma from '@/lib/db/client'

/**
 * POST - One-time migration: Move existing "Bug Found" features to Bugs tab
 *
 * This endpoint:
 * 1. Finds all features with status "Bug Found" that don't have linked bugs
 * 2. Creates FeedbackSubmission entries for each
 * 3. Links them via featureId
 * 4. Creates history entries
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

    // Get all features with "Bug Found" status that don't have linked bugs yet
    const bugFoundFeatures = await prisma.featureTestingState.findMany({
      where: {
        status: 'Bug Found',
        bugs: {
          none: {} // No existing linked bugs
        }
      },
      include: {
        bugs: true
      }
    })

    if (bugFoundFeatures.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No bugs to migrate - all Bug Found features already have linked bugs',
        migrated: 0
      })
    }

    const migratedBugs = []

    for (const feature of bugFoundFeatures) {
      // Create the bug (FeedbackSubmission)
      const bug = await prisma.feedbackSubmission.create({
        data: {
          type: 'BUG',
          title: `Bug in: ${feature.id}`,
          description: feature.notes || `Bug found during testing of ${feature.id}. No description provided.`,
          featureId: feature.id,
          submittedBy: session.user.id,
          status: 'OPEN',
          priority: 'MEDIUM'
        }
      })

      // Add history entry for migration
      await prisma.featureHistory.create({
        data: {
          featureId: feature.id,
          action: 'bug_created',
          fromStatus: 'Bug Found',
          toStatus: 'Bug Found',
          details: `Migrated existing bug to Bugs tab: ${feature.notes || 'No description'}`,
          bugId: bug.id,
          changedBy: 'system'
        }
      })

      migratedBugs.push({
        featureId: feature.id,
        bugId: bug.id,
        title: bug.title,
        description: bug.description
      })
    }

    return NextResponse.json({
      success: true,
      message: `Migrated ${migratedBugs.length} bugs from Testing Log to Bugs tab`,
      migrated: migratedBugs.length,
      bugs: migratedBugs
    })
  } catch (error) {
    console.error('Error migrating bugs:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to migrate bugs' },
      { status: 500 }
    )
  }
}

/**
 * GET - Check migration status
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get counts
    const bugFoundCount = await prisma.featureTestingState.count({
      where: { status: 'Bug Found' }
    })

    const linkedBugsCount = await prisma.feedbackSubmission.count({
      where: {
        type: 'BUG',
        featureId: { not: null }
      }
    })

    const unlinkedBugFoundFeatures = await prisma.featureTestingState.findMany({
      where: {
        status: 'Bug Found',
        bugs: { none: {} }
      },
      select: { id: true, notes: true }
    })

    return NextResponse.json({
      success: true,
      data: {
        totalBugFoundFeatures: bugFoundCount,
        linkedBugs: linkedBugsCount,
        unmigratedFeatures: unlinkedBugFoundFeatures.length,
        featuresToMigrate: unlinkedBugFoundFeatures
      }
    })
  } catch (error) {
    console.error('Error checking migration status:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to check status' },
      { status: 500 }
    )
  }
}
